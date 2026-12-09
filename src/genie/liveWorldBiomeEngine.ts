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

const addFacadeGrid = (parent:THREE.Object3D, width:number, height:number, depth:number,
  rows:number, columns:number, mat:THREE.Material) => {
  const geometry=new THREE.BoxGeometry(Math.max(.08,width/(columns*2.8)),Math.max(.08,height/(rows*2.8)),.055);
  const count=rows*columns*2;
  const windows=new THREE.InstancedMesh(geometry,mat,count);
  const dummy=new THREE.Object3D();
  let index=0;
  for(let face=0;face<2;face++) for(let row=0;row<rows;row++) for(let col=0;col<columns;col++){
    const x=-width/2+(col+.5)*width/columns;
    const y=.8+(row+.5)*(height-.8)/rows;
    dummy.position.set(x,y,face===0?depth/2+.04:-depth/2-.04);
    dummy.scale.set(1,0.8,1); dummy.updateMatrix(); windows.setMatrixAt(index++,dummy.matrix);
  }
  windows.count=index; windows.instanceMatrix.needsUpdate=true; parent.add(windows);
  const sideGeometry=new THREE.BoxGeometry(.055,Math.max(.08,height/(rows*2.8)),Math.max(.08,depth/(Math.max(2,Math.floor(columns/2))*2.8)));
  const sideWindows=new THREE.InstancedMesh(sideGeometry,mat,rows*Math.max(2,Math.floor(columns/2))*2);
  index=0;
  const sideCols=Math.max(2,Math.floor(columns/2));
  for(const face of [-1,1]) for(let row=0;row<rows;row++) for(let col=0;col<sideCols;col++){
    dummy.position.set(face*(width/2+.04),.8+(row+.5)*(height-.8)/rows,-depth/2+(col+.5)*depth/sideCols);
    dummy.updateMatrix(); sideWindows.setMatrixAt(index++,dummy.matrix);
  }
  sideWindows.count=index; sideWindows.instanceMatrix.needsUpdate=true; parent.add(sideWindows);
};

const addRidge = (parent:THREE.Object3D, width:number, height:number, depth:number, mat:THREE.Material) => {
  const edge=addMesh(parent,new THREE.BoxGeometry(width+.22,.18,depth+.22),mat,0,height+.08,0);
  edge.castShadow=false;
  for(const x of [-width*.36,0,width*.36]){
    const antenna=addMesh(parent,new THREE.CylinderGeometry(.035,.09,1.8,7),mat,x,height+.95,0);
    antenna.rotation.z=(x/width)*-.16;
  }
};

const deformRock = (geometry:THREE.BufferGeometry, rand:()=>number, strength:number) => {
  const position=geometry.getAttribute('position') as THREE.BufferAttribute;
  for(let i=0;i<position.count;i++){
    const x=position.getX(i),y=position.getY(i),z=position.getZ(i);
    const n=(rand()-.5)*strength;
    position.setXYZ(i,x*(1+n),y*(1+n*.8),z*(1+n));
  }
  geometry.computeVertexNormals();
  return geometry;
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
    addFacadeGrid(g,w,h,d,Math.max(4,Math.floor(h/2.2)),Math.max(3,Math.floor(w/1.15)),glowMat);
    for(let floor=1;floor<Math.floor(h/2);floor++){
      const strip=addMesh(g,new THREE.BoxGeometry(w*1.025,.075,d*1.025),floor%3===0?accentMat:glowMat,0,floor*2,0);
      strip.castShadow=false;
    }
    addRidge(g,w,h,d,accentMat);
    addMesh(g,new THREE.BoxGeometry(w*.42,h*.12,.1),accentMat,0,h*.82,d/2+.08);
    if(h>22){
      const crown=addMesh(g,new THREE.CylinderGeometry(.18,.42,Math.min(7,h*.2),8),glowMat,0,h+3,0);
      crown.rotation.z=.04;
      addMesh(g,new THREE.TorusGeometry(w*.36,.09,7,28),accentMat,0,h+5,0,1,1,.28);
    }
  };
  const tree = (g:THREE.Group, height:number, crownColor?:THREE.Material) => {
    addMesh(g,new THREE.CylinderGeometry(.12,.62,height*.52,9),darkMat,0,height*.26,0);
    for(let root=0;root<5;root++){
      const a=root*Math.PI*2/5;
      const buttress=addMesh(g,new THREE.CylinderGeometry(.035,.2,height*.28,6),darkMat,
        Math.cos(a)*.62,height*.12,Math.sin(a)*.62);
      buttress.rotation.z=Math.cos(a)*-.48; buttress.rotation.x=Math.sin(a)*.48;
    }
    for(let branch=0;branch<5;branch++){
      const a=branch*Math.PI*2/5;
      const limb=addMesh(g,new THREE.CylinderGeometry(.06,.2,height*.3,7),
        darkMat,Math.cos(a)*height*.12,height*.58,Math.sin(a)*height*.12);
      limb.rotation.z=Math.cos(a)*-.85; limb.rotation.x=Math.sin(a)*.85;
    }
    for(let layer=0;layer<6;layer++){
      const crown=addMesh(g,new THREE.IcosahedronGeometry(height*(.19-layer*.012),2),crownColor??groundMat,
        (rand()-.5)*1.2,height*.48+layer*height*.095,(rand()-.5)*1.2,1,1.08,1);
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
      const cliffGeometry=deformRock(new THREE.ConeGeometry(8+rand()*9,15+rand()*24,9,5),rand,0.2);
      const cliff=addMesh(g,cliffGeometry,groundMat,0,5,0,1.45,1,.92);
      cliff.rotation.z=(rand()-.5)*.22;
      for(let shelf=0;shelf<4;shelf++){
        const ledge=addMesh(g,new THREE.BoxGeometry(8+rand()*5,.35,5+rand()*4),paleMat,
          (rand()-.5)*3,3+shelf*3,(rand()-.5)*2);
        ledge.rotation.z=(rand()-.5)*.12;
      }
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
      const volcano=addMesh(g,deformRock(new THREE.ConeGeometry(6+rand()*7,17+rand()*22,9,5),rand,.22),darkMat,0,6,0,1.35,1,.9);
      volcano.rotation.z=(rand()-.5)*.2;
      const crater=addMesh(g,new THREE.TorusGeometry(2.5+rand()*2,.38,10,36),accentMat,0,14+rand()*8,0,1,1,.72);
      crater.rotation.x=Math.PI/2;
      addMesh(g,new THREE.CylinderGeometry(1.5,2.6,1.4,16),glowMat,0,13+rand()*8,0);
      for(let fissure=0;fissure<5;fissure++){
        const lava=addMesh(g,new THREE.BoxGeometry(.16,6+rand()*7,.2),glowMat,(rand()-.5)*8,2+rand()*4,(rand()-.5)*5);
        lava.rotation.z=(rand()-.5)*.7;
      }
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
      const duneGeometry=new THREE.SphereGeometry(9+rand()*9,24,14);
      const dune=addMesh(g,deformRock(duneGeometry,rand,.12),groundMat,0,-1,0,1.8,.5,1.15);
      dune.rotation.z=(rand()-.5)*.3;
      for(let ripple=0;ripple<5;ripple++){
        const contour=addMesh(g,new THREE.TorusGeometry(5+ripple*1.1,.035,5,36),accentMat,
          (rand()-.5)*3,-1.4+ripple*.08,(rand()-.5)*2,1.35,.18,.9);
        contour.rotation.x=Math.PI/2; contour.rotation.z=(rand()-.5)*.18;
      }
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
