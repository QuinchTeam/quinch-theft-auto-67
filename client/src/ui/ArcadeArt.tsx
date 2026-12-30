import { reelSymbols } from "../../../shared/economy.js"

const symbols = {
  cherry: (
    <>
      <path fill="#498450" d="M5 14h2v-4h2V7h2V5h2V2h3v4h2v5h1v4h-2v-4h-1V8h-3V7h-1v2h-2v2H8v4H5z" />
      <path fill="#82b645" d="M11 4H8V3H3v3h2v2h5V6h3V4zm4-1h3V2h5v3h-2v2h-5V5h-1z" />
      <path fill="#bce85f" d="M3 3h5v1H3zm14 1h3V3h3v1h-2v1h-4z" />
      <path fill="#9f2143" d="M3 12h6v1h2v2h1v5h-2v2H4v-1H2v-2H1v-5h2zm12 0h6v2h2v6h-2v2h-6v-1h-2v-2h-1v-5h3z" />
      <path fill="#ef3540" d="M3 12h6v1h1v4H9v2H4v-1H2v-4h1zm12 0h5v2h2v3h-2v2h-5v-1h-2v-4h2z" />
      <path fill="#ff9883" d="M3 14h2v-1h2v2H5v1H3zm12 0h2v-1h2v2h-2v1h-2z" />
      <path fill="#fff5bd" d="M4 14h2v1H4zm12 0h2v1h-2z" />
    </>
  ),
  lemon: (
    <>
      <path fill="#448446" d="M15 6V4h2V2h6v4h-2v2h-6zM13 7h-3V5H8V2h4v1h2v4z" />
      <path fill="#a2d04c" d="M16 6h2V4h2V3h3v1h-2v2h-2v1h-3z" />
      <path fill="#c47326" d="M9 5h7v1h4v3h2v6h-2v3h-3v2h-4v1H8v-1H3v-2H1v-3h2v-5h2V8h2V6h2z" />
      <path fill="#ffcd2c" d="M9 5h7v1h3v3h2v5h-2v2h-3v2h-4v1H6v-1H3v-2H2v-1h2v-5h2V8h2V6h1z" />
      <path fill="#ffe849" d="M10 6h6v2h2v4h-2v3h-5v2H6v-2H5v-4h2V9h1V8h2z" />
      <path fill="#fffaca" d="M8 9h2V8h4v2h-3v1H9v2H7v-2h1z" />
      <path fill="#eb9e28" d="M14 14h2v1h-2zm3-2h2v1h-2zm-6 4h2v1h-2z" />
    </>
  ),
  plum: (
    <>
      <path fill="#5b4937" d="M11 9V4h2V1h3v3h-2v5z" />
      <path fill="#639d3f" d="M13 6h2V4h2V3h5v3h-2v2h-6z" />
      <path fill="#aae554" d="M17 4h4v1h-3v1h-3V5h2z" />
      <path fill="#55265f" d="M6 6h10v1h3v2h2v7h-1v3h-3v2h-3v1H9v-1H6v-2H4v-3H3V9h1V7h2z" />
      <path fill="#8c43b8" d="M6 6h9v1h3v2h2v7h-2v2h-3v2H9v-1H6v-2H4v-7h1V8h1z" />
      <path fill="#bd73e6" d="M6 8h5v2h2v5h-2v2H6v-2H5v-5h1zm11 1h2v5h-2z" />
      <path fill="#ffe1ed" d="M7 9h4v2H8v2H6v-3h1z" />
      <path fill="#742382" d="M12 7h2v3h1v5h-2v-4h-1z" />
    </>
  ),
  melon: (
    <>
      <path fill="#387b47" d="M1 14h2v-2h18v2h2v4h-2v2h-4v2H7v-2H3v-2H1z" />
      <path fill="#96d549" d="M1 14h22v2h-2v2h-4v2H7v-2H3v-2H1z" />
      <path fill="#fff1aa" d="M2 13h20v2h-2v2h-4v1H8v-1H4v-2H2z" />
      <path fill="#f14445" d="M11 3h2v2h2v2h2v2h2v2h2v2h1v1h-3v2h-4v1H9v-1H5v-2H2v-1h1v-2h2V9h2V7h2V5h2z" />
      <path fill="#ff7972" d="M11 4h1v2h-2v2H8v2H6v2H4v-1h1V9h2V7h2V5h2z" />
      <path fill="#492943" d="M11 8h2v2h-2zm-4 4h2v2H7zm8-1h2v2h-2zm-4 3h2v2h-2z" />
    </>
  ),
  bell: (
    <>
      <path fill="#a75b2c" d="M10 2h4v3h3v2h2v7h1v2h2v4h-7v2H9v-2H2v-4h2v-2h1V7h2V5h3z" />
      <path fill="#f5a623" d="M11 2h2v3h3v2h2v7h1v2h2v2H3v-2h2v-2h1V7h2V5h3zm-1 17h4v2h-4z" />
      <path fill="#ffdc34" d="M9 5h6v2h1v6h1v2H6v-2h1V8h2zm-5 11h16v1H4z" />
      <path fill="#fff6bf" d="M9 7h3v2h-2v4H8V9h1zm-4 9h8v1H5z" />
      <path fill="#f34343" d="M6 13h12v2H6z" />
    </>
  ),
  "7": (
    <>
      <path fill="#851d41" d="M3 3h19v5h-2v3h-2v3h-2v4h-1v4H7v-5h2v-3h2v-3h2V9H8v2H3z" />
      <path fill="#e7293d" d="M2 2h19v5h-2v3h-2v3h-2v4h-1v4H7v-5h2v-3h2v-3h2V8H7v2H2z" />
      <path fill="#ff6455" d="M3 3h17v2H3zm13 4h2v2h-2v3h-2v3h-2v3h-2v-3h1v-3h2V9h3z" />
      <path fill="#ffedbb" d="M3 3h13v1H4v3H3zm7 14h1v2h-1z" />
    </>
  ),
}

export function ReelIcon({ symbol }: { symbol: string }) {
  return (
    <svg viewBox="0 0 24 24" shapeRendering="crispEdges" aria-hidden="true">
      {symbols[symbol as keyof typeof symbols]}
    </svg>
  )
}

const idleReels = ["cherry", "7", "bell"]

export function SlotMachine({ reels = idleReels, rolling }: { reels?: string[]; rolling: boolean }) {
  return (
    <div className="slot-machine" data-rolling={rolling || undefined}>
      <div className="slot-marquee" aria-hidden="true"><i />Lucky <strong>777</strong><i /></div>
      <div className="slot-windows" role="img" aria-label={rolling ? "Spinning reels" : reels.join(", ")}>
        {reels.map((symbol, i) => (
          <div className="slot-window" key={i}>
            <div className="reel-strip">
              {rolling && Array.from({ length: 12 }, (_, j) => (
                <ReelIcon key={j} symbol={reelSymbols[(i * 2 + j) % reelSymbols.length]} />
              ))}
              <ReelIcon symbol={symbol} />
            </div>
          </div>
        ))}
      </div>
      <div className="slot-lights" />
    </div>
  )
}

const suits = {
  S: "M7 1h2v2h2v2h2v2h2v5h-4v-1H9v2h2v2H5v-2h2v-2H5v1H1V7h2V5h2V3h2z",
  H: "M2 2h4v1h1v1h2V3h1V2h4v2h2v5h-2v2h-2v2h-2v2H6v-2H4v-2H2V9H0V4h2z",
  D: "M7 0h2v2h2v2h2v2h2v4h-2v2h-2v2H9v2H7v-2H5v-2H3v-2H1V6h2V4h2V2h2z",
  C: "M6 1h4v1h2v4h-2v1h4v1h2v4h-2v1h-3v-1H9v1h2v2H5v-2h2v-1H5v1H2v-1H0V8h2V7h4V6H4V2h2z",
}

export function PlayingCard({ card }: { card: string }) {
  const suit = card.at(-1) as keyof typeof suits
  const rank = card.slice(0, -1)
  return (
    <div aria-hidden="true" className="playing-card" data-red={suit === "H" || suit === "D" || undefined} data-back={!card || undefined}>
      {card && (
        <>
          <span>{rank}</span>
          <svg viewBox="0 0 16 16" shapeRendering="crispEdges"><path fill="currentColor" d={suits[suit]} /></svg>
          <span>{rank}</span>
        </>
      )}
    </div>
  )
}
