// Grain, broken coral and tide lines use the same snapped coordinates as
// the adjoining land. At long range the mip-filtered colour remains.
export const beach = `
vec3 beachSand(vec3 p,vec4 fleck,float patches,float close,float lagoon){
  float damp=p.y+.046*fleck.g+.061*fleck.b+.074*(patches-.67);
  float runup=damp-.081*strandPulse(p.xz);
  float dry=smoothstep(.075,.58,runup);
  float wash=fract(damp*5.6+noise(p.xz*.63)*.73);
  float rim=(1.-smoothstep(.032,.145,abs(wash-.64)))*(1.-dry);
  vec3 sand=mix(vec3(.56,.48,.355),vec3(.885,.812,.675),dry);
  // The noon light is warm. Counter it with pale shell grains so the
  // exposed tropical beach keeps a cool white between the gold flecks.
  vec3 shellSand=mix(vec3(.607,.6,.553),vec3(.901,.912,.995),dry);
  sand=mix(sand,shellSand,lagoon);
  float cord=sin(p.x*4.2+p.z*9.+patches*7.1+fleck.g*.44);
  float grit=dot(fleck,vec4(.138,.071,.086,.055));
  float chips=step(.39,fleck.r)*step(.16,fleck.b);
  float stones=step(.37,fleck.g)*step(.22,fleck.a);
  sand*=.94+.094*patches+grit+close*(.031*cord+.072*rim-.16*stones);
  // A soft ochre lip follows the tide mark; a cooler pass underneath keeps
  // the wet edge connected to the water instead of reading as a dotted line.
  sand+=close*rim*mix(vec3(-.037,-.018,.009),vec3(.062,.042,.012),dry);
  sand+=vec3(.11,.136,.14)*chips*close;
  sand=brushPaint(sand,fleck,.38*close);
  // Read the sky on the thin film left above the breaking wave.
  vec3 eye=normalize(cameraPosition-p);
  float film=(1.-smoothstep(.081,.36,runup))*smoothstep(-.2,.02,damp);
  float sheen=pow(1.-clamp(eye.y,0.,1.),2.);
  float flicker=smoothstep(.92,.996,dot(eye,reflect(-sun,vec3(0.,1.,0.)))+.052*fleck.b);
  sand*=1.-.094*film;
  return mix(sand,vec3(.79,.897,.916),film*(.52*sheen+.21*flicker));
}

vec3 riverBed(vec3 p,float patches,vec4 fleck,float near){
  vec3 silt=mix(vec3(.326,.296,.211),vec3(.567,.543,.402),patches);
  // Offset adjoining rows and rotate the grid off-axis. Gravel fills
  // the gaps between the physical pebble clusters along the channel.
  vec2 gravel=vec2(.84*p.x+.54*p.z,.84*p.z-.54*p.x)*vec2(5.2,6.5);
  gravel+=1.16*vec2(patches,noise(p.xz*1.52));
  gravel.x+=.5*mod(floor(gravel.y),2.);
  float seed=hash(floor(gravel));
  vec2 jitter=vec2(hash(floor(gravel)+1.7),hash(floor(gravel)-4.8));
  vec2 rim=(fract(gravel)-.5+.29*(jitter-.5))*(.86+.34*jitter.yx);
  float radius=length(rim)+.11*fleck.g-.14*seed;
  vec3 shale=mix(vec3(.204,.232,.218),vec3(.62,.601,.529),seed);
  shale*=.84+.32*(rim.y-rim.x)+.21*fleck.b;
  float cobble=(1.-smoothstep(.19,.34,radius))*smoothstep(.29,.93,patches+.12*fleck.r);
  float scatter=smoothstep(.17,.66,hash(floor(gravel)+21.));
  return mix(silt,shale,near*cobble*scatter)*(.91+.171*fleck.a+.121*patches);
}

vec3 oceanBed(vec3 p,vec3 n,float patches,vec4 fleck,float near){
  float shoal=tropicalShelf(p.xz);
  float wave=dot(p.xz,vec2(3.2,9.38))+5.5*patches+.24*fleck.g;
  float sandBars=.89+.105*patches+.105*fleck.a+.04*near*cos(wave);
  vec3 shell=mix(vec3(.863,.777,.613),vec3(.918,.923,.94),shoal)*sandBars;
  float shelf=smoothstep(.74,.94,noise(.14*p.xz)+.19*patches+.074*fleck.r);
  float face=1.-smoothstep(.51,.89,n.y);
  vec3 limestone=mix(vec3(.196,.276,.248),vec3(.522,.617,.511),patches+.16*fleck.b);
  limestone*=.9+.16*noise(p.xz*2.1)+.17*fleck.g;
  return mix(shell,limestone,max(face,shelf*.75));
}
`
