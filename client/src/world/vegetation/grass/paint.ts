// The soil and every grass layer read the same colour field in metres.
// Keep it independent of streaming rings, camera heading and wind.
export const meadowPaint = `
float pasture(vec2 p, vec4 brush) {
  vec2 q = vec2(.147*p.x+.051*p.y,.203*p.y-.063*p.x);
  float field = noise(q) + dot(brush.ga,vec2(.054,.103));
  // The broken edges sit inside larger quiet shapes. A little continuous
  // colour across the thresholds keeps them soft on a receding hillside.
  return .39*smoothstep(.12,.9,field) + .31*smoothstep(.28,.41,field)
       + .3*smoothstep(.56,.68,field);
}
vec3 fieldColour(vec3 paint, float field) {
  vec3 cool = paint*vec3(.664,.875,.95) + vec3(.018,.028,.067);
  vec3 sunlit = paint*vec3(1.17,1.018,.79) + vec3(.105,.072,.006);
  return mix(cool,sunlit,field);
}

// Stroke a single shaded margin, fading it as the blade approaches pixel
// size. A tuft keeps some unlined blades to break up the dark accents.
float bladeInk(float side, float t) {
  float edge = 1.-t-side;
  float width = max(fwidth(edge),.001);
  return (1.-smoothstep(.48,1.44,edge/width)) * (1.-smoothstep(.46,1.38,width))
       * smoothstep(.04,.34,t) * (1.-smoothstep(.79,.98,t));
}
`
