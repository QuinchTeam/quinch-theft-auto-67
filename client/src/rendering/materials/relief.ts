// Two staggered courses repeat as one tile. RG stores the bevels of flat
// blocks, BA the curved faces and overlapping lips of clay roof tiles.
export const courseSize = 16

export function courseNormals() {
  const pixels = new Uint8Array(courseSize * courseSize * 4)
  const roll = [-24, -21, -16, -11, -7, -4, -2, 0, 0, 2, 4, 7, 11, 16, 21, 24]
  for (let y = 0; y < courseSize; y++) {
    const row = y % 8
    for (let x = 0; x < courseSize; x++) {
      const column = (x + (y < 8 ? 0 : 8)) % courseSize
      const i = (y * courseSize + x) * 4
      pixels[i] = 128 + (column === 0 ? -24 : column === 15 ? 24 : 0)
      pixels[i + 1] = 128 + (row === 0 ? -22 : row === 7 ? 22 : 0)
      pixels[i + 2] = 128 + roll[column]
      pixels[i + 3] = 128 + (row === 7 ? 28 : -4)
    }
  }
  return pixels
}

export const courseRelief = `
uniform sampler2D courseMap;
vec3 courseNormal(vec3 n, vec3 p, vec2 uv, vec2 blocks, bool roof) {
  // Sample before staggering the painted joints. The continuous coordinate
  // keeps mip selection stable even when a pixel straddles two courses.
  vec2 tile = blocks * vec2(1.,.5);
  vec4 slopes = (texture2D(courseMap,tile)*255.-128.)/128.;
  vec2 slope = roof ? slopes.ba : slopes.rg;
  vec2 span = fwidth(tile) * ${courseSize}.;
  float detail = 1.-smoothstep(.75,2.,max(span.x,span.y));

  // Recover the two local axes from the actual panel, including mirrored
  // walls and sloping roofs. Degenerate UVs leave the face normal alone.
  vec3 dx=dFdx(p), dy=dFdy(p);
  vec2 u=dFdx(uv), v=dFdy(uv);
  vec3 across = dx*v.y - dy*u.y;
  vec3 down = dy*u.x - dx*v.x;
  float scale = max(dot(across,across),dot(down,down));
  float orientation = sign(u.x*v.y-u.y*v.x);
  vec3 relief = (across*slope.x + down*slope.y) * inversesqrt(max(scale,1.e-16));
  return normalize(n + relief * orientation * detail);
}
`
