import { readFileSync, writeFileSync } from "node:fs"
import { resolve } from "node:path"
import { fileURLToPath } from "node:url"
import assert from "node:assert/strict"

// The source sheets stay out of the client. Only the compact clip index ships.
const root = new URL("../../", import.meta.url)
function sheet<T>(name: string): T {
  const data = JSON.parse(readFileSync(new URL("docs/audio/v1/" + name + ".json", root), "utf8"))
  assert.equal(data.version, 1)
  return data
}

type Pair = [string, string]
type Ensemble = { instruments: string[]; bpm: number; style: string; motif: string; harmony: string }
type Family = Ensemble & { region: string; name: string; areas: Record<string, [string, string, string, string, string]> }
type Fight = Ensemble & { home: string; title: string; first: string; second: string }
type Bank = { slot: number; takes: string[]; cues: Record<string, string> }
type Section = { start: number; end: number; label: string; description: string }
type Caption = { description: string; instruments?: string[]; genres?: string[] }
type Prompt = { seconds: number; caption: Caption; seed: number; sections?: Section[] }
export const score = sheet<{
  instruments: Record<string, string>
  families: Record<string, Family>
  bosses: Record<string, Fight>
}>("score")
export const beds = sheet<{
  environment: Record<string, Pair>
  loops: Record<string, [number, string]>
  playbackGain: Record<string, [number, number]>
}>("ambience")
export const effects = sheet<{ pitchedAccents: Record<string, string[]>; banks: Record<string, Bank> }>("effects")
export const prompts: Record<string, Prompt> = {}
const areas: Record<string, string> = {}
const samples: Record<string, [string, number, number, number]> = {}
const round = (seconds: number) => Math.round(seconds * 10) / 10
const pilot = new Set(["step.wood", "step.shallow", "bow.arrow", "gun.bullet", "sword.cut"])

function add(id: string, caption: Caption, seconds: number, sections?: Section[]) {
  assert(!prompts[id] && /^[a-zA-Z0-9.-]+$/.test(id), id)
  assert(seconds > 0 && seconds <= 180 && round(seconds) === seconds, id)
  let end = 0
  for (const part of sections ?? []) {
    assert(part.start === end && part.end > end && part.description.trim(), id)
    end = part.end
  }
  if (sections) assert.equal(end, seconds)
  // Stable per master, including when unrelated rows are inserted later.
  let seed = 67
  for (const char of id) seed = (Math.imul(seed, 31) + char.charCodeAt(0)) >>> 0
  prompts[id] = { seconds, caption, seed, sections }
}

function suite(id: string, title: string, band: Ensemble, lines: Pair, bars: number, home?: Family) {
  const instruments = band.instruments.map(key => score.instruments[key])
  assert(instruments.length <= 5 && instruments.every(Boolean) && new Set(instruments).size === instruments.length, id)
  const side = round(240 * bars / band.bpm)
  const caption = {
    description: [
      'Original instrumental game score, "' + title + '". ' + band.style + ', 4/4 at ' + band.bpm + ' BPM.',
      "Use only " + instruments.join(", ") + ". No voices, effects, ambient noise or other instruments.",
      "Regional figure: " + (home?.motif ?? band.motif), home ? band.motif : "",
      "Develop it over " + band.harmony + ". Leave the middle register open for conversation and combat.",
      "Two self-contained " + bars + "-bar arrangements. A clean new downbeat at " + side + " seconds.",
      "Each should loop back to its own opening without a cadence, fade, count-in, pickup spill or hard accent at the seam.",
    ].filter(Boolean).join(" "),
    genres: [band.style],
    instruments,
  }
  const labels = home ? ["First encounter", "Second phase"] : ["Day", "Night"]
  add(id, caption, round(side * 2), lines.map((description, i) => ({
    start: i * side, end: round((i + 1) * side), label: labels[i], description,
  })))
}

for (const [key, family] of Object.entries(score.families)) {
  for (const [area, [title, place, day, night, bed]] of Object.entries(family.areas)) {
    const id = key + "." + area
    assert(place && day !== night && (beds.environment[bed] || id === "battle.duel"), id)
    areas[id] = bed
    suite("score." + id, title, family, [day, night], family.name === title ? 16 : 12)
  }
}
for (const [key, boss] of Object.entries(score.bosses)) {
  const family = score.families[boss.home]
  assert(family && boss.first !== boss.second)
  suite("boss." + key, boss.title, boss, [boss.first, boss.second], 20, family)
}

// The paired takes continued the same daytime phrase through the night.
// Retain the day performance and replace only the missing arrangement.
for (const [area, voices, direction] of [
  ["garden", ["guitar", "electric", "vibes"], "A gently syncopated duet of plucked natural guitar harmonics and warm, soft electric piano. One very distant mallet answer. No bass line or drums."],
  ["channel", ["electric", "bass", "kit"], "A slow half-time pulse under sparse descending electric piano chords. Just a few rim taps and a sustained fingered bass pedal. Lose the busy daylight beat."],
] as const) {
  const band = score.families.bgc
  const [title, , , night] = band.areas[area]
  const id = "score.bgc." + area
  const duration = prompts[id].sections![0].end
  const instruments = voices.map(voice => score.instruments[voice])
  const key = id + ".night.revision"
  add(key, {
    description: [
      'Original instrumental nocturne for a game, "' + title + ' at Night".',
      "Mellow after-hours acid jazz in 4/4 at 108 BPM with a half-time feel. " + night, direction,
      "Only " + instruments.join(", ") + ". Keep the regional motif recognizable, give each reply more space.",
      band.motif, "Harmony " + band.harmony + ". No voices, noise or other instruments. One complete nighttime cue.",
    ].join(" "), genres: [band.style], instruments,
  }, duration)
  prompts[key].seed = prompts[id].seed
}

const scene = "Environmental field recording for a game. Fixed stereo perspective, stable gain, natural low contrast; no music, intelligible words, announcements or close foreground events."
const bedGains: Record<string, number> = {}
for (const [key, gains] of Object.entries(beds.playbackGain)) {
  assert(beds.environment[key] && gains.length === 2 && gains.every(g => g > 0 && g <= 1), key)
  bedGains["bed." + key + ".day"] = gains[0]
  bedGains["bed." + key + ".night"] = gains[1]
}
for (const [key, pair] of Object.entries(beds.environment)) {
  assert(pair.length === 2 && pair[0] !== pair[1] && Object.values(areas).includes(key), key)
  add("bed." + key, { description: scene + " Two separate, evenly sustained loopable beds. Clean change of scene exactly halfway. Match the opening and closing texture of each half without fades or a connecting transition." },
    48, pair.map((description, i) => ({ start: i * 24, end: i * 24 + 24, label: i ? "Night" : "Day", description })))
}
// The first forest take contained a sustained high siren in both halves.
add("bed.pine.revision", { description: [
  "Natural outdoor sound effect in a quiet forest. A field microphone in the trees records only soft broad wind rustling foliage.",
  "For 24 seconds a soft leafy breeze swells and retreats with a few far sparrows. From second 24 to 48, a still colder forest at night,",
  "low airy swells through branches with occasional subtle woody twig creaks. Restrained, diffuse stereo, seamless within each half.",
  "No music, no tones, no whistling, no ringing, no drones, no sirens, no people, no machinery.",
].join(" ") }, 48, prompts["bed.pine"].sections)
prompts["bed.pine.revision"].seed = prompts["bed.pine"].seed
add("bed.meadow.revision", { description: [
  "Outdoor wildlife recording. Very quiet untouched countryside far from people or roads. Natural sound effects only.",
  "First 24 seconds, little songbirds chirp softly a long way off, with a gentle breeze in dry grass and clover.",
  "Next 24 seconds, a still grassy field after sunset with soft steady chirping crickets, low tree frogs and warm summer air.",
  "Peaceful, low activity and diffuse stereo. No people, crowd, human calls, loud birds, vehicles, voices, tones, music or running water.",
  "Two sustained loops, even volume right through the end.",
].join(" ") }, 48, prompts["bed.meadow"].sections)
prompts["bed.meadow.revision"].seed = prompts["bed.meadow"].seed
// Sustained chords competed with the score on the original street takes.
for (const [id, sound] of [
  ["bed.roof", "Wind noise and actual road traffic heard from the top floor of a tall apartment building. Cars and trucks rumble very far below a microphone on the balcony."],
  ["bed.bridge", "Traffic recorded outdoors on a concrete road bridge. Tyres hiss over wet asphalt with double thumps from crossing seams, over low river noise."],
  ["bed.rail", "Real moving commuter train heard from the sidewalk underneath elevated tracks. Wheels roll and clack over the joints as car tires hiss on the street."],
]) {
  add(id + ".revision", { description: [
    sound, "Location sound only. Ambient traffic throughout. For the first 24 seconds steady daytime activity.",
    "For the last 24 seconds quieter night traffic with fewer vehicles. Even fixed stereo perspective.",
    "No music, score, melody, vocals, horns, siren, tones or ringing. Continuous and loopable.",
  ].join(" ") }, 48, prompts[id].sections)
  prompts[id + ".revision"].seed = prompts[id].seed
}
for (const [key, [seconds, source]] of Object.entries(beds.loops)) {
  add("loop." + key, { description: source + ". Continuous stereo game ambience from the first sample. Match both ends for looping. No start, stop, fade, speech, music or unrelated sounds." }, seconds)
}
for (const [key, bank] of Object.entries(effects.banks)) {
  const ground: Section[] = []
  let offset = 0
  assert(bank.takes.length >= 2 && new Set(bank.takes).size === bank.takes.length)
  for (const [cue, prompt] of Object.entries(bank.cues)) {
    assert(!samples[cue], cue)
    samples[cue] = [key, offset, bank.slot, bank.takes.length]
    const sections: Section[] = []
    // Leave room between source performances. Browser slots stay short.
    const interval = key === "ground" || pilot.has(cue) ? bank.slot : Math.max(2, bank.slot)
    for (const [i, take] of bank.takes.entries()) {
      const start = round((key === "ground" ? offset : 0) + i * interval)
      sections.push({ start, end: round(start + interval), label: cue + "." + (i + 1), description: prompt + ". " + take + " take. One event at the start, then silence." })
    }
    const duration = round(sections.length * bank.slot)
    offset = round(offset + duration)
    if (key === "ground") ground.push(...sections)
    else if (pilot.has(cue)) add("fx." + cue, { description: [
      prompt + ". Close dry isolated game Foley. Exactly " + sections.length + " separate performances of this one sound.",
      "One onset at " + sections.map(s => s.start).join(", ") + " seconds respectively, matched in level with subtly varied texture.",
      "Center mono. Leave at least 0.15 seconds of silence before each next take. No speech, background, music or other sounds.",
    ].join(" ") }, duration, sections)
    else add("fx." + cue, { description: [
      "Repeat this game sound " + sections.length + " times, one at a time: " + prompt + ".",
      "Distinct variations with matching loudness, heard close and dry, centered. Each sound lasts less than " + bank.slot + " seconds.",
      "Onsets at " + sections.map(s => s.start).join(", ") + " seconds. Leave a clear silent pause between each recording. No narration, background or music.",
    ].join(" ") }, round(interval * sections.length), sections)
  }
  // Retain the original pilot recipe. Its first earth interval was nearly
  // empty and the dry and wet materials sounded alike. Keep one revised take.
  if (key === "ground") {
    add("fx.ground", { description: [
      "A dry game Foley sample sheet, 20 isolated one-shots. Close centered mono, matched perspective and level.",
      "Exactly one action per 0.9 second slot, onset immediately, natural short tail ending at least 0.15 s before the next.",
      "Vary each performance slightly. Absolute silence between slots. No rhythm track, background bed, speech, vocals, extra instruments or unlisted actions.",
    ].join(" ") }, offset, ground)
    add("fx.ground.revision", { description: [
      "Close crisp footsteps on five clearly different surfaces. Four steps each, spaced 0.9 seconds apart, each with an audible tail then silence.",
      "0 to 3.6s LUSH GRASS swishing blades. 3.6 to 7.2s DRY EARTH muted dirt scuff. 7.2 to 10.8s GRAVEL many tiny stones crunch.",
      "10.8 to 14.4s SAND soft grainy slides. 14.4 to 18s WET MUD sticky squelches. Preserve the texture of the material on every footfall.",
      "Dry studio mono. No speech, beat, music or room noise.",
    ].join(" ") }, offset, ground)
    prompts["fx.ground.revision"].seed = prompts["fx.ground"].seed
  }
}

for (const [cue, accents] of Object.entries(effects.pitchedAccents)) {
  assert(samples[cue] && accents.length && accents.length <= 2, cue)
  assert(accents.every(key => score.instruments[key]) && new Set(accents).size === accents.length, cue)
}

for (const [id, description] of [
  ["fx.gun.bullet", "Three very distinct single rifle gunshots in open air. A loud round explosive report followed by a short low-frequency punch and brief outdoor tail. Close dry perspective on the muzzle. One sharp bang at 0, 2 and 4 seconds with silence between. No reload, voices or music."],
  ["fx.bow.arrow", "Three bowshots. A taut archery bowstring twangs audibly, vibrating rapidly down in pitch, with a quick feathered whoosh as the arrow flies away. Close dry perspective on the archer. One full release at 0, 2 and 4 seconds, silence in between. No background, speech or music."],
]) {
  const original = prompts[id]
  const key = id + ".revision"
  add(key, { description }, 6, original.sections!.map((s, i) => ({ ...s, start: 2 * i, end: 2 * i + 2 })))
  prompts[key].seed = original.seed
}

export function catalog() {
  return [
    "// Generated by pnpm audio:plan --catalog from docs/audio/v1. Edit the sheets first.",
    "export const areaBeds = " + JSON.stringify(areas, null, 2) + " as const",
    "export type Area = keyof typeof areaBeds",
    "export const bedGains: Readonly<Record<string, number>> = " + JSON.stringify(bedGains, null, 2),
    "export const loops = " + JSON.stringify(Object.keys(beds.loops)) + " as const",
    "export type Loop = (typeof loops)[number]",
    "// Bank, start in seconds, slot duration in seconds, number of performances.",
    "export const samples = {",
    ...Object.entries(samples).map(([id, row]) => "  " + JSON.stringify(id) + ": " + JSON.stringify(row) + ","),
    "} as const",
    "export type Cue = keyof typeof samples",
    "",
  ].join("\n")
}

if (resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const id = process.argv[2]
  const archive = new URL("docs/audio/v1/prompts.json", root)
  const requests = JSON.stringify(prompts, null, 2) + "\n"
  if (id === "--catalog") {
    writeFileSync(new URL("client/src/audio/catalog.ts", root), catalog())
    writeFileSync(archive, requests)
  } else if (id === "--check") {
    assert.equal(readFileSync(new URL("client/src/audio/catalog.ts", root), "utf8"), catalog())
    assert.equal(readFileSync(archive, "utf8"), requests, "Prompt archive changed. Rebuild with --catalog.")
    console.log(Object.keys(prompts).length + " masters, " + Object.keys(samples).length + " effects, " +
      Object.values(samples).reduce((n, row) => n + row[3], 0) + " takes")
  } else {
    assert(!id || prompts[id], "Unknown audio ID: " + id)
    console.log(JSON.stringify(id ? prompts[id] : prompts, null, 2))
  }
}
