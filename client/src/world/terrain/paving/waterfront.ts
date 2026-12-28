// p and fleck are already snapped to the island's terrain pixel grid.
// Keep the existing tidal wash in the wet strip below the shell sand.
export const waterfrontShader = `
vec3 waterfrontFinish(vec3 base, vec2 p, float shore, float grain, float patches, vec4 fleck) {
  if (p.y<=850. || (p.x>438. && p.x<2230. && p.y<1735.)) return base;
  if ((p.y>1540.||p.x>2230.) && shore<205.) {
    float folds=10.*sin(p.x*.019+p.y*.037)+7.*cos(p.x*.053-p.y*.013);
    float walkZ = 1809.+8.*sin(.011*p.x+2.67)+5.*sin(.024*p.x)+24.*(1.-smoothstep(420.,680.,p.x));
    float drift=16.*(patches-.63)+3.*grain+2.8*fleck.a;
    float reach=smoothstep(1735.,1810.,p.y)*smoothstep(290.,395.,p.x);
    float band=smoothstep(-21.,18.,p.y-walkZ-.41*folds+drift)*(1.-smoothstep(1660.,1780.,p.x));
    float dune=reach*max(band,1.-smoothstep(33.,92.,shore+folds-drift));
    float west=smoothstep(1540.,1790.,p.y)*(1.-smoothstep(28.,92.,p.x));
    float grey=west*(1.-smoothstep(48.,116.,shore+folds-drift));
    float bay = smoothstep(2230.,2390.,p.x)*(1.-smoothstep(247.,384.,abs(p.y-1320.)))*
      (1.-smoothstep(66.,101.,shore+folds*.42-drift));
    float white = max(bay,max(grey,dune))*smoothstep(.25,4.8,shore+fleck.a*.33);
    float chip = step(.4,fleck.g)*step(.05,fleck.r);
    float flake = step(.42,fleck.a)*step(.14,fleck.b);
    float ripple = sin(p.x*3.4+p.y*7.65+patches*5.61+fleck.a*.38);
    vec3 sand = mix(vec3(.862,.801,.709),vec3(.999,.974,.908),smoothstep(.12,.98,patches));
    // Balance the warm outdoor sun against cool grey mineral grains.
    sand=mix(sand,mix(vec3(.541,.599,.69),vec3(.878,.919,.997),smoothstep(.13,1.,patches)),west);
    sand*=1.-.19*(1.-smoothstep(3.,14.,shore+drift*.21));
    sand *= .959+.103*grain+.046*fleck.g+.017*ripple+.065*chip-.122*flake;
    base=mix(base,sand,white);
  }
  if(p.x>=-32. && p.x<437. && p.y<1880.) {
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
