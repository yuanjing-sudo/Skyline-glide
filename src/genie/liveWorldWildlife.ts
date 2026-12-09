import * as THREE from 'three';

type Biome='city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
type Runtime={update:(time:number,delta:number,travel:number)=>void;dispose:()=>void};

function silhouette(kind:Biome):THREE.BufferGeometry{
  if(kind==='ocean'){
    const s=new THREE.Shape();s.moveTo(-.9,0);s.lineTo(-.35,.25);s.lineTo(.2,.2);s.lineTo(.72,.48);s.lineTo(.55,0);s.lineTo(.72,-.48);s.lineTo(.2,-.2);s.lineTo(-.35,-.25);s.closePath();return new THREE.ShapeGeometry(s);
  }
  if(kind==='space'||kind==='city')return new THREE.OctahedronGeometry(.42,1);
  if(kind==='lava')return new THREE.TetrahedronGeometry(.34,0);
  if(kind==='desert')return new THREE.SphereGeometry(.32,10,7);
  const s=new THREE.Shape();s.moveTo(-.95,0);s.quadraticCurveTo(-.52,.42,-.12,.12);s.quadraticCurveTo(0,.02,.12,.12);s.quadraticCurveTo(.52,.42,.95,0);s.quadraticCurveTo(.42,.2,0,.05);s.quadraticCurveTo(-.42,.2,-.95,0);return new THREE.ShapeGeometry(s);
}

const palette:Record<Biome,number>={city:0x75eaff,coast:0xffe0b1,space:0xa8b9ff,forest:0xb6f3a2,ice:0xd9f8ff,lava:0xff9b55,garden:0xffd1ed,ocean:0x76f3ec,desert:0xffd19b};

export function buildLiveWorldWildlife(scene:THREE.Scene,kind:Biome):Runtime{
  const geometry=silhouette(kind);
  const material=new THREE.MeshBasicMaterial({color:palette[kind],transparent:true,opacity:.82,side:THREE.DoubleSide,depthWrite:false,toneMapped:false});
  const count=kind==='space'?38:kind==='ocean'?46:kind==='city'?24:32;
  const mesh=new THREE.InstancedMesh(geometry,material,count);
  mesh.frustumCulled=false;mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
  const positions=new Float32Array(count*3),phase=new Float32Array(count),speed=new Float32Array(count),scale=new Float32Array(count);
  let seed=kind.split('').reduce((a,c)=>Math.imul(a^c.charCodeAt(0),16777619),2166136261)>>>0;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  for(let i=0;i<count;i++){
    positions[i*3]=(random()-.5)*(kind==='ocean'?150:190);
    positions[i*3+1]=kind==='ocean'?-2+random()*17:kind==='space'?14+random()*65:8+random()*30;
    positions[i*3+2]=-random()*300;
    phase[i]=random()*Math.PI*2;speed[i]=.35+random()*.9;scale[i]=.48+random()*.9;
    mesh.setColorAt(i,new THREE.Color().setHSL((random()*.18)+(kind==='garden'?.78:.48),.42,.62));
  }
  mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
  scene.add(mesh);
  const dummy=new THREE.Object3D();
  const glimmerCount=kind==='space'||kind==='lava'?70:kind==='ocean'?44:kind==='forest'||kind==='garden'?36:18;
  const glimmerPositions=new Float32Array(glimmerCount*3);
  const glimmerPhase=new Float32Array(glimmerCount);
  for(let i=0;i<glimmerCount;i++){glimmerPositions[i*3]=(random()-.5)*170;glimmerPositions[i*3+1]=random()*26+1;glimmerPositions[i*3+2]=-random()*300;glimmerPhase[i]=random()*6.28;}
  const glimmerGeometry=new THREE.BufferGeometry();glimmerGeometry.setAttribute('position',new THREE.BufferAttribute(glimmerPositions,3));
  const glimmerMaterial=new THREE.PointsMaterial({color:palette[kind],size:kind==='lava'?.24:.13,transparent:true,opacity:.7,depthWrite:false,blending:THREE.AdditiveBlending});
  const glimmers=new THREE.Points(glimmerGeometry,glimmerMaterial);glimmers.frustumCulled=false;scene.add(glimmers);
  const update=(time:number,delta:number,travel:number)=>{
    for(let i=0;i<count;i++){
      const j=i*3,p=phase[i],z=positions[j+2]+travel*(.28+speed[i]*.22);
      positions[j+2]=z>20?-280-random()*25:z;
      const flock=Math.sin(time*(kind==='ocean'?1.25:.72)+p);
      const x=positions[j]+Math.sin(time*.32+p)*(.7+speed[i]);
      const y=positions[j+1]+flock*(kind==='ocean'?.7:1.05);
      dummy.position.set(x,y,positions[j+2]);
      dummy.rotation.set(kind==='ocean'?0:Math.sin(time*.4+p)*.08,Math.atan2(Math.cos(time*.32+p),1),kind==='ocean'?Math.sin(time*.8+p)*.12:Math.sin(time*.8+p)*.16);
      const s=scale[i]*(kind==='space'?.8:1);
      dummy.scale.set(s,s,s);dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
    }
    mesh.instanceMatrix.needsUpdate=true;
    const attr=glimmerGeometry.getAttribute('position') as THREE.BufferAttribute;const a=attr.array as Float32Array;
    for(let i=0;i<glimmerCount;i++){const j=i*3;a[j+2]+=travel*.5;a[j]+=Math.sin(time*.55+glimmerPhase[i])*delta*.55;a[j+1]+=Math.sin(time*.9+glimmerPhase[i])*(kind==='ocean'?.018:.035);if(a[j+2]>18)a[j+2]=-300-random()*30;}
    attr.needsUpdate=true;glimmerMaterial.opacity=.48+Math.sin(time*1.8)*.16;
  };
  return {update,dispose:()=>{scene.remove(mesh,glimmers);geometry.dispose();material.dispose();glimmerGeometry.dispose();glimmerMaterial.dispose();}};
}
