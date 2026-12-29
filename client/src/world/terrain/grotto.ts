import { caves, type Cave } from "../../../../shared/palawan/caves.js"

// The stone and sand share the positions of the glowing geodes. One
// repeating light field per passage keeps the cost independent of the
// number of crystal facets. Each chamber has its own mineral colour.
export const geodes = caves.map((c, i) => {
  const count = Math.round(c.width / 5.6)
  return { cave: c, count, spacing: c.width / count, colour: [0x37efd6, 0xffae49, 0xa080ff][i] }
})

function offset(c: Cave) {
  const x = "(p.x-" + c.x + ".)", z = "(p.z+" + (-c.z) + ".)"
  return c.cos > 0.5 ? "vec2(" + x + "," + z + ")" : "vec2(" + z + ",-" + x + ")"
}

export const grottoLight = `
vec3 passage(vec3 col,vec2 q,float y,float span,float spacing,vec3 glow){
  float dark=(1.-smoothstep(span-4.,span+.9,abs(q.x)))*(1.-smoothstep(6.4,9.,abs(q.y)));
  float lane=(q.x+span)/spacing;
  // Alternate crystals between the two sides. The opposite wall still
  // catches a little light from the previous and next cluster.
  float x=(fract(lane)-.5)*spacing;
  float z=q.y*(1.-2.*mod(floor(lane),2.));
  float height=y+7.52;
  float pulse=.95+.05*sin(time*1.16+floor(lane)*4.18);
  float lamp=1./(1.+.24*(x*x+(z-4.66)*(z-4.66)+height*height));
  float side=spacing-abs(x);
  lamp+=1./(1.+.24*(side*side+(z+4.66)*(z+4.66)+height*height));
  vec3 inner=col*vec3(.22,.29,.37)+(.15+col*1.5)*glow*lamp*pulse;
  return mix(col,inner,dark);
}
vec3 grotto(vec3 col,vec3 p){
  if(p.y>-.65 || p.x<1126. || p.x>1900. || p.z> -1084. || p.z< -1958.)return col;
  ${geodes.map(({cave: c, colour, spacing}) => {
    const rgb = [16, 8, 0].map((s) => (((colour >> s) & 255) / 255).toFixed(4))
    return `{
      vec2 q=${offset(c)};
      if(abs(q.x)<${c.width / 2 + 1}. && abs(q.y)<9.)
        return passage(col,q,p.y,${c.width / 2}.,${spacing.toFixed(5)},vec3(${rgb.join(",")}));
    }`
  }).join("\n")}
  return col;
}
`
