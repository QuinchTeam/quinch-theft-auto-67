import type { Weapon } from "../../../shared/actions.js"

// Hand-painted on a 32px grid. The leather wraps, garnet, brass fuse and
// crystal match the geometry worn by the player.
const sprites = [
  <g>
    <path fill="#753f30" d="M4 9h4V7h5V5h6v2h6v3h3v10h-3v4h-3v5H9v-6H6v-4H4z" />
    <path fill="#d57c48" d="M5 10h4V8h5V6h4v2h6v3h3v8h-3v4H9v-3H7v-3H5z" />
    <path fill="#f5a965" d="M5 10h3v6H5zm5-2h3v8h-3zm5-2h3v9h-3zm5 2h3v6h-3zM9 17h4v2h3v3H9z" />
    <path fill="#ffdb92" d="M5 10h3v2H5zm5-2h3v2h-3zm5-2h3v3h-3zm5 2h3v2h-3z" />
    <path fill="#874435" d="M8 11h1v6H8zm5-2h1v8h-1zm6-1h1v6h-1zm-4 6h8v2h-6v2h6v2h-5v2h-2v-3h-2v-4h1z" />
    <path fill="#ffc47d" d="M16 15h8v-4h2v7h-2v2h-2v-3h-6z" />
    <path fill="#438984" d="M9 22h14v6H9z" />
    <path fill="#a9ede1" d="M9 22h14v2H9zm0 4h9v2H9z" />
    <path fill="#ffca63" d="M19 24h3v3h-3z" />
  </g>,
  <g>
    <path fill="#ba5933" d="M2 5h11v2h5v2h4v2h2v4h2v4h2v10h-3v-9h-2v-4h-2v-3h-3v-2h-4V9h-4V7H2z" />
    <path fill="#ffca72" d="M3 4h9v1H3zm8 1h5v2h-5zm5 2h4v2h-4zm7 5h2v4h-2zm2 4h2v4h-2zm2 4h1v8h-1z" />
    <path
      fill="#ffe8af"
      d="M3 5h2v2H3zm23 22h2v3h-2zM5 7h1v1H5zm1 1h1v1H6zM7 9h1v1H7zM8 10h1v1H8zM9 11h1v1H9zM10 12h1v1h-1zM11 13h1v1h-1zM12 14h1v1h-1zM13 15h1v1h-1zM14 16h1v1h-1zM15 17h1v1h-1zM16 18h1v1h-1zM17 19h1v1h-1zM18 20h1v1h-1zM19 21h1v1h-1zM20 22h1v1h-1zM21 23h1v1h-1zM22 24h1v1h-1zM23 25h1v1h-1zM24 26h2v1h-2z"
    />
    <path fill="#6a362b" d="M16 10h5v2h2v2h-4v-2h-3z" />
    <path fill="#d57d3f" d="M5 25 26 4l2 2L7 27H5z" />
    <path fill="#fff0c2" d="M5 25 26 4l1 1L6 26H5z" />
    <path fill="#7ab3c6" d="M21 7h3v3h3V7h2V3h-5v2h-3z" />
    <path fill="#edffff" d="M21 7h3V5h2V3h3v2h-3v2h-2z" />
    <path fill="#ff6e42" d="M3 24h2v-2h2v-2h2v4H7v2H3zm4 4h2v-2h2v-2h2v3h-2v2H7z" />
  </g>,
  <g>
    <path fill="#7a463b" d="m3 26 19-19 3 3L6 29H3z" />
    <path fill="#cf8652" d="m4 26 7-7 1 1-7 7z" />
    <path fill="#f0b655" d="M2 26h4v4H2zm4-10h3v2h2v2h2v2h2v3h-3v-2h-2v-2H8v-2H6z" />
    <path fill="#ffeeb1" d="M2 26h3v2H2zm4-10h3v2H6zm4 3h2v2h-2zm3 3h2v2h-2z" />
    <path fill="#719aae" d="M10 18 23 5l6-3-1 5-3 3-12 12z" />
    <path fill="#c8e3e6" d="M10 18 23 5l6-3-3 4-14 14z" />
    <path fill="#fffde6" d="M10 18 23 5l6-3-5 4-13 13zM14 20 26 8l2-3v2L15 20z" />
    <path fill="#e78a3a" d="M9 18h4v4H9z" />
    <path fill="#98fcdf" d="M10 19h2v2h-2z" />
  </g>,
  <g>
    <path
      fill="#252b35"
      d="M1 19h5v-2h4v-3h4v-2h6V9h4V7h2v2h3V7h2v4h-4v2h-5v3h-4v3h2v3h3v4h-4v-2h-2v-2h-2v-3h-2v5h-3v-6H8v2H6v2H4v2H1z"
    />
    <path fill="#6e8795" d="M8 16h5v-2h4v-2h4v3h-3v2h-5v2h-3v-2H8zm9 2h1v2h2v3h2v2h-2v-2h-2v-2h-1z" />
    <path fill="#c1d6d6" d="M10 15h3v-2h4v-2h5v1h-4v2h-4v2h-4zm12-3h3v-2h4V9h2v2h-5v2h-4z" />
    <path fill="#b64d29" d="M1 19h4v-2h4v2H6v2H4v2H1zm17-6h3v-2h4v3h-4v2h-3zm-7 6h2v5h-2z" />
    <path fill="#ff9850" d="M1 19h4v-2h3v1H6v2H3v2H1zm17-6h3v-2h3v1h-2v2h-4z" />
    <path fill="#ffda88" d="M12 16h2v1h-2zm9-5h2v1h-2z" />
  </g>,
  <g>
    <path fill="#81429f" d="M3 26h3L21 11l2 2L7 29H3z" />
    <path fill="#c58cf4" d="M5 26 20 11l1 1L6 27z" />
    <path
      fill="#efaa42"
      d="M2 26h4v4H2zm6-5h3v3H8zm6-6h3v3h-3zm2-7h2v4h2v2h4v2h-6v-2h-2zm6-4h3v2h-3zm5 4h2v3h-2z"
    />
    <path fill="#fff6ae" d="M2 26h2v2H2zm6-5h2v2H8zm8-13h2v2h-2zm6 6h3v2h-3z" />
    <path fill="#387bd4" d="M19 8h2V6h3V4h4v5h-2v3h-3v1h-4z" />
    <path fill="#50eaf5" d="M19 8h2V6h3V4h4v2h-2v2h-2v2h-5z" />
    <path
      fill="#e7ffff"
      d="M20 8h2V6h3v2h-2v2h-3zm-7-5h1V1h1v2h2v1h-2v2h-1V4h-1zm14 14h1v-2h1v2h2v1h-2v2h-1v-2h-1z"
    />
    <path fill="#64e9eb" d="M16 18h2v2h-2zM7 12h2v2H7z" />
  </g>,
  <g>
    <path fill="#854340" d="M2 27h2l16-16 2 2L6 29v1H2z" />
    <path fill="#df8260" d="M4 27 13 18l1 1-9 9z" />
    <path fill="#57778c" d="M9 17 21 5l9-3-3 9-12 12z" />
    <path fill="#eafbee" d="M9 17 21 5l9-3-7 5-11 12zM14 22 26 10l4-8-2 9-13 12z" />
    <path fill="#98bdc9" d="M11 17 22 6l8-4-6 6-11 11z" />
    <path fill="#202f47" d="m13 18 12-12-3 5-8 9z" />
    <path fill="#61eccb" d="M15 16h2v2h-2zm3-3h2v2h-2zm3-3h1v2h-1z" />
    <path fill="#b46a2d" d="M1 26h5v5H1zm5-13h2v3h3v2h3v3h2v3h3v2h-6v-3h-3v-2H7v-3H5v-5z" />
    <path fill="#ffce66" d="M1 26h4v3H1zm4-13h2v4h3v2h3v3h3v2h3v1h-5v-2h-3v-2H9v-2H6v-2H5z" />
    <path fill="#fffabe" d="M5 13h2v2H5zm5 5h3v2h-3zm7 6h2v2h-2zM2 26h2v2H2z" />
    <path fill="#00ab9f" d="M9 19h4v4H9z" />
    <path fill="#bcfff0" d="M10 19h2v2h-2z" />
  </g>,
  <g>
    <path
      fill="#ebb44e"
      fillRule="evenodd"
      d="M20 2h6v2h2v5h-2v2h-6V9h-2V4h2zm1 2v1h-1v3h1v1h4V8h1V5h-1V4z"
    />
    <path fill="#303c37" d="M11 7h8v3h3v2h2v4h2v8h-2v3h-3v2H10v-2H7v-3H5v-8h2v-4h2v-2h2z" />
    <path
      fill="#6d8e4c"
      d="M10 11h4v4h-4zm6 0h5v4h-5zM7 16h4v4H7zm6 0h6v4h-6zm8 0h3v4h-3zM7 22h4v3H7zm6 0h6v3h-6zm8 0h3v3h-3zM11 26h4v2h-4zm5 0h4v2h-4z"
    />
    <path fill="#c5d977" d="M10 11h4v2h-4zm6 0h4v2h-4zM7 16h4v2H7zm6 0h6v2h-6zM7 22h4v1H7z" />
    <path fill="#ff953f" d="M8 14h15v2H8z" />
    <path fill="#ffc96a" d="M8 14h7v2H8z" />
    <path fill="#8197a2" d="M9 6h11v4H9zM8 6h3v4H8zm-2 4h3v6H6zm-2 5h3v5H4z" />
    <path fill="#e2ece2" d="M9 6h10v2H9zM8 8h2v3H8zm-2 3h2v4H6z" />
    <path fill="#ff7643" d="M13 5h4v2h-4z" />
  </g>,
]

const rifle = (
  <g>
    <path fill="#26343e" d="M1 21h6v-3h4v-3h5v-2h5v-2h5V9h5v3h-5v2h-4v2h-4v3h-3v4h-3v-3H8v3H5v2H1z" />
    <path fill="#8fb5c4" d="M2 20h4v-2h4v-3h5v-2h6v3h-5v2h-5v2H7v2H4v2H2zm19-9h4V9h6v1h-5v3h-5z" />
    <path fill="#b7fcff" d="M8 18h3v-3h4v-2h5v1h-4v2h-4v2H8zm20-9h3v2h-3z" />
    <path fill="#456879" d="M6 11h4V9h5V6h5v5h-4v2h-5v2H6z" />
    <path fill="#5edfff" d="M6 11h3v3H6zm10-5h4v4h-4zm-5 3h4v1h-4z" />
    <path fill="#f7fdd4" d="M17 6h2v2h-2zm-2 9h2v2h-2z" />
  </g>
)

export function WeaponIcon({ weapon, sniper }: { weapon: Weapon; sniper?: boolean }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 32 32" shapeRendering="crispEdges">
      {sniper && weapon === 3 ? rifle : sprites[weapon]}
    </svg>
  )
}
