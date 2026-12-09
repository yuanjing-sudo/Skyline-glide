import * as THREE from 'three';

type Kind='city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
type Runtime={update:(time:number,dt:number,travel:number)=>void;dispose:()=>void};
type Moving={mesh:THREE.Object3D;z:number;speed:number;phase:number};

const stops:Record<Kind,[number,number,number,number]> = {
  city:[0x101e3b,0x245d83,0x5dc8d9,0xff73b8],
  coast:[0x174f68,0x279b9b,0xf0bd86,0xffe0c2],
  space:[0x11102e,0x3e337c,0x8278d6,0x55e6f0],
  forest:[0x102d2a,0x1d6549,0x71a85e,0xc9e88b],
  ice:[0x173d65,0x4b91b7,0xa9e3f0,0xf2ffff],
  lava:[0x21152a,0x63263a,0xe45a35,0xffc05b],
  garden:[0x245d6a,0x48a88e,0xb7d77e,0xffb5d8],
  ocean:[0x082c51,0x087d9b,0x35c9c1,0xe0fff2],
  desert:[0x57344e,0x9c5d61,0xe49a68,0xffd89a],
};
const seeded=(seed:number)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
const smooth=(a:number,b:number,x:number)=>{const t=Math.max(0,Math.min(1,(x-a)/(b-a)));return t*t*(3-2*t);};
const fract=(v:number)=>v-Math.floor(v);
const hash=(x:number,z:number)=>fract(Math.sin(x*127.1+z*311.7)*43758.5453);
const noise=(x:number,z:number)=>{
  const ix=Math.floor(x),iz=Math.floor(z),fx=x-ix,fz=z-iz;
  const u=fx*fx*(3-2*fx),v=fz*fz*(3-2*fz);
  return THREE.MathUtils.lerp(THREE.MathUtils.lerp(hash(ix,iz),hash(ix+1,iz),u),THREE.MathUtils.lerp(hash(ix,iz+1),hash(ix+1,iz+1),u),v);
};
const fbm=(x:number,z:number)=>{let sum=0,amp=.55,norm=0;for(let i=0;i<5;i++){sum+=noise(x,z)*amp;norm+=amp;x*=2.03;z*=2.03;amp*=.48;}return sum/norm;};

function makeRelief(kind:Kind,side:number,seed:number,colors:number[]){
  const nx=62,nz=126,width=126,depth=360;
  const positions:number[]=[],colours:number[]=[],indices:number[]=[];
  const low=new THREE.Color(colors[0]),mid=new THREE.Color(colors[1]),high=new THREE.Color(colors[2]),peak=new THREE.Color(colors[3]);
  const rand=seeded(seed);
  const ridged=(x:number,z:number)=>Math.pow(1-Math.abs(fbm(x,z)*2-1),2.15);
  for(let iz=0;iz<=nz;iz++)for(let ix=0;ix<=nx;ix++){
    const u=ix/nx,v=iz/nz;
    const x=u*width,z=-v*depth;
    const edge=smooth(0,1.0,u)*(.82+.18*Math.sin(v*18+seed));
    const broad=fbm(x*.038+seed,z*.031);
    const ridge=ridged(x*.065+seed*2,z*.052);
    const fine=(fbm(x*.21+seed*3,z*.18)-.5);
    let h=(broad-.37)*(kind==='ice'?25:kind==='lava'?18:kind==='desert'?11:kind==='coast'?14:kind==='ocean'?7:kind==='city'?10:kind==='space'?4:kind==='garden'?10:15);
    h+=ridge*(kind==='ice'?21:kind==='lava'?14:kind==='coast'?11:kind==='desert'?8:kind==='forest'||kind==='garden'?8:5);
    h+=fine*(kind==='ice'?3.8:kind==='lava'?2.8:2.2);
    if(kind==='coast')h+=Math.pow(Math.max(0,Math.sin(x*.095+fbm(x*.03,z*.03)*4)),8)*5;
    if(kind==='desert')h+=Math.sin(x*.09+z*.018)*2.2;
    if(kind==='ocean')h-=5+Math.abs(Math.sin(x*.08+z*.04))*4;
    if(kind==='city')h+=Math.max(0,Math.sin(x*.17+z*.035))*1.8;
    if(kind==='space')h+=Math.sin(x*.12+z*.08)*2;
    h*=edge;
    positions.push(side*(13+x),-1.1+h,z);
    const elevation=smooth(-1,kind==='ice'?25:18,h);
    const c=elevation<.38?low.clone().lerp(mid,elevation/.38):elevation<.78?mid.clone().lerp(high,(elevation-.38)/.4):high.clone().lerp(peak,(elevation-.78)/.22);
    const fleck=.91+rand()*.14;c.multiplyScalar(fleck);
    colours.push(c.r,c.g,c.b);
    if(ix<nx&&iz<nz){const a=iz*(nx+1)+ix,b=a+1,c=a+nx+1,d=c+1;indices.push(a,c,b,b,c,d);}
  }
  const g=new THREE.BufferGeometry();
  g.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  g.setAttribute('color',new THREE.Float32BufferAttribute(colours,3));
  g.setIndex(indices);g.computeVertexNormals();
  return g;
}

export function buildBiomeRelief(scene:THREE.Scene,kind:Kind,glow:number,accent:number,ground:number):Runtime{
  const colors=stops[kind];
  const material=new THREE.MeshStandardMaterial({vertexColors:true,roughness:kind==='ice'?.34:.91,metalness:kind==='space'?.28:.04,side:THREE.DoubleSide});
  const meshes:THREE.Mesh[]=[];
  for(const side of [-1,1]){
    const geometry=makeRelief(kind,side,kind.length*73+(side+1)*19,colors);
    const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;mesh.frustumCulled=false;
    scene.add(mesh);meshes.push(mesh);
  }
  const rand=seeded(kind.length*991+0xace);
  const ownedMaterials:THREE.Material[]=[];
  const ownedGeometries:THREE.BufferGeometry[]=[];
  const structures:THREE.Group[]=[];
  const accentMat=new THREE.MeshBasicMaterial({color:accent,transparent:true,opacity:.42,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false});
  const glowMat=new THREE.MeshStandardMaterial({color:glow,emissive:glow,emissiveIntensity:1.25,roughness:.28,metalness:.35});
  const tubes:THREE.Mesh[]=[];
  const moving:Moving[]=[];
  const makeRibbon=(points:THREE.Vector3[],radius:number,material:THREE.Material)=>{
    const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');
    const geometry=new THREE.TubeGeometry(curve,Math.max(48,points.length*10),radius,7,false);
    const mesh=new THREE.Mesh(geometry,material);mesh.frustumCulled=false;scene.add(mesh);tubes.push(mesh);return mesh;
  };

  // Long contour lines follow the actual heightfield and reveal its sculpted strata.
  for(let side of [-1,1])for(let line=0;line<11;line++){
    const points:THREE.Vector3[]=[];
    const x0=18+line*10.2;
    for(let p=0;p<26;p++){
      const z=-p*13.2;
      const x=side*(x0+Math.sin(p*.28+line)*2.4+Math.sin(p*.71+line*.3)*.9);
      const h=kind==='ice'?5+Math.abs(Math.sin(x*.065+z*.052))*8:kind==='lava'?2+Math.abs(Math.sin(x*.08+z*.04))*6:kind==='desert'?1+Math.sin(x*.09+z*.018)*2:2+Math.abs(Math.sin(x*.045+z*.026))*5;
      points.push(new THREE.Vector3(x,-.4+h,z));
    }
    makeRibbon(points,.035+(line%3)*.018,accentMat);
  }

  // Organic branch systems: each branch is a spline, not a stack of primitive cylinders.
  if(kind==='forest'||kind==='garden'||kind==='ocean'){
    const branchMat=new THREE.MeshStandardMaterial({color:kind==='ocean'?0x28b9bd:kind==='garden'?0x4f9867:0x79583d,roughness:.84});
    const leafMats=colors.map(c=>new THREE.MeshStandardMaterial({color:c,roughness:.72,emissive:c,emissiveIntensity:.08}));ownedMaterials.push(...leafMats);
    for(let i=0;i<38;i++){
      const side=i%2?1:-1,x=side*(17+rand()*58),z=-rand()*300;
      const baseY=kind==='ocean'?-2+rand()*5:1+rand()*3;
      const height=kind==='ocean'?5+rand()*13:7+rand()*15;
      const branches=kind==='ocean'?5:4;
      for(let b=0;b<branches;b++){
        const angle=(b/branches)*Math.PI*2+rand()*.4;
        const reach=1.5+rand()*5;
        const pts=[new THREE.Vector3(x,baseY,z),
          new THREE.Vector3(x+Math.cos(angle)*reach*.25,baseY+height*.34,z+Math.sin(angle)*reach*.25),
          new THREE.Vector3(x+Math.cos(angle)*reach*.65,baseY+height*.72,z+Math.sin(angle)*reach*.65),
          new THREE.Vector3(x+Math.cos(angle)*reach,baseY+height,z+Math.sin(angle)*reach)];
        makeRibbon(pts,kind==='ocean'?.12:.16,branchMat);
        if(kind!=='ocean'){
          const leafGeo=new THREE.IcosahedronGeometry(.8+rand()*1.7,1);
          const leaf=new THREE.Mesh(leafGeo,leafMats[Math.floor(rand()*leafMats.length)]);
          leaf.position.copy(pts[2]);leaf.scale.set(1.35,.58,.9);leaf.rotation.y=angle;scene.add(leaf);tubes.push(leaf);
        }else{
          for(let p=0;p<4;p++){
            const poly=new THREE.Mesh(new THREE.SphereGeometry(.22+rand()*.2,8,6),leafMats[Math.floor(rand()*leafMats.length)]);
            poly.position.copy(pts[2]).add(new THREE.Vector3((rand()-.5)*1.2,rand()*.8,(rand()-.5)*1.2));scene.add(poly);tubes.push(poly);
          }
        }
      }
    }
  }

  // City districts receive layered facade fins and luminous aerial cable arcs.
  if(kind==='city'){
    const facadeMat=new THREE.MeshStandardMaterial({color:0x193653,metalness:.72,roughness:.3});ownedMaterials.push(facadeMat);
    const windowMat=new THREE.MeshBasicMaterial({color:0xffffff});
    ownedMaterials.push(windowMat);
    const windowGeometry=new THREE.BoxGeometry(1,1,.045);ownedGeometries.push(windowGeometry);
    for(let b=0;b<44;b++){
      const side=b%2?1:-1,x=side*(18+rand()*62),z=-rand()*290,h=9+rand()*32,w=2+rand()*4;
      const tower=new THREE.Group();tower.position.set(x,-.5,z);scene.add(tower);structures.push(tower);
      const bodyGeometry=new THREE.BoxGeometry(w,h,w*.72);ownedGeometries.push(bodyGeometry);
      const body=new THREE.Mesh(bodyGeometry,facadeMat);body.position.y=h/2;tower.add(body);
      // Each tower batches hundreds of facade panes into one instanced draw call.
      const floors=Math.floor(h/1.3);
      const windows=new THREE.InstancedMesh(windowGeometry,windowMat,floors*12);
      const paneDummy=new THREE.Object3D();let paneIndex=0;
      for(let floor=0;floor<floors;floor++){
        const y=.65+floor*1.3;
        for(let face=0;face<4;face++)for(let col=0;col<3;col++){
          const a=face*Math.PI/2;
          paneDummy.position.set(Math.sin(a)*(w*.365)+(col-1)*w*.22,y,Math.cos(a)*(w*.365));
          paneDummy.rotation.set(0,a,0);paneDummy.scale.set(w*.19,.48,1);paneDummy.updateMatrix();
          windows.setMatrixAt(paneIndex,paneDummy.matrix);
          const hues=[0x27eaff,0xff66b5,0xffd477,0x8e9cff];
          windows.setColorAt(paneIndex,new THREE.Color(hues[(floor+col+face+b)%hues.length]));
          paneIndex++;
        }
      }
      windows.count=paneIndex;windows.instanceMatrix.needsUpdate=true;
      if(windows.instanceColor)windows.instanceColor.needsUpdate=true;
      tower.add(windows);
      const crownGeometry=new THREE.CylinderGeometry(.12,w*.35,2.2,7);ownedGeometries.push(crownGeometry);
      const crown=new THREE.Mesh(crownGeometry,glowMat);crown.position.y=h+1;tower.add(crown);
      if(b%4===0){
        const cable=makeRibbon([new THREE.Vector3(x,h*.62,z),new THREE.Vector3(x+side*8,h*.62+4,z-5),new THREE.Vector3(x+side*16,h*.62,z-12)],.045,glowMat);
        cable.userData.pulse=b;
      }
      moving.push({mesh:tower,z,speed:.82,phase:rand()*6.28});
    }
    
  }

  // Crystal spires and volcanic columns use tapered curved segments and glowing seams.
  if(kind==='ice'||kind==='lava'||kind==='desert'||kind==='coast'){
    for(let i=0;i<56;i++){
      const side=i%2?1:-1,x=side*(16+rand()*72),z=-rand()*300;
      const h=kind==='ice'?8+rand()*26:kind==='lava'?7+rand()*20:kind==='coast'?5+rand()*15:4+rand()*13;
      const points:THREE.Vector3[]=[];
      const lean=(rand()-.5)*3;
      points.push(new THREE.Vector3(x,-.5,z),new THREE.Vector3(x+lean*.25,h*.35,z),new THREE.Vector3(x+lean*.7,h*.78,z),new THREE.Vector3(x+lean,h,z));
      makeRibbon(points,kind==='ice'?.24:kind==='lava'?.32:.18,kind==='lava'||kind==='ice'?glowMat:accentMat);
      if(kind==='lava'||kind==='ice'){
        const seam=makeRibbon([new THREE.Vector3(x+.1,0,z+.2),new THREE.Vector3(x+lean*.3,h*.35,z+.2),new THREE.Vector3(x+lean*.7,h*.78,z+.2)],.045,accentMat);
        seam.userData.glowPulse=rand()*6.28;
      }
    }
  }

  // Tiny suspended motes create scale cues around the large sculpted forms.
  const moteGeo=new THREE.IcosahedronGeometry(.075,0);
  const moteMat=new THREE.MeshBasicMaterial({color:glow,transparent:true,opacity:.78});
  const mote=new THREE.InstancedMesh(moteGeo,moteMat,920);
  const dummy=new THREE.Object3D(),zValues=new Float32Array(920),phases=new Float32Array(920);
  for(let i=0;i<920;i++){
    const side=rand()<.5?-1:1,x=side*(14+rand()*92),y=kind==='ocean'?-2+rand()*30:rand()*36,z=-rand()*310;
    zValues[i]=z;phases[i]=rand()*6.28;dummy.position.set(x,y,z);const s=.3+rand()*1.7;dummy.scale.setScalar(s);dummy.updateMatrix();mote.setMatrixAt(i,dummy.matrix);
    mote.setColorAt(i,new THREE.Color(colors[Math.floor(rand()*colors.length)]));
  }
  mote.instanceMatrix.needsUpdate=true;if(mote.instanceColor)mote.instanceColor.needsUpdate=true;scene.add(mote);

  const update=(time:number,dt:number,travel:number)=>{
    for(let i=0;i<zValues.length;i++){
      zValues[i]+=travel*.92;if(zValues[i]>28)zValues[i]-=330+rand()*24;
      mote.getMatrixAt(i,dummy.matrix);dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
      dummy.position.z=zValues[i];dummy.position.y+=Math.sin(time*1.6+phases[i])*dt*.12;dummy.updateMatrix();mote.setMatrixAt(i,dummy.matrix);
    }
    mote.instanceMatrix.needsUpdate=true;
    moving.forEach((o,i)=>{o.z+=travel*o.speed;if(o.z>28)o.z-=330; o.mesh.position.z=o.z;});
    tubes.forEach((o,i)=>{if(o.userData.glowPulse!==undefined){const m=o.material as THREE.MeshBasicMaterial;m.opacity=.3+Math.sin(time*2+o.userData.glowPulse)*.22;}});
  };
  return {update,dispose:()=>{
    meshes.forEach(m=>{scene.remove(m);m.geometry.dispose();});material.dispose();
    structures.forEach(g=>scene.remove(g));ownedGeometries.forEach(g=>g.dispose());
    tubes.forEach(o=>{scene.remove(o);o.geometry.dispose();if(Array.isArray(o.material))o.material.forEach(m=>m.dispose());else o.material.dispose();});
    scene.remove(mote);mote.dispose();moteGeo.dispose();moteMat.dispose();accentMat.dispose();glowMat.dispose();
  }};
}
