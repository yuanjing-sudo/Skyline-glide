import * as THREE from 'three';

export type DressingBiome = 'city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';

type LayerSpec = {
  geometry:THREE.BufferGeometry;
  material:THREE.Material;
  count:number;
  x:(i:number)=>number;
  y:(i:number)=>number;
  z:(i:number)=>number;
  sx:(i:number)=>number;
  sy:(i:number)=>number;
  sz:(i:number)=>number;
  rx?:(i:number)=>number;
  ry?:(i:number)=>number;
  rz?:(i:number)=>number;
  drift?:number;
  wind?:number;
};

type RuntimeLayer = {
  mesh:THREE.InstancedMesh;
  zValues:Float32Array;
  drift:number;
  update:(travel:number,time:number)=>void;
  dispose:()=>void;
};

const makeRandom=(seed:number)=>{
  let s=seed>>>0;
  return ()=>{s=(s*1664525+1013904223)>>>0;return s/4294967296;};
};

const standard=(color:number,emissive=0,roughness=.76,metalness=.12)=>{
  return new THREE.MeshStandardMaterial({
    color,emissive,emissiveIntensity:emissive?.48:0,roughness,metalness
  });
};

const createLayer=(scene:THREE.Scene,spec:LayerSpec,random:()=>number):RuntimeLayer=>{
  const mesh=new THREE.InstancedMesh(spec.geometry,spec.material,spec.count);
  mesh.castShadow=true;
  mesh.receiveShadow=true;
  mesh.frustumCulled=false;
  const dummy=new THREE.Object3D();
  const zValues=new Float32Array(spec.count);
  const baseYaw=new Float32Array(spec.count);
  for(let i=0;i<spec.count;i++){
    const x=spec.x(i),y=spec.y(i),z=spec.z(i);
    zValues[i]=z;
    dummy.position.set(x,y,z);
    dummy.rotation.set(spec.rx?.(i)??(random()-.5)*.12,spec.ry?.(i)??random()*Math.PI*2,spec.rz?.(i)??(random()-.5)*.1);baseYaw[i]=dummy.rotation.y;
    dummy.scale.set(spec.sx(i),spec.sy(i),spec.sz(i));
    dummy.updateMatrix();
    mesh.setMatrixAt(i,dummy.matrix);
    const shade=.82+random()*.32;
    mesh.setColorAt(i,new THREE.Color(shade,shade,shade));
  }
  mesh.instanceMatrix.needsUpdate=true;
  if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  scene.add(mesh);
  return {
    mesh,zValues,drift:spec.drift??.78,
    update:(travel:number,time:number)=>{
      for(let i=0;i<spec.count;i++){
        zValues[i]+=travel*(spec.drift??.78);
        if(zValues[i]>24)zValues[i]-=300+random()*34;
        mesh.getMatrixAt(i,dummy.matrix);
        dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
        dummy.position.z=zValues[i];
        if(spec.wind){dummy.rotation.set(0,baseYaw[i]+Math.sin(time*1.25+dummy.position.x*.035+dummy.position.z*.025)*spec.wind,0);}
        dummy.updateMatrix();
        mesh.setMatrixAt(i,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    },
    dispose:()=>{scene.remove(mesh);},
  };
};

const sideX=(random:()=>number,min:number,max:number)=>
  (random()>.5?1:-1)*(min+random()*(max-min));

export function buildBiomeDressing(
  scene:THREE.Scene,kind:DressingBiome,glow:number,accent:number,ground:number
){
  const seed=kind.split('').reduce((a,c)=>a+c.charCodeAt(0),733);
  const random=makeRandom(seed);
  const glowMat=standard(glow,glow,.34,.48);
  const accentMat=standard(accent,accent,.38,.42);
  const darkMat=standard(0x111a27,0x07101b,.88,.18);
  const earthMat=standard(ground,0,.94,.04);
  const paleMat=standard(0xc5e4ee,0x294c66,.42,.2);
  const layers:RuntimeLayer[]=[];
  const specs:LayerSpec[]=[];
  const count=(n:number)=>Math.max(1,Math.floor(n));
  const add=(geometry:THREE.BufferGeometry,mat:THREE.Material,n:number,
    x:(i:number)=>number,y:(i:number)=>number,z:(i:number)=>number,
    sx:(i:number)=>number,sy:(i:number)=>number,sz:(i:number)=>number,
    drift=.78,rz?:(i:number)=>number)=>{
    specs.push({geometry,material:mat,count:count(n),x,y,z,sx,sy,sz,drift,rz,wind:(kind==='forest'||kind==='garden') ? 0.035 : kind==='ocean' ? 0.012 : 0});
  };

  // Every biome uses a distant silhouette layer, a mid-field landmark layer,
  // and a closer detail layer. Instancing keeps the extra density inexpensive.
  if(kind==='city'){
    const tower=new THREE.BoxGeometry(1,1,1);
    const crown=new THREE.CylinderGeometry(.05,.42,1,5,1);
    const antenna=new THREE.CylinderGeometry(.025,.055,1,6);
    add(tower,darkMat,150,i=>sideX(random,20,112),i=>3+random()*20,i=>-random()*280,
      i=>3+random()*8,i=>8+random()*34,i=>3+random()*8,.82);
    add(crown,glowMat,90,i=>sideX(random,24,96),i=>13+random()*29,i=>-random()*280,
      i=>2+random()*5,i=>2+random()*6,i=>2+random()*5,.8);
    add(antenna,accentMat,110,i=>sideX(random,22,105),i=>18+random()*42,i=>-random()*280,
      i=>1,i=>2+random()*9,i=>1,.84);
    const windowGeo=new THREE.BoxGeometry(.12,.38,.035);
    add(windowGeo,glowMat,600,i=>sideX(random,17,75),i=>2+random()*26,i=>-random()*270,
      i=>.8+random()*1.8,i=>.7+random()*1.8,i=>1,.82);
  } else if(kind==='coast'){
    const stack=new THREE.CylinderGeometry(1,1.5,1,7,4);
    const seaArch=new THREE.TorusGeometry(1,.12,7,28);
    const cliff=new THREE.IcosahedronGeometry(1,2);
    add(cliff,earthMat,110,i=>sideX(random,19,104),i=>-1+random()*2,i=>-random()*280,
      i=>5+random()*13,i=>4+random()*10,i=>6+random()*15,.78);
    add(stack,paleMat,90,i=>sideX(random,22,100),i=>5+random()*9,i=>-random()*280,
      i=>2+random()*5,i=>8+random()*17,i=>2+random()*5,.8);
    add(seaArch,glowMat,40,i=>sideX(random,20,76),i=>7+random()*15,i=>-random()*280,
      i=>3+random()*8,i=>3+random()*8,i=>.5,.72);
  } else if(kind==='space'){
    const asteroid=new THREE.IcosahedronGeometry(1,2);
    const satellite=new THREE.BoxGeometry(1,1,1);
    const ring=new THREE.TorusGeometry(1,.045,5,28);
    add(asteroid,darkMat,180,i=>sideX(random,22,135),i=>-4+random()*60,i=>-random()*290,
      i=>1+random()*7,i=>1+random()*7,i=>1+random()*7,.42);
    add(satellite,glowMat,72,i=>sideX(random,22,90),i=>random()*42,i=>-random()*280,
      i=>1+random()*4,i=>.25+random(),i=>2+random()*6,.5);
    add(ring,accentMat,65,i=>sideX(random,25,105),i=>random()*48,i=>-random()*280,
      i=>2+random()*7,i=>2+random()*7,i=>2+random()*7,.36);
  } else if(kind==='forest'||kind==='garden'){
    const trunk=new THREE.CylinderGeometry(.25,.62,1,7,3);
    const canopy=new THREE.IcosahedronGeometry(1,2);
    const branch=new THREE.CylinderGeometry(.07,.2,1,6);
    const flowers=new THREE.TorusGeometry(.7,.12,6,16);
    add(trunk,darkMat,190,i=>sideX(random,13,82),i=>4+random()*2,i=>-random()*280,
      i=>1+random()*2,i=>5+random()*15,i=>1+random()*2,.82);
    add(canopy,kind==='garden'?accentMat:earthMat,240,i=>sideX(random,13,85),i=>8+random()*17,i=>-random()*280,
      i=>3+random()*7,i=>3+random()*8,i=>3+random()*7,.82);
    add(branch,glowMat,180,i=>sideX(random,14,78),i=>7+random()*13,i=>-random()*280,
      i=>1+random()*2,i=>4+random()*9,i=>1+random()*2,.84);
    if(kind==='garden')add(flowers,glowMat,160,i=>sideX(random,12,74),i=>8+random()*24,i=>-random()*280,
      i=>.6+random()*2,i=>.6+random()*2,i=>.6+random()*2,.74);
  } else if(kind==='ice'){
    const crystal=new THREE.ConeGeometry(1,1,6,4);
    const shard=new THREE.OctahedronGeometry(1,1);
    const ridge=new THREE.ConeGeometry(1,1,7,3);
    add(ridge,paleMat,100,i=>sideX(random,18,115),i=>3+random()*7,i=>-random()*290,
      i=>7+random()*14,i=>16+random()*35,i=>7+random()*16,.8);
    add(crystal,glowMat,230,i=>sideX(random,15,94),i=>4+random()*12,i=>-random()*280,
      i=>1+random()*4,i=>8+random()*25,i=>1+random()*4,.82);
    add(shard,accentMat,180,i=>sideX(random,16,86),i=>7+random()*22,i=>-random()*280,
      i=>1+random()*3,i=>2+random()*8,i=>1+random()*3,.78);
  } else if(kind==='lava'){
    const basalt=new THREE.IcosahedronGeometry(1,2);
    const spire=new THREE.ConeGeometry(1,1,7,3);
    const fissure=new THREE.BoxGeometry(1,1,1);
    add(basalt,darkMat,170,i=>sideX(random,15,108),i=>-1+random()*2,i=>-random()*280,
      i=>4+random()*12,i=>3+random()*8,i=>5+random()*13,.8);
    add(spire,darkMat,110,i=>sideX(random,16,105),i=>5+random()*9,i=>-random()*280,
      i=>3+random()*9,i=>14+random()*32,i=>3+random()*9,.78);
    add(fissure,glowMat,220,i=>sideX(random,15,78),i=>1+random()*8,i=>-random()*280,
      i=>.12+random()*.24,i=>2+random()*9,i=>.1+random()*.3,.8);
  } else if(kind==='ocean'){
    const coral=new THREE.ConeGeometry(1,1,7,4);
    const reef=new THREE.IcosahedronGeometry(1,2);
    const ray=new THREE.TorusGeometry(1,.06,6,24);
    add(reef,earthMat,130,i=>sideX(random,17,104),i=>-5+random()*5,i=>-random()*280,
      i=>4+random()*12,i=>2+random()*7,i=>5+random()*13,.76);
    add(coral,accentMat,210,i=>sideX(random,15,84),i=>-1+random()*8,i=>-random()*280,
      i=>2+random()*6,i=>7+random()*17,i=>2+random()*6,.72);
    add(ray,glowMat,90,i=>sideX(random,20,95),i=>4+random()*23,i=>-random()*280,
      i=>2+random()*8,i=>2+random()*8,i=>2+random()*8,.5);
  } else if(kind==='desert'){
    const dune=new THREE.SphereGeometry(1,18,12);
    const mesa=new THREE.CylinderGeometry(1,1.3,1,6,3);
    const obelisk=new THREE.ConeGeometry(1,1,4,2);
    const scrub=new THREE.ConeGeometry(1,1,5,1);
    add(dune,earthMat,150,i=>sideX(random,15,112),i=>-2+random()*1.5,i=>-random()*290,
      i=>7+random()*18,i=>2+random()*4,i=>9+random()*19,.8);
    add(mesa,accentMat,80,i=>sideX(random,19,110),i=>5+random()*5,i=>-random()*280,
      i=>5+random()*13,i=>12+random()*25,i=>5+random()*13,.8);
    add(obelisk,darkMat,110,i=>sideX(random,14,88),i=>7+random()*13,i=>-random()*280,
      i=>2+random()*5,i=>12+random()*27,i=>2+random()*5,.82);
    add(scrub,glowMat,170,i=>sideX(random,13,65),i=>1+random()*2,i=>-random()*280,
      i=>.5+random(),i=>1+random()*2,i=>.5+random(),.8);
  }

  for(const spec of specs)layers.push(createLayer(scene,spec,random));

  // Fine atmospheric motes: dust, spores, snow, ash, bubbles or distant stars.
  const particleCount=kind==='space'?1800:kind==='ice'?1200:kind==='ocean'?1000:kind==='forest'||kind==='garden'?720:kind==='lava'?900:560;
  const positions=new Float32Array(particleCount*3);
  const velocities=new Float32Array(particleCount);
  for(let i=0;i<particleCount;i++){
    positions[i*3]=(random()-.5)*190;
    positions[i*3+1]=random()*(kind==='space'?90:34)-4;
    positions[i*3+2]=-random()*290;
    velocities[i]=.08+random()*.42;
  }
  const particleGeometry=new THREE.BufferGeometry();
  particleGeometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
  const particleColor=kind==='ice'?0xd9f8ff:kind==='lava'?0xff8c4b:kind==='forest'?0xb6ffc2:kind==='garden'?0xffc5ec:kind==='desert'?0xffd39a:glow;
  const particleMaterial=new THREE.PointsMaterial({
    color:particleColor,size:kind==='space'?.34:.19,
    transparent:true,opacity:kind==='space'?.8:.62,
    depthWrite:false,sizeAttenuation:true,
    blending:kind==='lava'||kind==='space'?THREE.AdditiveBlending:THREE.NormalBlending,
  });
  const particles=new THREE.Points(particleGeometry,particleMaterial);
  particles.frustumCulled=false;
  scene.add(particles);

  // A broad, low-opacity colour wash creates the feeling of light scattering through air.
  const veilGeometry=new THREE.PlaneGeometry(420,86,1,1);
  const veilMaterial=new THREE.ShaderMaterial({
    uniforms:{uTint:{value:new THREE.Color(glow)},uAccent:{value:new THREE.Color(accent)},uTime:{value:0}},
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      varying vec2 vUv;
      varying vec3 vWorld;
      void main(){vUv=uv;vec4 world=modelMatrix*vec4(position,1.0);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}
    `,
    fragmentShader:`
      uniform vec3 uTint;uniform vec3 uAccent;uniform float uTime;
      varying vec2 vUv;varying vec3 vWorld;
      void main(){
        float vertical=smoothstep(0.0,.62,vUv.y)*(1.0-smoothstep(.75,1.0,vUv.y));
        float wave=.5+.5*sin(vUv.x*17.0+uTime*.09+vWorld.z*.009);
        vec3 color=mix(uTint,uAccent,wave*.42);
        float alpha=vertical*(.025+.045*wave);
        gl_FragColor=vec4(color,alpha);
      }
    `,
  });
  const veils:THREE.Mesh[]=[];
  for(let i=0;i<5;i++){
    const veil=new THREE.Mesh(veilGeometry,veilMaterial);
    veil.position.set((i%2?1:-1)*(28+i*10),9+i*4,-42-i*54);
    veil.rotation.x=-.06;veil.rotation.y=i%2?.13:-.13;
    scene.add(veil);veils.push(veil);
  }

  const update=(time:number,delta:number,travel:number)=>{
    for(const layer of layers)layer.update(travel,time);
    const attr=particleGeometry.getAttribute('position') as THREE.BufferAttribute;
    const array=attr.array as Float32Array;
    for(let i=0;i<particleCount;i++){
      const p=i*3;
      array[p+2]+=travel*(.42+velocities[i]);
      array[p+1]+=Math.sin(time*.7+i*.17)*delta*(kind==='ocean'?.3:.08);
      if(array[p+2]>15){array[p+2]=-260-random()*38;array[p]=(random()-.5)*190;}
      if(array[p+1]>(kind==='space'?94:38))array[p+1]=-5;
    }
    attr.needsUpdate=true;
    veilMaterial.uniforms.uTime.value=time;
    particles.rotation.y=Math.sin(time*.08)*.012;
  };
  const dispose=()=>{
    layers.forEach(layer=>layer.dispose());
    scene.remove(particles);particleGeometry.dispose();particleMaterial.dispose();
    veils.forEach(veil=>scene.remove(veil));
    veilGeometry.dispose();veilMaterial.dispose();
    [glowMat,accentMat,darkMat,earthMat,paleMat].forEach(mat=>mat.dispose());
    const geometries=new Set(specs.map(spec=>spec.geometry));
    geometries.forEach(geometry=>geometry.dispose());
  };
  return {update,dispose};
}
