import * as THREE from 'three';

export type TextureBiome='city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
type Runtime={update:(time:number,travel:number)=>void;dispose:()=>void};

const palettes:Record<TextureBiome,[number,number,number,number][]> = {
  city:[[22,37,58,255],[43,65,89,255],[77,105,127,255],[13,23,38,255]],
  coast:[[26,91,105,255],[65,139,143,255],[194,159,123,255],[30,64,75,255]],
  space:[[22,26,48,255],[52,57,88,255],[91,79,128,255],[9,13,29,255]],
  forest:[[28,72,51,255],[58,112,69,255],[102,130,72,255],[15,48,37,255]],
  ice:[[91,151,174,255],[157,208,221,255],[220,241,245,255],[48,91,125,255]],
  lava:[[57,35,34,255],[91,48,39,255],[142,66,38,255],[24,21,27,255]],
  garden:[[48,112,91,255],[103,155,112,255],[172,156,121,255],[42,77,81,255]],
  ocean:[[7,59,81,255],[13,102,119,255],[39,142,147,255],[5,34,61,255]],
  desert:[[139,83,58,255],[190,119,72,255],[224,166,103,255],[89,53,53,255]],
};

const hash=(x:number,y:number,seed:number)=>{
  let n=Math.imul(x,374761393)+Math.imul(y,668265263)+Math.imul(seed,1442695041);
  n=Math.imul(n^(n>>>13),1274126177);
  return ((n^(n>>>16))>>>0)/4294967295;
};

function makeTexture(kind:TextureBiome,seed:number){
  const size=192;
  const data=new Uint8Array(size*size*4);
  const colors=palettes[kind];
  const mode=seed%6;
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4;
    const broad=hash(x>>3,y>>3,seed);
    const fine=hash(x,y,seed+17);
    const grain=hash(x*3+y,x-y*2,seed+61);
    const vein=Math.sin((x*(.08+(seed%7)*.012)+Math.sin(y*.045+seed)*5)+(mode*1.3));
    const crack=Math.sin((x+y*.7)*(.09+(seed%5)*.017)+Math.sin(y*.12)*2);
    let index=Math.floor(Math.min(3,Math.max(0,(broad*.7+fine*.3)*4)));
    let blend=.12+fine*.23;
    if(mode===1)blend+=Math.max(0,vein)*.18;
    if(mode===2)blend+=Math.max(0,crack)*.2;
    if(mode===3)blend+=Math.max(0,1-Math.abs(vein))*.16;
    if(mode===4)blend+=Math.max(0,grain-.55)*.32;
    if(mode===5)blend+=Math.max(0,Math.sin(x*.19+Math.sin(y*.06)*3))*.12;
    const a=colors[index],b=colors[(index+1+(seed%2))%4];
    const noise=(fine-.5)*26+(grain-.5)*17;
    data[i]=Math.max(0,Math.min(255,a[0]*(1-blend)+b[0]*blend+noise));
    data[i+1]=Math.max(0,Math.min(255,a[1]*(1-blend)+b[1]*blend+noise));
    data[i+2]=Math.max(0,Math.min(255,a[2]*(1-blend)+b[2]*blend+noise));
    data[i+3]=255;
  }
  const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
  texture.wrapS=texture.wrapT=THREE.RepeatWrapping;
  texture.repeat.set(1.5,1.5);
  texture.colorSpace=THREE.SRGBColorSpace;
  texture.anisotropy=4;
  texture.generateMipmaps=true;
  texture.minFilter=THREE.LinearMipmapLinearFilter;
  texture.magFilter=THREE.LinearFilter;
  texture.needsUpdate=true;
  return texture;
}


function makeSurfaceMaps(kind:TextureBiome,seed:number){
  const size=192,rough=new Uint8Array(size*size*4),normal=new Uint8Array(size*size*4);
  const heightAt=(x:number,y:number)=>{
    const broad=hash(x>>3,y>>3,seed+211),fine=hash(x,y,seed+307);
    const vein=Math.sin(x*(.055+(seed%7)*.009)+Math.sin(y*.04+seed)*4);
    const crack=Math.sin((x+y*.72)*(.075+(seed%5)*.013)+Math.sin(y*.1)*1.7);
    return broad*.48+fine*.24+Math.max(0,vein)*.14+Math.max(0,crack)*.14;
  };
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const i=(y*size+x)*4,h=heightAt(x,y);
    const dx=(heightAt((x+1)%size,y)-heightAt((x+size-1)%size,y))*5.2;
    const dy=(heightAt(x,(y+1)%size)-heightAt(x,(y+size-1)%size))*5.2;
    const nx=-dx,ny=-dy,nz=1,inv=1/Math.hypot(nx,ny,nz);
    normal[i]=Math.round((nx*inv*.5+.5)*255);
    normal[i+1]=Math.round((ny*inv*.5+.5)*255);
    normal[i+2]=Math.round((nz*inv*.5+.5)*255);normal[i+3]=255;
    const mineral=kind==='ice'||kind==='city'||kind==='space'?Math.abs(Math.sin(x*.035+y*.027+seed))*.28:0;
    const r=Math.max(22,Math.min(245,Math.round((.38+h*.42+mineral)*255)));
    rough[i]=rough[i+1]=rough[i+2]=r;rough[i+3]=255;
  }
  const make=(data:Uint8Array)=>{const t=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);t.wrapS=t.wrapT=THREE.RepeatWrapping;t.repeat.set(1.5,1.5);t.generateMipmaps=true;t.minFilter=THREE.LinearMipmapLinearFilter;t.magFilter=THREE.LinearFilter;t.anisotropy=4;t.needsUpdate=true;return t;};
  return {normal:make(normal),roughness:make(rough)};
}

export function buildBiomeTextureField(scene:THREE.Scene,kind:TextureBiome,glow:number,accent:number):Runtime{
  // Thirty-two procedural texture families feed 2,560 animated instanced surface plates.
  // Each family has unique mineral grain, erosion, striation, fleck and crack patterns.
  const familyCount=32;
  const textures=Array.from({length:familyCount},(_,i)=>makeTexture(kind,911+i*97));
  const surfaceMaps=Array.from({length:familyCount},(_,i)=>makeSurfaceMaps(kind,911+i*97));
  const materials=textures.map((map,i)=>new THREE.MeshStandardMaterial({
    map,color:0xffffff,roughness:.72+(i%5)*.05,metalness:kind==='city'||kind==='space'?.22:.06,
    normalMap:surfaceMaps[i].normal,normalScale:new THREE.Vector2(kind==='ice'?.72:kind==='lava'?1.35:.9,kind==='lava'?1.35:.9),
    roughnessMap:surfaceMaps[i].roughness,bumpMap:map,bumpScale:kind==='ice'?.035:kind==='lava'?.075:.045,
  }));
  const geometry=new THREE.PlaneGeometry(1,1,1,1);
  const meshes:THREE.InstancedMesh[]=[];
  const patchDepths:Float32Array[]=[];
  const dummy=new THREE.Object3D();
  let seed=0x51f15e;
  const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
  const perFamily=80;
  for(let family=0;family<familyCount;family++){
    const mesh=new THREE.InstancedMesh(geometry,materials[family],perFamily);
    const zValues=new Float32Array(perFamily);
    mesh.frustumCulled=false;
    mesh.receiveShadow=true;
    for(let i=0;i<perFamily;i++){
      const side=random()<.5?-1:1;
      const x=side*(15+random()*137);
      const z=-random()*310+12;
      zValues[i]=z;
      const width=2.2+random()*7.8;
      const depth=2.5+random()*10;
      dummy.position.set(x,-.565+(random()-.5)*.018,z);
      dummy.rotation.set(-Math.PI/2,0,random()*Math.PI);
      dummy.scale.set(width,depth,1);
      dummy.updateMatrix();
      mesh.setMatrixAt(i,dummy.matrix);
      const tint=.72+random()*.5;
      const hue=kind==='ice'?new THREE.Color().setHSL(.52+random()*.06,.32,.68+random()*.18):
        kind==='lava'?new THREE.Color().setHSL(.035+random()*.04,.55,.42+random()*.18):
        kind==='garden'?new THREE.Color().setHSL(.27+random()*.16,.3,.48+random()*.2):
        new THREE.Color(tint,tint*(.96+random()*.08),tint*(.9+random()*.12));
      mesh.setColorAt(i,hue);
    }
    mesh.instanceMatrix.needsUpdate=true;
    if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    scene.add(mesh);meshes.push(mesh);
    patchDepths.push(zValues);
  }

  // Long subtle luminous seams provide biome-specific visual rhythm.
  const seamGeometry=new THREE.BufferGeometry();
  const points:THREE.Vector3[]=[];
  for(let i=0;i<84;i++){
    const side=i%2?1:-1;
    const x=side*(19+(i%7)*12);
    const z=-i*3.8;
    points.push(new THREE.Vector3(x,-.535,z),new THREE.Vector3(x+side*(2+random()*5),-.53,z-2-random()*3));
  }
  seamGeometry.setFromPoints(points);
  const seamMaterial=new THREE.LineBasicMaterial({color:kind==='ice'?0xc4f6ff:kind==='lava'?0xff5a2d:kind==='garden'?accent:glow,transparent:true,opacity:.13,depthWrite:false});
  const seams=new THREE.LineSegments(seamGeometry,seamMaterial);
  seams.frustumCulled=false;scene.add(seams);

  const update=(time:number,travel:number)=>{
    for(let family=0;family<meshes.length;family++){
      const mesh=meshes[family];const depths=patchDepths[family];
      for(let i=0;i<depths.length;i++){
        depths[i]+=travel*.72;
        if(depths[i]>18)depths[i]=-310-random()*34;
        mesh.getMatrixAt(i,dummy.matrix);
        dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
        dummy.position.z=depths[i];dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      }
      mesh.instanceMatrix.needsUpdate=true;
    }
    seams.position.z=(seams.position.z+travel*.08)%18;
    seams.material instanceof THREE.LineBasicMaterial && (seams.material.opacity=.09+Math.sin(time*.55)*.035);
  };
  return {update,dispose:()=>{
    meshes.forEach(mesh=>scene.remove(mesh));
    scene.remove(seams);
    geometry.dispose();textures.forEach(texture=>texture.dispose());
    surfaceMaps.forEach(m=>{m.normal.dispose();m.roughness.dispose();});
    materials.forEach(material=>material.dispose());
    seamGeometry.dispose();seamMaterial.dispose();
  }};
}
