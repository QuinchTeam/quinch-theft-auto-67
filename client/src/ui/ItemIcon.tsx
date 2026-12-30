import { memo } from "react"
import type { Weapon } from "../../../shared/actions.js"
import { fishById, type Fish } from "../../../shared/fish.js"
import { weaponNames } from "../input/weapon-wheel.js"
import { WeaponIcon } from "./WeaponIcon.js"

export function Coin() {
  return (
    <svg className="coin" viewBox="0 0 20 20" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#b46035" d="M6 1h8v2h3v3h2v9h-2v2h-3v2H6v-2H3v-2H1V6h2V3h3z" />
      <path fill="#ffbd42" d="M6 1h8v2h3v3h2v7h-2v2h-3v2H6v-2H3v-2H1V6h2V3h3z" />
      <path fill="#fff39b" d="M6 1h8v2H6zM3 3h3v3H3zM1 6h2v5H1zm15 7h2v2h-2zm-4 2h4v2h-4z" />
      <path fill="#c77724" fillRule="evenodd" d="M7 4h6v2h2v6h-2v1h2v2h-3v-1H7v-2H5V6h2zm1 2v6h3v-2h2V6z" />
      <path fill="#ffea8c" d="M8 6h4v2h-2v3H8z" />
    </svg>
  )
}

const currency = new Intl.NumberFormat("en-US")

export function Wallet({ coins }: { coins: number }) {
  const balance = currency.format(coins)
  const label = balance + (coins === 1 ? " Quinch Coin" : " Quinch Coins")
  return <span className="wallet" aria-label={label} title={label}><Coin />{balance}</span>
}

function Rod() {
  return (
    <svg viewBox="0 0 32 32" shapeRendering="crispEdges" aria-hidden="true">
      <path fill="#98d6dd" d="M24 4h2v16h-1V6h-1zM25 21h1v5h-1v1h-3v-1h-1v-3h2v2h2z" />
      <path fill="#ae582e" d="M2 27h2v-3h2v-4h2v-4h2v-3h2v-3h3V7h3V5h4V3h5v3h-5v2h-3v2h-3v3h-2v3h-2v3h-2v4H8v4H6v3H2z" />
      <path fill="#ffcf74" d="M7 18h2v-4h2v-3h2V9h2V7h3V5h4V3h4v2h-4v1h-3v2h-3v2h-2v2h-2v3h-2v4H7z" />
      <path fill="#a4edda" d="M2 27h4v3H2zm4-7h4v2H6zm5-8h3v2h-3zm7-7h2v3h-2zm6-2h3v2h-3z" />
      <path fill="#396179" d="M10 18h6v2h2v5h-2v2h-6v-2H8v-5h2z" />
      <path fill="#83afc1" d="M10 18h6v2h2v3h-2v2h-6v-2H8v-3h2z" />
      <path fill="#e9ffef" d="M10 18h5v2h-5zm6 4h4v2h-4z" />
      <path fill="#213846" d="M11 20h4v3h-4z" />
      <path fill="#ee5b44" d="M24 14h3v2h2v4h-7v-4h2z" />
      <path fill="#fff4c9" d="M22 18h7v2h-2v2h-3v-2h-2zM24 15h1v2h-1z" />
    </svg>
  )
}

// The fins, flank markings and profile identify the species even at hotbar size.
const profiles = {
  carp: ["deep", "scales", "#f3a443"],
  tilapia: ["deep", "bands", "#7098a5"],
  barb: ["deep", "stripe", "#e46d4c"],
  perch: ["deep", "spots", "#b6ae57"],
  snakehead: ["long", "spots", "#98a569"],
  catfish: ["long", "whiskers", "#bfc2a0"],
  milkfish: ["fork", "stripe", "#acd5de"],
  mullet: ["long", "stripe", "#91b9b9"],
  ponyfish: ["deep", "plain", "#f8d584"],
  scad: ["fork", "plain", "#e7c659"],
  mackerel: ["fork", "spots", "#92babe"],
  sardine: ["long", "plain", "#92d7ea"],
  chromis: ["deep", "sheen", "#86ffe0"],
  sergeant: ["deep", "bands", "#ffe769"],
  flyingfish: ["long", "wing", "#c3eafa"],
  trout: ["fork", "stripe", "#ff9583"],
  tawilis: ["long", "scales", "#a2bcde"],
  archerfish: ["fork", "bands", "#e2b642"],
  gourami: ["deep", "whiskers", "#e5a08b"],
  barramundi: ["fork", "scales", "#a7cee3"],
  golden: ["deep", "bands", "#ffb138"],
  angelfish: ["deep", "rings", "#ffe35e"],
  bluefin: ["deep", "spots", "#3389ff"],
  mahi: ["fork", "sheen", "#ffdb3a"],
  yellowfin: ["fork", "finlets", "#ffdc44"],
  eel: ["eel", "spots", "#f5ce74"],
  grouper: ["deep", "spots", "#ed9e69"],
  trevally: ["deep", "scales", "#9ab8c3"],
  sailfish: ["bill", "sail", "#47b2fb"],
  marlin: ["bill", "stripe", "#5688ff"],
} as const

const markings = {
  plain: null,
  bands: <path fill="#152f4c" opacity=".78" d="M12 8h3v9h-2v-3h-1zm6 0h3v9h-2v-3h-1zm6 2h2v6h-2z" />,
  spots: <path fill="#213046" opacity=".77" d="M13 10h2v2h-2zm6 1h2v2h-2zm4 3h2v2h-2zm-8 1h2v2h-2zm11-4h2v2h-2z" />,
  stripe: <path fill="currentColor" d="M10 12h15v1h4v2H14v-1h-4z" />,
  sheen: <path fill="currentColor" d="M10 11h12v1h5v2H14v-1h-4zM13 16h3v1h-3zm5-1h2v1h-2z" />,
  scales: <path fill="#fff9dc" opacity=".65" d="M12 11h3v1h-3zm5-1h3v1h-3zm4 2h3v1h-3zm-6 2h3v1h-3zm5 1h3v1h-3zm5-1h2v1h-2z" />,
  whiskers: <path fill="#fff5da" d="M4 16h3v1H5v3H4zm3 1h2v4H8v-3H7zm1-1h2v2h2v2h-1v-1H9v-2H8z" />,
  rings: <path fill="currentColor" d="M11 9h2v7h2v2h-3v-2h-1zm5-1h2v7h3v2h-4v-2h-1zm5 1h2v5h3v2h-4v-2h-1z" />,
  finlets: <path fill="currentColor" d="M19 9V3h2v3h2v4zm5 0h2v2h-2zm3 1h2v2h-2zm-4 8h3v2h-3zm4-1h2v2h-2z" />,
  wing: <path fill="currentColor" d="M11 14h5v-3h3V9h3V7h3V5h6v3h-2v3h-3v2h-4v2H11z" />,
  sail: <path fill="currentColor" d="M11 10V7h2V4h2V3h2V1h5v2h3v2h2v3h2v5h-3v-3h-6v-1h-5v1z" />,
}

export const FishIcon = memo(function FishIcon({ fish, cooked = false }: { fish: Fish; cooked?: boolean }) {
  const [shape, pattern, accent] = profiles[fish.id as keyof typeof profiles] ?? profiles.scad
  const deep = shape === "deep"
  const eel = shape === "eel"
  const bill = shape === "bill"
  const body = cooked ? "#e08b42" : fish.color
  const fins = cooked ? "#bf5d36" : accent
  return (
    <svg className="fish-icon" viewBox="0 0 40 28" shapeRendering="crispEdges" aria-hidden="true">
      <g transform={bill ? "translate(5 0) scale(.87 1)" : undefined}>
        {eel ? (
          <>
            <path fill={body} d="M2 12h3v-2h10v1h4v2h3v3h3v2h6v-2h2v-3h2V9h3v7h-2v4h-3v2H23v-2h-3v-2h-4v-1H5v-1H2z" />
            <path fill={fins} d="M4 15h13v1h3v2h3v2h10v1H23v-1h-3v-2h-4v-1H5z" />
            <path fill="#162738" opacity=".8" d="M11 11h2v2h-2zm5 2h2v2h-2zm4 2h2v2h-2zm5 4h2v2h-2zm5-1h2v2h-2zm5-5h1v2h-1z" />
          </>
        ) : (
          <>
            <path fill={fins} d={deep
              ? "M8 9V7h3V5h3V3h3v2h4V3h2v3h3v3h2v3H9zm5 9h12v4h-4v3h-4v-2h-4zm15-5h3v-3h3V8h3v5h-1v3h1v5h-3v-2h-3v-3h-3z"
              : "M12 11V8h3V6h2V4h2v2h2v2h2v3zm1 6h8v3h-3v3h-2v-2h-3zm15-4h3v-3h2V8h2V6h3v4h-1v3h-2v3h2v3h1v4h-3v-2h-2v-2h-2v-3h-3z"} />
            {bill && <path fill="#bfe5ef" d="M-5 13H7v2H1v-1h-6z" />}
            <g transform={shape === "long" ? "translate(0 3) scale(1 .78)" : undefined}>
              <path fill={body} d={deep
                ? "M2 13h2v-3h3V8h3V6h11v1h4v2h3v3h3v5h-3v2h-3v2h-5v2h-9v-2H7v-2H4v-2H2z"
                : "M2 13h3v-2h3V9h5V8h9v1h4v2h3v1h3v5h-4v1h-4v2H11v-1H7v-2H4v-1H2z"} />
              <path fill="#082135" opacity=".27" d={deep
                ? "M7 8h3V6h11v1h4v2h3v3h-4v-2h-9V9H7z"
                : "M8 9h5V8h9v1h4v2h3v1h-4v-1h-9v-1H8z"} />
              <path fill="#fff5cf" opacity=".72" d={deep
                ? "M5 17h5v2h12v-1h5v1h-2v2h-5v1h-9v-1H7v-2H5z"
                : "M6 16h5v1h14v1h-2v1H11v-1H7z"} />
              <g color={fins}>{!cooked && markings[pattern]}</g>
              <path fill={fins} d="M11 14h5v1h3v2h-3v1h-3v-2h-2z" />
              <path fill="#fff9e4" opacity=".72" d="M8 10h4v1H8zm15 3h2v1h-2z" />
            </g>
          </>
        )}
        <path fill="#fff9db" d="M6 11h4v4H6z" />
        <path fill="#102238" d="M6 12h3v3H6zm-4 3h3v1H2z" />
        {cooked && (
          <>
            <path fill="#7e4225" d="M15 10h2v3h-1v3h-2v-3h1zm5 1h2v3h-1v3h-2v-3h1z" />
            <path fill="#fff0ce" d="M9 7V4h2V1h2v3h-2v3zm9-1V3h2V0h2v3h-2v3zm7 2V5h2V2h2v3h-2v3z" />
          </>
        )}
      </g>
    </svg>
  )
})

export function itemName(item: string, sniper = false) {
  if (!item) return "Empty"
  if (item === "rod") return "Fishing Rod"
  const [kind, id] = item.split(":")
  if (kind === "weapon") return id === "3" && sniper ? "Sniper" : weaponNames[Number(id) as Weapon]
  return (kind === "cooked" ? "Cooked " : "Raw ") + (fishById(id)?.name ?? "fish")
}

export const ItemIcon = memo(function ItemIcon({ item, sniper }: { item: string; sniper?: boolean }) {
  if (!item) return null
  if (item === "rod") return <Rod />
  const [kind, id] = item.split(":")
  if (kind === "weapon") return <WeaponIcon weapon={Number(id) as Weapon} sniper={sniper} />
  const fish = fishById(id)
  return fish ? <FishIcon fish={fish} cooked={kind === "cooked"} /> : null
})
