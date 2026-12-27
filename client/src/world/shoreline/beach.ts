// Grain, broken coral and tide lines use the same snapped coordinates as
// the adjoining land. At long range the mip-filtered colour remains.
export const beach = `
vec3 beachSand(vec3 p,vec4 fleck,float patches,float close){
  float damp=p.y+.046*fleck.g+.061*fleck.b+.074*(patches-.67);
  float dry=smoothstep(.064,.46,damp);
  float wash=fract(damp*5.6+noise(p.xz*.63)*.73);
  float rim=(1.-smoothstep(.032,.145,abs(wash-.64)))*(1.-dry);
  vec3 sand=mix(vec3(.56,.48,.355),vec3(.885,.812,.675),dry);
  float cord=sin(p.x*4.2+p.z*9.+patches*7.1+fleck.g*.44);
  float grit=dot(fleck,vec4(.138,.071,.086,.055));
  float chips=step(.39,fleck.r)*step(.16,fleck.b);
  float stones=step(.37,fleck.g)*step(.22,fleck.a);
  sand*=.94+.094*patches+grit+close*(.031*cord+.072*rim-.16*stones);
  sand+=vec3(.11,.136,.14)*chips*close;
  // Read the sky on the thin film left above the breaking wave.
  vec3 eye=normalize(cameraPosition-p);
  float sheen=(1.-dry)*pow(1.-clamp(eye.y,0.,1.),3.);
  return mix(sand,vec3(.79,.897,.916),.48*sheen);
}
`
