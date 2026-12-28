// p and fleck are already snapped to the island's terrain pixel grid.
// Keep the existing tidal wash in the wet strip below the shell sand.
export const waterfrontShader = `
vec3 waterfrontFinish(vec3 base, vec2 p, float shore, float grain, float patches, vec4 fleck) {
  if (p.y<=850. || p.x<-32. || p.x>=1670. || (p.x>438. && p.y<1775.)) return base;
  if (p.y>1775. && p.x>377.) {
    float reach = smoothstep(377.,411.,p.x)*(1.-smoothstep(1654.,1670.,p.x));
    float walkZ = 1809.+8.*sin(.011*p.x+2.67)+5.*sin(.024*p.x)+24.*(1.-smoothstep(420.,680.,p.x));
    float sandZ = walkZ+11.+2.5*sin(p.x*.051);
    float dune = smoothstep(-2.2,2.2,p.y-sandZ+2.1*(patches-.65)+.58*grain);
    float white = reach*dune*smoothstep(.32,5.8,shore+fleck.a*.33);
    float chip = step(.4,fleck.g)*step(.05,fleck.r);
    float flake = step(.42,fleck.a)*step(.14,fleck.b);
    float ripple = sin(p.x*3.4+p.y*7.65+patches*5.61+fleck.a*.38);
    vec3 sand = mix(vec3(.862,.801,.709),vec3(.999,.974,.908),smoothstep(.12,.98,patches));
    sand *= .959+.103*grain+.046*fleck.g+.017*ripple+.065*chip-.122*flake;
    base=mix(base,sand,white);
  }
  if(p.x<437. && p.y<1880.) {
    // The river is surveyed at its own chainage. Follow the same small
    // bends for the dark industrial towpath and the pale stone bank.
    float tide=3.*sin(.024*p.y)+2.*cos(.063*p.y);
    float radius=mix(48.+3.*tide,157.+9.*sin(.013*p.y)+tide,smoothstep(666.,910.,p.y));
    float axis=204.+15.*sin(.009*p.y)+6.*sin(.024*p.y);
    float bank=abs(p.x-axis)-radius;
    float dry=smoothstep(.04,1.87,bank+.16*fleck.r);
    float fade=smoothstep(850.,875.,p.y)*(1.-smoothstep(1804.,1880.,p.y))*dry;
    if (p.x<axis) {
      float works=smoothstep(-32.,-7.,p.x+patches*3.)*fade;
      float clay=clamp(.25+.7*patches+.22*fleck.a,0.,1.);
      vec3 silt=mix(vec3(.232,.226,.188),vec3(.476,.433,.32),clay);
      vec3 shale=mix(vec3(.27,.286,.27),vec3(.604,.535,.447),smoothstep(.14,1.18,patches));
      float oil=1.-smoothstep(.30,.48,patches+.22*grain);
      float spill=noise(floor(p*13.)/13.*vec2(.21,.93))-.29;
      vec3 top=mix(silt,shale,smoothstep(8.,22.,bank+patches*4.));
      top*=.91+.27*grain+.12*fleck.b+.13*spill;
      top=mix(top,vec3(.168,.211,.192),oil*.55+.31*(1.-smoothstep(3.,9.,bank+spill*3.)));
      base=mix(base,top,works);
    } else {
      float slope=fade*(1.-smoothstep(10.,19.,bank+patches*2.));
      vec2 rock=vec2(bank*.81,p.y*.52);
      rock.y+=.5*mod(floor(rock.x),2.);
      vec2 joint=abs(fract(rock)-.5);
      float seam=smoothstep(.412,.495,max(joint.x,joint.y));
      vec3 stone=mix(vec3(.48,.496,.412),vec3(.797,.759,.638),hash(floor(rock)));
      stone*=.92+.11*patches+.158*grain-.25*seam;
      base=mix(base,stone,slope);
    }
  }
  return base;
}
`
