import * as THREE from 'three';

type BiomeKind = 'city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';

type BiomeRuntime = {
  update: (time:number, delta:number, travel:number) => void;
  dispose: () => void;
};

const seeded = (seed:number) => {
  let value = seed >>> 0;
  return () => {
    value = (value * 1664525 + 1013904223) >>> 0;
    return value / 4294967296;
  };
};

const material = (color:number, emissive=0, roughness=0.72, metalness=0.12) =>
  new THREE.MeshStandardMaterial({color, emissive, emissiveIntensity:emissive ? 0.75 : 0, roughness, metalness});

const addMesh = (parent:THREE.Object3D, geometry:THREE.BufferGeometry, mat:THREE.Material,
  x:number, y:number, z:number, sx=1, sy=1, sz=1) => {
  const mesh = new THREE.Mesh(geometry, mat);
  mesh.position.set(x,y,z);
  mesh.scale.set(sx,sy,sz);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
};

const makeGroup = (scene:THREE.Scene, x:number, y:number, z:number) => {
  const group = new THREE.Group();
  group.position.set(x,y,z);
  scene.add(group);
  return group;
};

export function buildBiomeEnvironment(scene:THREE.Scene, kind:BiomeKind, glow:number, accent:number, ground:number):BiomeRuntime {
  const rand = seeded(kind.split('').reduce((n,c)=>n+c.charCodeAt(0),17));
  const glowMat = material(glow,glow,0.3,0.45);
  const accentMat = material(accent,accent,0.36,0.38);
  const darkMat = material(0x101a2a,0x07101b,0.84);
  const groundMat = material(ground,0,0.92);
  const paleMat = material(0xb8d8df,0x274b62,0.45);
  const groups:THREE.Group[] = [];
  const animated:THREE.Object3D[] = [];
  const particles:THREE.Points[] = [];
  const add = (x:number,y:number,z:number) => {
    const g=makeGroup(scene,x,y,z); groups.push(g); return g;
  };
  const addParticleField = (count:number, color:number, spread:number, yMin:number, yMax:number, size:number) => {
    const positions=new Float32Array(count*3);
    for(let i=0;i<count;i++){
      positions[i*3]=(rand()-.5)*spread;
      positions[i*3+1]=yMin+rand()*(yMax-yMin);
      positions[i*3+2]=-rand()*250;
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.BufferAttribute(positions,3));
    const mat=new THREE.PointsMaterial({color,size,transparent:true,opacity:0.8,depthWrite:false});
    const points=new THREE.Points(geometry,mat);
    scene.add(points); particles.push(points);
  };
  const tower = (g:THREE.Group, h:number, w:number, d:number, tint?:THREE.Material) => {
    addMesh(g,new THREE.BoxGeometry(w,h,d),tint??darkMat,0,h/2,0);
    for(let floor=1;floor<Math.floor(h/2);floor++){
      const strip=addMesh(g,new THREE.BoxGeometry(w*.86,.055,d+.025),floor%3===0?accentMat:glowMat,0,floor*2, d/2+.025);
      strip.castShadow=false;
    }
    addMesh(g,new THREE.BoxGeometry(w*.18,h*.18,.08),accentMat,0,h*.88,d/2+.06);
  };
  const tree = (g:THREE.Group, height:number, crownColor?:THREE.Material) => {
    addMesh(g,new THREE.CylinderGeometry(.18,.48,height*.48,7),darkMat,0,height*.24,0);
    for(let layer=0;layer<4;layer++){
      const crown=addMesh(g,new THREE.IcosahedronGeometry(height*(.22-layer*.018),1),crownColor??groundMat,
        (rand()-.5)*.45,height*.48+layer*height*.13,(rand()-.5)*.45,1,1.12,1);
      crown.rotation.y=rand()*Math.PI;
    }
  };
  const crystal = (g:THREE.Group, h:number, mat=glowMat) => {
    const c=addMesh(g,new THREE.OctahedronGeometry(h*.45,0),mat,0,h*.5,0,0.72,1.8,0.72);
    c.rotation.y=rand()*Math.PI;
    addMesh(g,new THREE.CylinderGeometry(.025,.12,h*.3,6),darkMat,0,h*.12,0);
  };

  // Each route gets its own silhouette language, architecture and moving atmosphere.
  if(kind==='city'){
    for(let i=0;i<32;i++){
      const side=i%2?1:-1, z=-i*8-16, g=add(side*(13+rand()*19),0,z);
      const h=10+rand()*35, w=4+rand()*7;
      tower(g,h,w,4+rand()*5);
      if(i%3===0){
        const bridge=addMesh(g,new THREE.BoxGeometry(13,.32,1.1),glowMat,side*-7,h*.58,0);
        bridge.rotation.z=(rand()-.5)*.12;
        addMesh(g,new THREE.TorusGeometry(1.5,.09,8,28),accentMat,side*-7,h*.58,0,1.8,.7,1);
      }
      if(i%4===0){
        const antenna=addMesh(g,new THREE.CylinderGeometry(.035,.09,7,6),accentMat,0,h+3,0);
        animated.push(antenna);
      }
    }
    addParticleField(420,0x6edfff,90,2,26,.12);
  } else if(kind==='coast'){
    for(let i=0;i<28;i++){
      const side=i%2?1:-1,g=add(side*(15+rand()*22),-2,-i*10-20);
      const cliff=addMesh(g,new THREE.ConeGeometry(7+rand()*8,12+rand()*22,7),groundMat,0,5,0,1.4,1,.9);
      cliff.rotation.z=(rand()-.5)*.22;
      addMesh(g,new THREE.BoxGeometry(5,3,4),paleMat,side*-1,13+rand()*12,0);
      for(let j=0;j<3;j++) addMesh(g,new THREE.ConeGeometry(1.3,4,5),accentMat,side*-1+j*1.5,16+j*1.4,1);
    }
    for(let i=0;i<18;i++){
      const g=add((rand()-.5)*46,rand()*2-1,-i*14-12);
      const wave=addMesh(g,new THREE.TorusGeometry(5+rand()*4,.07,5,36),glowMat,0,0,0,1,.3,1);
      wave.rotation.x=Math.PI/2; animated.push(wave);
    }
    addParticleField(300,0xffe2b0,100,-1,12,.16);
  } else if(kind==='space'){
    for(let i=0;i<22;i++){
      const side=i%2?1:-1,g=add(side*(19+rand()*27),4+rand()*18,-i*13-22);
      const radius=2+rand()*3;
      const ring=addMesh(g,new THREE.TorusGeometry(radius,.24,10,48),glowMat,0,0,0,1,1,.35);
      ring.rotation.x=Math.PI/2; animated.push(ring);
      addMesh(g,new THREE.SphereGeometry(.9+rand()*1.2,18,14),accentMat,0,0,0);
      for(let m=0;m<4;m++){
        const moon=addMesh(g,new THREE.SphereGeometry(.18+rand()*.24,10,8),paleMat,
          Math.cos(m*Math.PI/2)*radius*1.6,Math.sin(m*Math.PI/2)*radius*1.6,0);
        animated.push(moon);
      }
    }
    addParticleField(1300,0xc9d5ff,180,-35,65,.09);
    for(let i=0;i<12;i++){
      const g=add((rand()-.5)*90,rand()*30-5,-i*24-30);
      addMesh(g,new THREE.BoxGeometry(5,1.2,2),darkMat,0,0,0);
      for(let k=0;k<4;k++) addMesh(g,new THREE.BoxGeometry(.15,.15,1.4),glowMat,-1.8+k*1.2,.68,0);
    }
  } else if(kind==='forest'||kind==='garden'){
    for(let i=0;i<54;i++){
      const side=i%2?1:-1,g=add(side*(11+rand()*24),0,-i*5.4-12);
      tree(g,8+rand()*15,kind==='garden'?accentMat:groundMat);
      if(kind==='garden'){
        for(let f=0;f<3;f++){
          const flower=addMesh(g,new THREE.TorusGeometry(.65+rand()*.4,.12,7,18),accentMat,
            (rand()-.5)*3,5+f*2,(rand()-.5)*2);
          flower.rotation.x=Math.PI/2; animated.push(flower);
          addMesh(g,new THREE.SphereGeometry(.22,10,8),glowMat,flower.position.x,flower.position.y,flower.position.z);
        }
      } else {
        for(let v=0;v<3;v++){
          const vine=addMesh(g,new THREE.CylinderGeometry(.025,.04,5+rand()*5,5),glowMat,
            (rand()-.5)*4,6+rand()*5,(rand()-.5)*3);
          vine.rotation.z=(rand()-.5)*1.2;
        }
      }
    }
    for(let i=0;i<14;i++){
      const g=add((rand()-.5)*70,rand()*12+4,-i*18-20);
      addMesh(g,new THREE.TorusGeometry(3+rand()*4,.16,8,30),accentMat,0,0,0,1,1,.45).rotation.x=Math.PI/2;
      addMesh(g,new THREE.CylinderGeometry(.12,.12,8,8),glowMat,0,-4,0);
    }
    addParticleField(kind==='garden'?520:240,kind==='garden'?0xffb9e8:0x8cebb2,100,0,24,.15);
  } else if(kind==='ice'){
    for(let i=0;i<30;i++){
      const side=i%2?1:-1,g=add(side*(14+rand()*22),0,-i*9-15);
      for(let k=0;k<3;k++) crystal(g,7+rand()*20,k%2?glowMat:paleMat);
      const ridge=addMesh(g,new THREE.ConeGeometry(7+rand()*8,13+rand()*18,5),paleMat,side*2,5,0);
      ridge.rotation.z=(rand()-.5)*.25;
      addMesh(g,new THREE.BoxGeometry(4,.18,4),glowMat,0,1,0);
    }
    for(let i=0;i<16;i++){
      const g=add((rand()-.5)*80,rand()*25+5,-i*17-10);
      const aurora=addMesh(g,new THREE.TorusGeometry(7+rand()*9,.12,8,60),accentMat,0,0,0,1,1,.12);
      aurora.rotation.x=Math.PI/2; animated.push(aurora);
    }
    addParticleField(900,0xe2faff,95,0,30,.11);
  } else if(kind==='lava'){
    for(let i=0;i<34;i++){
      const side=i%2?1:-1,g=add(side*(13+rand()*25),-2,-i*8-12);
      const volcano=addMesh(g,new THREE.ConeGeometry(5+rand()*6,15+rand()*20,7),darkMat,0,6,0,1.3,1,.9);
      volcano.rotation.z=(rand()-.5)*.2;
      addMesh(g,new THREE.TorusGeometry(2+rand()*2,.25,8,24),accentMat,0,12+rand()*8,0,1,1,.7);
      for(let k=0;k<3;k++){
        const stream=addMesh(g,new THREE.BoxGeometry(.45,7+rand()*8,.5),glowMat,(rand()-.5)*7,1,-1);
        stream.rotation.z=(rand()-.5)*.6;
      }
    }
    addParticleField(650,0xff8a3d,90,0,24,.18);
  } else if(kind==='ocean'){
    for(let i=0;i<32;i++){
      const side=i%2?1:-1,g=add(side*(15+rand()*24),rand()*8-2,-i*9-15);
      const coral=addMesh(g,new THREE.ConeGeometry(2+rand()*2,7+rand()*12,6),accentMat,0,4,0);
      coral.rotation.z=(rand()-.5)*.5;
      for(let k=0;k<4;k++){
        const branch=addMesh(g,new THREE.CylinderGeometry(.12,.28,4+rand()*5,6),glowMat,
          (rand()-.5)*4,5+rand()*5,(rand()-.5)*3);
        branch.rotation.z=(rand()-.5)*1.3;
      }
      addMesh(g,new THREE.IcosahedronGeometry(2+rand()*2,1),groundMat,side*2,-1,1);
    }
    for(let i=0;i<10;i++){
      const g=add((rand()-.5)*80,rand()*24+3,-i*25-20);
      const ray=addMesh(g,new THREE.SphereGeometry(2.8,18,12),paleMat,0,0,0,1.8,.18,1);
      ray.rotation.z=(rand()-.5)*.4; animated.push(ray);
      for(const side of [-1,1]) addMesh(g,new THREE.BoxGeometry(.2,.1,4),accentMat,side*5,-.2,0,1,1,1);
    }
    addParticleField(1100,0x8defff,100,0,30,.12);
  } else if(kind==='desert'){
    for(let i=0;i<36;i++){
      const side=i%2?1:-1,g=add(side*(13+rand()*25),-2,-i*8-12);
      const dune=addMesh(g,new THREE.SphereGeometry(8+rand()*8,16,10),groundMat,0,-1,0,1.7,.48,1);
      dune.rotation.z=(rand()-.5)*.3;
      if(i%3===0){
        const obelisk=addMesh(g,new THREE.CylinderGeometry(.2,.9,13+rand()*16,4),accentMat,side*2,7,0);
        obelisk.rotation.z=(rand()-.5)*.12;
        addMesh(g,new THREE.TorusGeometry(2,.1,7,24),glowMat,side*2,13,0,1,1,.4);
      }
      if(i%4===0) for(let c=0;c<3;c++) addMesh(g,new THREE.ConeGeometry(.5,3,5),darkMat,side*2+c,2,2);
    }
    addParticleField(500,0xffd18a,110,0,16,.13);
  }

  // Biome-specific floating navigation beacons add scale and a readable horizon.
  for(let i=0;i<14;i++){
    const side=i%2?1:-1,g=add(side*(9.5+rand()*2),2+rand()*7,-i*19-18);
    const beacon=addMesh(g,new THREE.OctahedronGeometry(.42,1),glowMat,0,0,0);
    animated.push(beacon);
    addMesh(g,new THREE.TorusGeometry(.8,.045,6,20),accentMat,0,0,0,1,1,.5).rotation.x=Math.PI/2;
  }

  return {
    update:(time:number,delta:number,travel:number)=>{
      for(let i=0;i<animated.length;i++){
        const object=animated[i];
        object.rotation.y+=delta*(.25+(i%5)*.08);
        object.position.y+=Math.sin(time*1.2+i)*delta*.12;
      }
      for(const group of groups){
        group.position.z+=travel*.78;
        if(group.position.z>28) group.position.z-=300;
      }
      for(const points of particles){
        const attr=points.geometry.getAttribute('position') as THREE.BufferAttribute;
        const array=attr.array as Float32Array;
        for(let i=0;i<array.length;i+=3){
          array[i+2]+=travel*.45;
          if(array[i+2]>12) array[i+2]=-245-rand()*35;
          if(kind==='ocean') array[i+1]+=(Math.sin(time*1.8+i)*delta*.12);
        }
        attr.needsUpdate=true;
      }
    },
    dispose:()=>{
      for(const g of groups) scene.remove(g);
      for(const p of particles){scene.remove(p);p.geometry.dispose();(p.material as THREE.Material).dispose();}
      glowMat.dispose();accentMat.dispose();darkMat.dispose();groundMat.dispose();paleMat.dispose();
    },
  };
}
