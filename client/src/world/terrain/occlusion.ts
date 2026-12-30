// Approximate the loss of skylight where the terrain curves inward. The
// inverse of the screen-to-ground Jacobian puts the normal change in metres,
// so camera roll, zoom and perspective do not change the shade of a face.
export const terrainOcclusion = `
float terrainOcclusion(vec2 ground,vec2 normal,vec2 fromHero) {
  vec2 dx=dFdx(ground),dy=dFdy(ground);
  vec2 nx=dFdx(normal),ny=dFdy(normal);
  float area=dx.x*dy.y-dx.y*dy.x;
  if(abs(area)<1.e-10) return 0.;
  float bend=(dy.x*nx.y-dy.y*nx.x+dx.y*ny.x-dx.x*ny.y)/area;
  // Fade before the first 20 m tile can switch to coarser slopes.
  return .21*smoothstep(.055,.52,bend)*(1.-smoothstep(10.,20.,length(fromHero)));
}
`
