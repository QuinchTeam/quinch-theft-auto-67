// Sixteen-unit silhouettes keep the navigation legible at touch and HUD sizes.
const paths = {
  book: "M1 2h5v1h2v1h1V3h2V2h5v11h-5v1H9v1H7v-1H5v-1H1zm2 2v7h3v1h1V5H6V4zm7 1v7h1v-1h3V4h-3v1z",
  lock: "M5 1h6v1h1v2h1v3h2v8H1V7h2V4h1V2h1zm1 2v1H5v3h6V4h-1V3zm1 6v4h2V9z",
  back: "M6 2h3v2H7v2H5v1h10v2H5v1h2v2h2v2H6v-2H4v-2H2V9H1V7h1V6h2V4h2z",
  inventory: "M6 1h4v2h2v1h1v3h2v6h-2v2H3v-2H1V7h2V4h1V3h2zm1 2h2V2H7zM5 6v1h6V6zm0 3v4h6V9zm1 1h4v2H6z",
  characters: "M5 1h6v1h2v7h-2v2h2v1h2v3H1v-3h2v-1h2V9H3V2h2zm0 4v4h6V4H9v1zm1 1h1v2H6zm3 0h1v2H9zm-3 5v1h1v1h2v-1h1v-1z",
  runes: "M4 1h8v2h2v2h2v3h-2v2h-2v2h-2v2H9v1H7v-1H6v-2H4v-2H2V8H0V5h2V3h2zm1 2v2H3v1h3V5h1V3zm4 0v2h1v1h3V5h-2V3zM6 8v2h1v2h2v-2h1V8z",
  armory: "M1 1h3v1h1v1h1v1h1v1h1v1h1V5h1V4h1V3h1V2h1V1h2v4h-1v1h-1v1h-1v1h-1v1h2V8h2v2h-1v1h-1v1h1v1h1v2h-2v-1h-1v-1h-1v1h-1v1H8v-2h1v-1h1v-1H9v-1H7v1H6v1h1v1h1v2H6v-1H5v-1H4v1H3v1H1v-2h1v-1h1v-1H2v-1H1V8h2v1h2V8H4V7H3V6H2V5H1z",
  map: "M1 3h2V2h2V1h2v1h2v1h2V2h2V1h2v12h-2v1h-2v1H9v-1H7v-1H5v1H3v1H1zm4 1v7h1V4zm5 1v7h1V5z",
  close: "M2 2h3v2h2v2h2V4h2V2h3v3h-2v2h-2v2h2v2h2v3h-3v-2H9v-2H7v2H5v2H2v-3h2V9h2V7H4V5H2z",
  menu: "M1 2h14v3H1zm0 5h14v3H1zm0 5h14v3H1z",
  resume: "M3 1h2v1h2v1h2v2h2v1h2v1h2v2h-2v1h-2v1H9v2H7v1H5v1H3z",
  leave: "M1 1h7v2H3v10h5v2H1zm9 2h2v2h2v2h2v2h-2v2h-2v2h-2v-3h1V9H5V7h6V6h-1z",
  audio: "M1 6h3V4h2V2h2v12H6v-2H4v-2H1zm9-1h2v6h-2zm2-3h2v2h1v8h-1v2h-2v-2h1V4h-1z",
  fullscreen: "M1 1h6v2H3v4H1zm8 0h6v6h-2V3H9zM1 9h2v4h4v2H1zm12 0h2v6H9v-2h4z",
  chest: "M3 2h10v1h2v11H1V3h2zm1 2v3h8V4zm-1 5v3h10V9h-3v2H6V9z",
  stamp: "M5 1h6v1h1v4h-1v2h2v1h2v3H1V9h2V8h2V6H4V2h1zm2 2v2h2V3zm-5 11h12v1H2z",
}

export function PixelIcon({ name }: { name: keyof typeof paths }) {
  return (
    <svg viewBox="0 0 16 16" className="pixel-icon" aria-hidden="true" shapeRendering="crispEdges">
      <path fillRule="evenodd" fill="currentColor" d={paths[name]} />
    </svg>
  )
}
