import * as THREE from 'three';

type Biome = 'city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
type Runtime = { update:(time:number,delta:number,travel:number)=>void; dispose:()=>void };

const skyVertex = `
  varying vec3 vDirection;
  void main(){
    vec4 world=modelMatrix*vec4(position,1.0);
    vDirection=normalize(world.xyz-cameraPosition);
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;

const skyFragment = `
  uniform vec3 uZenith;
  uniform vec3 uHorizon;
  uniform vec3 uAccent;
  uniform float uTime;
  uniform float uStars;
  varying vec3 vDirection;
  float hash(vec3 p){return fract(sin(dot(p,vec3(127.1,311.7,74.7)))*43758.5453);}
  void main(){
    vec3 d=normalize(vDirection);
    float h=clamp(d.y*.5+.5,0.0,1.0);
    vec3 color=mix(uHorizon,uZenith,pow(h,.72));
    float horizonGlow=exp(-pow((d.y+.035)*8.0,2.0));
    color+=uAccent*horizonGlow*.18;
    float starField=step(.9978,hash(floor(d*850.0)));
    float twinkle=.55+.45*sin(uTime*2.0+hash(floor(d*850.0))*35.0);
    float stars=starField*twinkle*uStars*smoothstep(-.05,.35,d.y);
    color+=vec3(.65,.78,1.0)*stars;
    float aurora=pow(max(0.0,sin(d.x*11.0+uTime*.12+d.z*5.0)),9.0)*smoothstep(.0,.35,d.y);
    color=mix(color,uAccent,aurora*.12*uStars);
    gl_FragColor=vec4(color,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

const cloudVertex = `
  varying vec2 vUv;
  void main(){vUv=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}
`;
const cloudFragment = `
  uniform float uTime;uniform vec3 uColor;uniform float uOpacity;
  varying vec2 vUv;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+vec2(1.,1.)),f.x),f.y);
  }
  void main(){
    vec2 p=vUv*vec2(7.0,2.3)+vec2(uTime*.012,uTime*.002);
    float n=noise(p)*.55+noise(p*2.2)*.3+noise(p*4.5)*.15;
    float body=smoothstep(.38,.78,n);
    float edge=smoothstep(0.0,.18,vUv.y)*(1.0-smoothstep(.72,1.0,vUv.y));
    float alpha=body*edge*uOpacity;
    gl_FragColor=vec4(uColor,alpha);
  }
`;

export function buildCinematicAtmosphere(
  scene:THREE.Scene,kind:Biome,sky:number,fog:number,glow:number,accent:number
):Runtime {
  const zenith=new THREE.Color(sky).multiplyScalar((kind==='coast'||kind==='garden') ? 0.72 : 0.58);
  const horizon=new THREE.Color(fog).lerp(new THREE.Color(sky),.48);
  const accentColor=new THREE.Color(accent);
  const skyMaterial=new THREE.ShaderMaterial({
    uniforms:{uZenith:{value:zenith},uHorizon:{value:horizon},uAccent:{value:accentColor},
      uTime:{value:0},uStars:{value:(kind==='space'||kind==='ice') ? 0.95 : kind==='city' ? 0.16 : 0.035}},
    vertexShader:skyVertex,fragmentShader:skyFragment,side:THREE.BackSide,depthWrite:false,fog:false
  });
  const skyDome=new THREE.Mesh(new THREE.SphereGeometry(620,40,28),skyMaterial);
  skyDome.renderOrder=-20;scene.add(skyDome);

  const cloudColor=kind==='lava'?0x633c43:kind==='ice'?0x9dc9e5:kind==='space'?0x22264d:
    kind==='coast'||kind==='garden'?0xffd7bd:kind==='desert'?0xe8a17c:0x7894a9;
  const cloudMaterial=new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0},uColor:{value:new THREE.Color(cloudColor)},uOpacity:{value:kind==='space' ? 0.12 : 0.34}},
    vertexShader:cloudVertex,fragmentShader:cloudFragment,transparent:true,depthWrite:false,
    side:THREE.DoubleSide,fog:false
  });
  const clouds:THREE.Mesh[]=[];
  const cloudGeometry=new THREE.PlaneGeometry(260,68,1,1);
  for(let i=0;i<7;i++){
    const cloud=new THREE.Mesh(cloudGeometry,cloudMaterial);
    cloud.position.set((i%2?1:-1)*(35+(i%3)*24),13+(i%4)*5,-92-i*49);
    cloud.rotation.x=-.12;cloud.rotation.y=(i%2?-.1:.1);
    cloud.renderOrder=-5;scene.add(cloud);clouds.push(cloud);
  }

  // A distant sun and layered optical halo establish a strong focal point on the horizon.
  const sunGroup=new THREE.Group();
  sunGroup.position.set(kind==='space'?-85:-105,kind==='ice'?78:kind==='lava'?48:66,-275);
  const sunColor=kind==='ice'?0xbdeaff:kind==='space'?0x8bbcff:kind==='lava'?0xff6338:kind==='city'?0xff78bc:0xffc58d;
  const sunMaterial=new THREE.MeshBasicMaterial({color:sunColor,toneMapped:false});
  const sunDisc=new THREE.Mesh(new THREE.SphereGeometry(kind==='space'?17:kind==='city'?10:14,40,28),sunMaterial);
  sunGroup.add(sunDisc);
  const haloMaterial=new THREE.MeshBasicMaterial({color:sunColor,transparent:true,opacity:.15,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  for(let i=0;i<3;i++){
    const halo=new THREE.Mesh(new THREE.SphereGeometry(19+i*8,32,24),haloMaterial);
    halo.scale.set(1,1,.035);halo.position.z=-.8-i*.35;sunGroup.add(halo);
  }
  scene.add(sunGroup);

  // Soft, tapered light shafts fake atmospheric scattering without costly volumetric ray marching.
  const shaftMaterial=new THREE.MeshBasicMaterial({
    color:kind==='lava'?0xff7540:kind==='ice'?0x9cecff:glow,
    transparent:true,opacity:kind==='space' ? 0.045 : 0.075,
    blending:THREE.AdditiveBlending,depthWrite:false,side:THREE.DoubleSide,toneMapped:false
  });
  const shafts:THREE.Mesh[]=[];
  const shaftGeometry=new THREE.CylinderGeometry(.15,8,74,12,1,true);
  for(let i=0;i<9;i++){
    const shaft=new THREE.Mesh(shaftGeometry,shaftMaterial);
    shaft.position.set(-83+i*20,28+(i%3)*4,-214-(i%4)*18);
    shaft.rotation.z=(i-4)*.075;shaft.rotation.x=.12;
    scene.add(shaft);shafts.push(shaft);
  }

  // A high-altitude silhouette ridge gives the horizon a sense of continental scale.
  const ridgeMaterial=new THREE.MeshStandardMaterial({
    color:kind==='ice'?0x9fc6d9:kind==='lava'?0x241b27:kind==='desert'?0x80504b:kind==='forest'?0x183c36:0x26384b,
    roughness:1,metalness:0
  });
  const ridgeGeometry=new THREE.BufferGeometry();
  const vertices:number[]=[];const indices:number[]=[];
  const segments=120;
  for(let i=0;i<=segments;i++){
    const x=(i/segments-.5)*520;
    const wave=Math.sin(i*.31)*7+Math.sin(i*.087)*15+Math.cos(i*.49)*3;
    const height=12+Math.max(0,wave)+(kind==='ice'?8:kind==='lava'?5:0);
    vertices.push(x,-1,-350,x,height,-350);
    if(i<segments){const a=i*2;indices.push(a,a+1,a+2,a+1,a+3,a+2);}
  }
  ridgeGeometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
  ridgeGeometry.setIndex(indices);ridgeGeometry.computeVertexNormals();
  const ridge=new THREE.Mesh(ridgeGeometry,ridgeMaterial);
  ridge.frustumCulled=false;scene.add(ridge);

  return {
    update:(time:number,delta:number,travel:number)=>{
      skyMaterial.uniforms.uTime.value=time;
      cloudMaterial.uniforms.uTime.value=time;
      clouds.forEach((cloud,i)=>{
        cloud.position.x+=Math.sin(time*.035+i)*delta*.7;
        cloud.position.z+=travel*.14;
        if(cloud.position.z>35)cloud.position.z=-390-i*12;
      });
      sunGroup.rotation.z=Math.sin(time*.025)*.018;
      shafts.forEach((shaft,i)=>{(shaft.material as THREE.MeshBasicMaterial).opacity=(kind==='space' ? 0.035 : 0.055)+Math.sin(time*.42+i*1.7)*.018;});
    },
    dispose:()=>{
      scene.remove(skyDome,sunGroup,ridge);
      clouds.forEach(c=>scene.remove(c));shafts.forEach(s=>scene.remove(s));
      skyDome.geometry.dispose();skyMaterial.dispose();cloudGeometry.dispose();cloudMaterial.dispose();
      sunDisc.geometry.dispose();sunMaterial.dispose();sunGroup.children.slice(1).forEach(o=>(o as THREE.Mesh).geometry.dispose());
      haloMaterial.dispose();shaftGeometry.dispose();shaftMaterial.dispose();ridgeGeometry.dispose();ridgeMaterial.dispose();
    }
  };
}
