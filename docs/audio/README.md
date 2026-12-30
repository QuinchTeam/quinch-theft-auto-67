# Quinch Theft Auto 67 • Sound sheet v1

**Working title – One More Crossing.** The same traveler should recognize the island from the first few notes. A wide leap followed by a closer answer belongs to home. On the coast, space the answer out. In town, move it onto the offbeat. At night, let someone else in the ensemble answer it.

## Find a sound

| Sheet | Contents |
| --- | --- |
| [Score](v1/score.json) | 55 areas with separate day and night arrangements, a duel pair and two phases for each of four bosses. Each area row gives title, territory, day direction, night direction and ambience ID. |
| [Map audit](v1/locations.tsv) | 602 entries sampled from the island guide, district guides, farmsteads, attractions, islands and boss homes. Repeated destinations represent different guide entries. Coordinates in metres. |
| [Effects](v1/effects.json) | 215 cues in 28 banks. Each cue has a source description, slot length and two to four variations. 513 playable one-shots, including 35 edited alternates. |
| [Ambience](v1/ambience.json) | 34 pairs of day and night perspectives and 11 continuous sources with explicit durations. |
| [Prompt archive](v1/prompts.json) | All 326 requests sent to Sound, including 10 revisions. [Builder](../../scripts/audio/plan.ts) validates the timing, descriptions, instrument subsets and seeds. |
| [Game mix](v1/mix.json) | File names, duration, integrated loudness, approximate true peak, byte count and SHA-256 digest for each shipped MP3. |
| [Edit log](v1/edits.json) | Source selections, layered effects and the numbered slots that use an edited take. |

Run `pnpm -s audio:plan score.palawan.lagoon`, `pnpm -s audio:plan fx.bow.arrow.revision` or `pnpm -s audio:plan bed.summit` for the exact prompt of a master. `pnpm -s audio:plan > /tmp/qta-prompts.json` writes the requests without spending a generation. Section labels give the intended cuts. The edit log records deviations from those requests.

Change the authoring sheets first. Rebuild the small browser index with `pnpm audio:plan --catalog` and verify with `pnpm audio:plan --check`. Refresh the guide with `node --import tsx scripts/audio/places.ts`. Freeze the input sheets and seed together for each published sound revision. Use a new version directory for a new production pass. Never put account-specific files or private continuation data in the web bundle.

## Musical direction and permitted instruments

Two broad ideas guide this score. Give city travel the rhythmic confidence of acid jazz, discussed in [Shoji Meguro’s interview](https://personacentral.com/persona-5-royal-music-composer-interview/). Let environmental sounds carry the spaces between short outdoor phrases, as described in [Hajime Wakai’s discussion of open-world scoring](https://www.nintendoreporters.com/en/news/nintendo-switch/breath-of-the-wild-sound-designer-on-the-lack-of-overworld-music/). All themes, note shapes, harmonies, orchestrations and sound cues here are original briefs. Use no reference audio, borrowed themes, signature game sounds, vocals, imitations or franchise names in generation.

The following 17 sources are the complete music palette. Each region narrows it to five or fewer. The same restrictions apply to both sides of each master and to any pitched effect. An arrangement may omit an instrument. No substitutions.

| Role | Allowed sources |
| --- | --- |
| Keys | Felt upright piano, felt-muted prepared piano, warm tine electric piano |
| Strings | Filipino bandurria, nylon-string guitar, clean muted electric guitar, cello |
| Wind | Breathy bamboo flute, tenor saxophone |
| Low end | Fingered electric bass, upright bass |
| Tuned percussion | Soft mallet vibraphone, kulintang gong row, low agung gong |
| Rhythm | Brushed jazz kit, dry compact funk kit, bamboo seed shaker |

**Effects palette.** Use only the physical sources named in each cue. Footwear, cloth, air, water, vegetation, ice and the named ground materials carry movement. Use wood, cord, leather, steel, glass, flame, electrical discharge and pressure for combat. Use animal calls, breath, metal, mechanisms, glass and water for creatures. Human speech and pitched singing are excluded. Natural ambience may include indistinct distant crowd texture. Crowd beds must have no understandable words. UI and rune cues may use only their specified object sounds and approved instruments. No background music inside any recording of a place or an action.

The `pitchedAccents` table in [effects.json](v1/effects.json) assigns the allowed musical sources to 28 effects. The keys come from [score.json](v1/score.json). Where a prompt says only “plucked harmonic” or “mellow bright key”, the table gives the intended instrument for review and future takes. The prompt archive preserves the exact wording used in this pass. All unlisted effects use only the described physical sounds.

| Family | Core theme | Musical identity | Emotional change after dark |
| --- | --- | --- | --- |
| Camp | The Kettle Is On | A sixth rises over felt piano and bandurria | Familiar warmth settles to privacy |
| Lalawigan | Bent Stalks | Two pickups and a suspended high note in plucked strings | Work gives way to fireflies and long breaths |
| Pantalan | Change for the Jeep | Empty downbeat, small swinging replies | Crowds disperse and late lamps stay on |
| Baguio | Pine Needles in a Pocket | Three against two, flute and felt hammers | Clear, cool air turns to fog |
| Smokey Mountain | Weight of Tin | Muted piano, bowed figures and low gong in 3+3+2 | The pulse thins towards the snow line |
| BGC | Signal on Fifth | Muted fifth leap and anticipatory bass | Daytime confidence relaxes into a late pocket |
| Metro Manila | Three Seats Left | Broken beats and a late tenor answer | Pressure turns to watchfulness |
| Bay City | Everyone Up One Floor | Offbeat mallet figure and warm keys | A bustling atrium becomes a high, empty room |
| Palawan | Glass Bottom | Dip, two long breaths and an empty bar | A wide horizon contracts to individual reflections |
| PvP | Borrowed Seconds | Home motif compressed across the beat | A quieter pursuit with shorter attacks |

One movement serves an acoustically connected neighborhood. For example, the ticket barrier, cinema, games floor, atrium, Sky, park rides and waterfront have separate cues. Individual retail counters on the same floor share a cue. A door pin samples its exterior. The interior can have another cue. A ferry changes regions on arrival. A beach keeps its waves even when combat takes over.

## Event audit and playback contract

| Source | Cue rules |
| --- | --- |
| [Movement](../../server/movement.ts), [ground](../../shared/surfaces.ts), [water](../../shared/baguio/water.ts) | Distance drives walk, sprint, crouch, crawl, wall grips, swim and dive cadence. Use a material take plus a separate body landing for hard falls. Suppress footfalls in air, on rides, seated, during teleport and while stationary. Jump and Tailwind air jump have separate sources. |
| [Actions](../../shared/actions.ts), [combat](../../server/combat.ts), [grenades](../../server/grenades.ts) | Six punch and four cut variants. Spin, thrust, aerial dash, Claymore cleave, whirl and plunge, Breakthrough, bow draw, plain, fire and paired frost arrows, rifle, sniper, wand, orb, beam, lightning, storm, sky strike, windup, throw, flight, fuse, normal and super detonation. Split release from contact. One paired bow release per volley. |
| [Battle](../../shared/battle.ts), [runes](../../shared/runes.ts) | Distinguish local hurt, confirmation, critical, lethal, shield contact, break, recharge, healing, danger, death and respawn. Sound buff, stack cap, borrowed power, jackpot, slow, stun and burn on edges. Passive regeneration, ongoing burn ticks, cooldown counters and repeated health updates must stay quiet. Include beacon cast, place, interruption, hit, loss, recall and arrival. |
| [Boss moves](../../server/bosses/moves.ts), [hazards](../../server/bosses/hazards.ts) | Telegraph at windup, resolve at release or impact. Ogre smash, leap and charge. Maiden volley, beam, sweep and immunity. Cyborg dodge, barrage, missile launch, lock break, pulse, rush and cyclone. Phoenix fire, summon, heat wave, collapse and rebirth. Distinguish the smaller fledgling wingbeat, cry, ember, hit and death. |
| [World state](../../server/state.ts), [rides](../../shared/by-the-bay/rides.ts) | Car entry, ignition, engine load, skid, landing, impact and submersion. Boat boarding, wake, propeller, paddle and ferry. Lift button, doors, motion, arrival. Queue, seat, five ride mechanisms and exit. Fire, fountain, football, farm animals, street and bird spots. |
| [Venues](../../shared/bgc/interiors.ts), [controls](../../client/src/input/bindings.ts) | All eight exhibits, cat, orrery, fountain, portal, telescope, drone show and stamps. Map, pin, menu, wheel, weapon, character, zoom, chat and denial. No clicks on ordinary mouse movement or every letter typed. |

The current hostile roster consists of the four bosses and Solar Phoenix fledglings. Carabaos and the billboard cat have environmental cues. Pedestrians contribute to the crowd bed. A new enemy needs its own identification, windup, attack, impact, damage and defeat cues before release.

### Priority and transitions

Use the server clock. Change arrangements at 06:00 and 18:00, in the middle of the game's dawn and dusk. Give area changes a dwell time. Never crossfade through several scores on a short drive. Allow silence between outdoor phrases. Let nearby action take priority over incidental decoration. Voice chat remains independently controlled.

| Encounter | Original track | Second movement |
| --- | --- | --- |
| Windmill Ogre | Six Furrows Deep | Enrage replaces the pastoral pickup with faster plucks |
| Maiden of Burnham | The Light Under Burnham | At half health the circling line inverts. Her short shield cycle gets a cue, never a track change |
| Cyborg 07 | Seven Against the Grid | Enrage opens up the guitar rhythm and leaves gaps for lock alerts |
| Solar Phoenix | A Second Sun on Fifth | Rebirth launches the brighter second statement. Fledgling deaths never end it |

Use the active encounter and legal fighting floor, with boss priority over PvP and travel. Do not start combat music from an idle map ring or an arena under cooldown.

### Game mix and listening

Open **Game menu** and choose **Game audio**. The three default levels are music 55%, ambience 60% and effects 80%. Mute leaves proximity chat alone. Your [saved mix](../persistence.md) follows your account across devices. The game retries unlocking the audio device on a click, tap or key press. A hidden tab suspends playback.

The engine waits 1.85 seconds before adopting a new district, or 3.6 seconds in a vehicle. Exploration cues leave a randomized rest of about 8 seconds in town or 17 outside, with 5 extra seconds after dark. Combat plays continuously. Two direct damage events within 3.5 seconds outside an active boss encounter bring in the duel cue for 8.5 seconds after the last exchange. This is a local estimate from the existing battle feed.

The [mixer](../../client/src/audio/mixer.ts) limits concurrent one-shots to 20 and repeats of a single cue to 3. A 24 MiB cache holds decoded effect banks. Longer recordings remain in memory while active. One nearby engine is audible on foot. The player's own vehicle takes over on boarding. Music drops to 38% of its current level during speech and to 62% during priority events. A low-pass filter rolls off sound above 850 Hz while diving. A compressor protects the game bus before it meets the separate voice output.

The `playbackGain` pairs in [ambience.json](v1/ambience.json) trim individual locations by day and night. Unlisted locations play at unity. Crowds and arcade machines sit behind the tune. The summit wind leaves space for a distant gong and the lagoon softens after dark. The game and listening library apply these trims during playback. The isolated recordings keep their full levels.

The local library at `~/Music/Quinch Theft Auto 67/v1/index.html` includes all 712 listening cards. Search for a destination, cue, instrument or family. Open the map entries or generation prompt on a card to see how a recording was assigned. Enable **Play area music with its ambience** for a two-layer preview. It uses the default relative gains, without live voice, combat or underwater processing. **Repeat** cycles a recording for close listening. The individual WAV and MP3 downloads stay isolated. The library works offline, outside the game build.

### Rebuild and review

Sound produced the original recordings. The instrument lists constrain the requests. They describe the intended arrangement, as do the notes, harmonies, tempos and bar counts. The performances vary in timing, phrasing and instrument color. The score has no uploaded reference tracks or sampled game audio.

The game ships stereo music at 44.1 kHz and 128 kbps, stereo environmental loops at 32 kHz and 96 kbps, and mono effect banks at 32 kHz and 80 kbps. The listening library retains the edited 48 kHz PCM masters. Related effects share a file to limit requests. Normal playback never downloads the whole library.

| Reviewed game assets | MP3 files | Size | Playing time |
| --- | ---: | ---: | ---: |
| Travel and duels | 112 | 60.63 MB | 63 min 02 s |
| Boss encounters | 8 | 5.46 MB | 5 min 41 s |
| Local ambience | 68 | 17.67 MB | 24 min 26 s |
| Moving mechanisms, water and fire | 11 | 1.01 MB | 1 min 23 s |
| Effect banks including separation between takes | 28 | 7.40 MB | 12 min 18 s |

The complete v1 mix uses 92,177,067 bytes. Its highest estimated true peak after MP3 decoding is −3.13 dBTP. For comparison, spawning at camp with the fire lit and fists equipped uses about 1.8 MB of audio on a cold cache. The night and day sets load separately.

The first two commands below work from the repository alone. The last three also need the private Sound WAVs in `$QTA/originals` and the matching prompt archive at `$QTA/prompts.json`. All commands run locally. Export replaces the game MP3s and regenerates the edited masters.

```sh
pnpm -s audio:plan --check
uv run scripts/audio/verify.py
export QTA="$HOME/Music/Quinch Theft Auto 67/v1"
uv run scripts/audio/export.py "$QTA"
uv run scripts/audio/verify.py --manifest docs/audio/v1/mix.json --report "$QTA/analysis.json"
uv run scripts/audio/listen.py "$QTA"
```

For an edit, pass one or more master IDs after the export directory. A partial render records its results in `partial.json`. Run a full export before rebuilding the library. Read the review flags before accepting a master. The night cues **Beneath the Arch** and **Out of Range** leave 10.61 and 11.05 seconds of quiet for the underlying water and wind.

### Production and acceptance

1. Validate the catalog, routing, durations and allowed instruments before submitting. Start with small independent batches and respect service receipts. Preserve original masters privately. The public assets are edited game files only.
2. Audition isolated events for identity, onset, cross-slot bleed, clipped tails and silence. Compare several alternating steps. Skip any unusable take. Keep gameplay warnings distinct on small speakers. Never boost an empty slot into noise.
3. Check both halves of every musical or ambient pair for distinct content, stable perspective, credible instrumentation, speech, discontinuities and excessive low end. Trim and crossfade loop boundaries. A seed does not guarantee a matching performance or correct notes.
4. Aim for music at −20 LUFS, environmental loops at −24 LUFS and transient peaks below −3 dBFS before runtime gains. Leave headroom for overlapping actions. Duck music under voice and important attacks. Use a protective master compressor, bounded simultaneous sources, distance attenuation and short gain ramps.
5. Load only assets needed nearby. Keep audio off the first-frame critical path. Verify a quiet idle player, changes of surface, rapid fire, a boss phase, a ferry, day and night, hidden tabs, mute, leave and rejoin. An unavailable device or file must never block the game.
