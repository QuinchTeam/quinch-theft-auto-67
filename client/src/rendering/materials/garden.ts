import { foliage } from "../frame.js"

// Shared by the district and Metro materials. Each blade stores signed side
// and distance from the stem in the finish's fraction. Only the free end
// moves. Call after capturing the resting position for pixel projection.
export const bendGardenLeaf = `
  void bendGardenLeaf(inout vec3 p,float finish,float packedFinish,out vec2 uv){
    float packedSide=(packedFinish-finish)*8.;
    float side=floor(packedSide+.5);
    uv=vec2(side,(packedSide-side)*4.);
    float sway=uv.y*uv.y*(finish==${foliage}.?.036:.012);
    p.x+=sway*sin(.81*p.x+1.67*p.z-time*2.35);
    p.z+=sway*.48*cos(2.1*p.y+1.24*p.z-time*3.3);
  }
`

export const paintGardenLeaf = `
  void paintGardenLeaf(float kind,vec2 uv,vec3 p,vec2 delta,vec4 flecks,
                       inout vec3 n,inout vec3 col,out float glow){
    n=normalize(vNormal+clamp(dFdx(vNormal)*delta.x+dFdy(vNormal)*delta.y,vec3(-.18),vec3(.18)));
    float leaf=step(kind,${foliage}.);
    vec2 blade=uv+dFdx(uv)*delta.x+dFdy(uv)*delta.y;
    float tip=clamp(blade.y,0.,1.);
    float ridge=1.-smoothstep(.044,.23,abs(blade.x));
    float margin=smoothstep(.58,1.,abs(blade.x));
    float vein=1.-smoothstep(.02,.15,abs(fract(4.*(tip-.19*abs(blade.x)))-.5));
    float nearLeaf=(1.-smoothstep(6.,21.,distance(cameraPosition,p)))*smoothstep(.01,.19,tip);
    float fleck=dot(flecks,vec4(.16,.11,.09,.055));
    col*=1.+fleck+leaf*dot(flecks.gb,vec2(.14,.18));
    col*=mix(vec3(.74,.79,.78),vec3(1.15,1.11,.94),tip);
    col+=vec3(.15,.14,.045)*nearLeaf*(ridge+.54*margin+leaf*vein*.47);
    col+=vec3(.13,.12,.03)*leaf*step(.27,flecks.g)*max(0.,n.y);
    glow=.23-.14*leaf;
  }
`
