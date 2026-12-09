import * as THREE from 'three';

type Biome='city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
type Runtime={update:(time:number,delta:number,travel:number)=>void;dispose:()=>void};

const waterVertex=`
  uniform float uTime;
  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorld;
  void main(){
    vUv=uv;
    vec3 p=position;
    float a=sin(p.x*.055+uTime*.8)*.18;
    float b=sin(p.y*.082-uTime*.63)*.12;
    float c=sin((p.x+p.y)*.031+uTime*.42)*.2;
    p.z+=a+b+c;
    vWave=a+b+c;
    vec4 world=modelMatrix*vec4(p,1.0);
    vWorld=world.xyz;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;
const waterFragment=`
  uniform vec3 uDeep;
  uniform vec3 uShallow;
  uniform vec3 uGlow;
  uniform float uTime;
  varying vec2 vUv;
  varying float vWave;
  varying vec3 vWorld;
  void main(){
    float bands=sin(vUv.x*145.0+sin(vUv.y*31.0+uTime*.7)*2.2+uTime*1.4);
    float ripples=sin(vUv.y*210.0-uTime*1.2+sin(vUv.x*37.0)*1.5);
    float glint=pow(max(0.0,bands*.5+.5),18.0)*.26+pow(max(0.0,ripples*.5+.5),24.0)*.18;
    float depth=clamp(.46+.28*sin(vUv.y*7.0+uTime*.12)+vWave*.5,0.0,1.0);
    vec3 color=mix(uDeep,uShallow,depth);
    color+=uGlow*glint;
    float edge=0.78+0.22*sin(vUv.x*13.0+vUv.y*9.0+uTime*.5);
    gl_FragColor=vec4(color*edge,0.94);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function buildBiomeDynamics(scene:THREE.Scene,kind:Biome,glow:number,accent:number,ground:number,onThunder?:()=>void):Runtime{
  const waterMeshes:THREE.Mesh[]=[];
  const stormLight=new THREE.PointLight(kind==='ice'?0xbdeeff:0x9ccfff,0,210,1.7);stormLight.position.set(24,34,-92);scene.add(stormLight);
  const stormBiome=kind==='coast'||kind==='ocean'||kind==='ice'||kind==='forest'||kind==='garden'||kind==='desert';
  let thunderArmed=true;let lastThunder=-100;
  let waterMaterial:THREE.ShaderMaterial|undefined;
  let waterGeometry:THREE.BufferGeometry|undefined;
  if(kind==='coast'||kind==='ocean'){
    waterGeometry=new THREE.PlaneGeometry(190,390,100,140);
    waterMaterial=new THREE.ShaderMaterial({
      uniforms:{
        uTime:{value:0},
        uDeep:{value:new THREE.Color(kind==='ocean'?0x032c50:0x07516a)},
        uShallow:{value:new THREE.Color(kind==='ocean'?0x087e9b:0x36a9a4)},
        uGlow:{value:new THREE.Color(glow)},
      },
      vertexShader:waterVertex,fragmentShader:waterFragment,
      transparent:true,depthWrite:false,side:THREE.DoubleSide,
    });
    for(const side of [-1,1]){
      const water=new THREE.Mesh(waterGeometry,waterMaterial);
      water.rotation.x=-Math.PI/2;
      water.position.set(side*125,-.72,-160);
      water.renderOrder=2;
      water.frustumCulled=false;
      scene.add(water);waterMeshes.push(water);
    }
  }

  // Coast waterfalls use animated shader ribbons rather than static blue strips.
  const falls:THREE.Mesh[]=[];
  let fallMaterial:THREE.ShaderMaterial|undefined;
  let fallGeometry:THREE.BufferGeometry|undefined;
  if(kind==='coast'){
    fallGeometry=new THREE.PlaneGeometry(5.5,28,1,48);
    fallMaterial=new THREE.ShaderMaterial({
      uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(0xb9f7f5)},uAccent:{value:new THREE.Color(accent)}},
      transparent:true,depthWrite:false,side:THREE.DoubleSide,
      vertexShader:`
        uniform float uTime;varying vec2 vUv;
        void main(){vUv=uv;vec3 p=position;p.x+=sin(uv.y*18.0+uTime*2.2)*.16; p.z+=sin(uv.y*25.0-uTime*1.7)*.08;gl_Position=projectionMatrix*modelViewMatrix*vec4(p,1.0);}
      `,
      fragmentShader:`
        uniform float uTime;uniform vec3 uColor;uniform vec3 uAccent;varying vec2 vUv;
        void main(){float stream=pow(max(0.0,sin(vUv.x*72.0+sin(vUv.y*19.0-uTime*4.0)*2.0)),8.0);float fade=smoothstep(0.0,.12,vUv.y)*(1.0-smoothstep(.72,1.0,vUv.y));vec3 c=mix(uColor,uAccent,stream*.28);gl_FragColor=vec4(c,fade*(.22+stream*.38));}
      `,
    });
    for(let i=0;i<4;i++){
      const side=i%2?1:-1;
      const fall=new THREE.Mesh(fallGeometry,fallMaterial);
      fall.position.set(side*(34+Math.floor(i/2)*24),9+Math.floor(i/2)*2,-88-i*57);
      fall.rotation.y=side*.08;fall.frustumCulled=false;scene.add(fall);falls.push(fall);
    }
  }

  // Weather is a single GPU point field. Particle behaviour changes by biome.
  const count=kind==='space'?1500:kind==='ice'?1100:kind==='ocean'?900:kind==='lava'?850:kind==='forest'||kind==='garden'?700:kind==='desert'?650:kind==='coast'?520:480;
  const positions=new Float32Array(count*3);
  const velocity=new Float32Array(count);
  const phase=new Float32Array(count);
  let seed=kind.split('').reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261)>>>0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<count;i++){
    positions[i*3]=(random()-.5)*210;
    positions[i*3+1]=random()*(kind==='space'?90:48)-5;
    positions[i*3+2]=-random()*330;
    velocity[i]=.35+random()*1.15;
    phase[i]=random()*Math.PI*2;
  }
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const color=kind==='ice'?0xd9f8ff:kind==='lava'?0xff7c38:kind==='desert'?0xffd5a0:kind==='forest'?0xc3f4b4:kind==='garden'?0xffd4f2:kind==='space'?0xd4dcff:kind==='ocean'?0x9bfaff:accent;
  const material=new THREE.PointsMaterial({
    color,size:kind==='ice'?.24:kind==='space'?.3:.16,
    transparent:true,opacity:kind==='space'?.75:.62,
    depthWrite:false,sizeAttenuation:true,
    blending:kind==='lava'||kind==='space'||kind==='ocean'?THREE.AdditiveBlending:THREE.NormalBlending,
  });
  const weather=new THREE.Points(geometry,material);
  weather.frustumCulled=false;scene.add(weather);

  // A low-frequency wind field subtly bends the atmosphere without adding draw calls.
  const windRibbonGeometry=new THREE.BufferGeometry();
  const windPositions=new Float32Array(18*3);
  for(let i=0;i<18;i++){
    windPositions[i*3]=(i%2?1:-1)*(18+(i%6)*12);
    windPositions[i*3+1]=5+(i%5)*3;
    windPositions[i*3+2]=-24-Math.floor(i/2)*34;
  }
  windRibbonGeometry.setAttribute('position',new THREE.BufferAttribute(windPositions,3));
  const windMaterial=new THREE.LineBasicMaterial({color:glow,transparent:true,opacity:.13,depthWrite:false});
  const windLines=new THREE.LineSegments(windRibbonGeometry,windMaterial);
  windLines.frustumCulled=false;scene.add(windLines);

  const update=(time:number,delta:number,travel:number)=>{
    if(waterMaterial)waterMaterial.uniforms.uTime.value=time;
    const weatherCycle=(Math.sin(time*.035)+1)*.5;
    const gust=stormBiome?Math.max(0,Math.sin(time*.11+1.4))*.5:0;
    const flashA=Math.pow(Math.max(0,Math.sin(time*.19+1.7)),76);
    const flashB=Math.pow(Math.max(0,Math.sin(time*.071+4.2)),110);
    const flash=stormBiome?Math.max(flashA,flashB)*2.8:0;
    stormLight.intensity=flash;stormLight.position.x=Math.sin(time*.23)*36;
    if(flash>.7&&thunderArmed&&time-lastThunder>5){thunderArmed=false;lastThunder=time;onThunder?.();}
    if(flash<.03)thunderArmed=true;
    material.opacity=(kind==='space'?.75:.62)*(1+weatherCycle*.08+gust*.16);
    windMaterial.opacity=.09+weatherCycle*.035+gust*.12;
    if(fallMaterial)fallMaterial.uniforms.uTime.value=time;
    const attr=geometry.getAttribute('position') as THREE.BufferAttribute;
    const p=attr.array as Float32Array;
    for(let i=0;i<count;i++){
      const j=i*3;
      const fall=kind==='ice'||kind==='desert'||kind==='lava'||kind==='coast';
      p[j+2]+=travel*(fall?1.45:.62+velocity[i]*.38);
      const sway=Math.sin(time*(kind==='ocean'?1.4:.7)+phase[i]);
      p[j]+=sway*delta*(kind==='space'?1.6:.34);
      if(kind==='ocean')p[j+1]+=Math.sin(time*1.8+phase[i])*delta*.9;
      else if(kind==='forest'||kind==='garden')p[j+1]+=Math.sin(time*.8+phase[i])*delta*.26;
      if(p[j+2]>18){
        p[j+2]=-320-random()*35;
        p[j]=(random()-.5)*210;
        p[j+1]=random()*(kind==='space'?90:48)-5;
      }
    }
    attr.needsUpdate=true;
    windLines.position.x=Math.sin(time*.12)*1.8;
    windLines.position.z=(windLines.position.z+travel*.08)%12;
    waterMeshes.forEach((mesh,i)=>{mesh.position.z=-160+Math.sin(time*.22+i)*1.4;});
  };
  return {update,dispose:()=>{
    waterMeshes.forEach(mesh=>scene.remove(mesh));
    waterGeometry?.dispose();waterMaterial?.dispose();
    falls.forEach(fall=>scene.remove(fall));fallGeometry?.dispose();fallMaterial?.dispose();
    scene.remove(weather);geometry.dispose();material.dispose();scene.remove(stormLight);
    scene.remove(windLines);windRibbonGeometry.dispose();windMaterial.dispose();
  }};
}
