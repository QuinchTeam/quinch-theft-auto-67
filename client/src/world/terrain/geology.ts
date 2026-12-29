// Use oblique coordinates on the cut face. The larger faults stay legible
// across the valley while the small flakes only resolve at walking distance.
export const geology = `
// Grass, loam and rock each have their own height within the painted
// texel. Exposed grains and blades break through the adjacent material
// first. Widen the transition in the distance to keep tiny edges stable.
vec3 layerWeights(vec3 cover, vec3 height, float close) {
  vec3 top = cover + .56 * clamp(height, 0., 1.);
  float peak = max(top.r, max(top.g, top.b));
  vec3 weights = cover * max(vec3(0.), top - peak + mix(.47, .23, close));
  return weights / max(dot(weights, vec3(1.)), .00001);
}

vec3 rockFace(vec3 col, vec3 p, vec3 normal, float exposure, float grain, float patches, float waste,float island){
  vec2 across = vec2(.831*p.x+.556*p.z, p.y+.173*p.z-.24*p.x);
  vec2 along = vec2(.644*p.z-.765*p.x+.28*p.y, p.y+.095*p.x);
  float fold = noise(across*.041)+.61*noise(along*vec2(.061,.034));
  float joint = noise(along*vec2(.25,.082)+vec2(2.4,-1.34)*fold);
  float rubble = noise(across*vec2(.51,.89)+joint*1.8);
  float grit = noise(along*vec2(1.65,2.38)+.35*rubble);
  float weather = .41*patches + .33*rubble + .27*grit + .18*grain;
  // Deep seams run through several beds. Edges catch light on one
  // side of the fracture, and each exposed slab has a different patina.
  float line = joint+.21*weather+.19*fold;
  float stress = smoothstep(.35,.75,rubble+.11*fold-.08*weather);
  float breakage = stress*(1.-smoothstep(.008,.063,abs(line-.714)));
  float rim = stress*(1.-smoothstep(.007,.048,abs(line-.776)));
  float cut = .18*across.y + 4.9*fold + 1.23*joint + .62*weather;
  float lip = fract(cut);
  float flake = smoothstep(.67,.9,rubble+.24*joint);
  float shelf = flake*(smoothstep(.81,.98,lip)*.17 - (1.-smoothstep(.025,.21,lip))*.26);
  float facet = noise(vec2(floor(cut),along.x*.135+joint*.29));
  float rust = smoothstep(.38,.86,joint+.37*fold-.26*patches);
  vec3 cap = mix(vec3(.265,.298,.311),vec3(.599,.419,.248),rust);
  cap *= .56+.54*weather+.34*facet;
  vec3 face = mix(col,cap,.41*(1.-waste));
  face *= .72+.27*facet+.32*weather+shelf-.36*breakage+.19*rim;
  // Wet ledges above the tree line remain bare. Ferns and moss collect
  // on the flatter, sheltered shelves below them.
  float damp = (1.-smoothstep(89.,135.,p.y))*(1.-waste)*smoothstep(.22,.84,normal.y);
  float moss = smoothstep(.71,1.06,fold*.5+weather*.64+.35*joint-.18*facet);
  vec3 lichen = mix(vec3(.128,.249,.142),vec3(.456,.532,.197),.79*weather+.26*facet);
  face = mix(face,lichen,.85*damp*moss);
  if (island>.001) {
    // Deep vertical runnels and pale calcite cut through darker bedding.
    // Ferns favour pockets where the cliff rounds over into a shelf.
    float runnel = noise(p.xz*.81 + vec2(.47*fold+.44*joint,.065*p.y+.19*rubble));
    float slot = smoothstep(.21,.72,fold-.14*facet)
      * (1.-smoothstep(.007,.089,abs(runnel-.46+.08*joint+.11*grit)));
    float calcite = smoothstep(.58,.94,runnel+.13*grit);
    float chalk = .16 + .51*weather + .29*facet + .128*calcite;
    vec3 karst = mix(vec3(.108,.149,.172),vec3(.658,.696,.664),chalk);
    karst *= .85+.24*runnel+.17*grain-.19*slot-.24*breakage+shelf+.12*rim;
    float growth = smoothstep(.73,.97,.39*joint+.39*rubble+.63*normal.y+.27*weather+.07*grit);
    vec3 fern = mix(vec3(.069,.209,.125),vec3(.341,.53,.174),.58*weather+.44*runnel);
    karst = mix(karst,fern,growth*smoothstep(1.3,3.7,p.y));
    karst *= .59+.41*smoothstep(.04,2.1,p.y+.33*grain);
    face = mix(face,karst,island);
  }
  return mix(col,face,exposure);
}
`
