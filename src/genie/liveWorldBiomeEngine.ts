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

const makeGroup = (scene:THREE.Object3D, x:number, y:number, z:number) => {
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
  const animated:THREE.Object3D[] = [];\n  const markAnimated=(object:THREE.Object3D)=>{object.userData.baseY=object.position.y;markAnimated(object);return object;};
  const particles:THREE.Points[] = [];
  const extraObjects:THREE.Object3D[] = [];
  const waterUniforms:{time:{value:number}}={time:{value:0}};
  const makeSkyTexture=()=>{
    const canvas=document.createElement('canvas'); canvas.width=1536; canvas.height=768;
    const ctx=canvas.getContext('2d');
    if(!ctx) return null;
    const gradient=ctx.createLinearGradient(0,0,0,768);
    const skyStops:Record<BiomeKind,string[]> = {
      city:['#020611','#102a49','#34718b','#f18b70'],coast:['#24466e','#6e9cbd','#ffc28a','#ffe0b4'],
      space:['#020313','#080b2a','#211b55','#14152d'],forest:['#061a20','#1d554b','#78a88a','#c4b88a'],
      ice:['#071b39','#22547b','#8bb6d1','#d5eff5'],lava:['#170913','#451c2b','#a94a32','#ff9c55'],
      garden:['#245d75','#78b8c2','#d2e9d1','#ffe0c2'],ocean:['#021b39','#075078','#1685a0','#7ac6c5'],
      desert:['#34213d','#8a4e62','#e08b68','#ffd18a']
    };
    const stops=skyStops[kind];
    gradient.addColorStop(0,stops[0]); gradient.addColorStop(.48,stops[1]);
    gradient.addColorStop(.78,stops[2]); gradient.addColorStop(1,stops[3]);
    ctx.fillStyle=gradient;ctx.fillRect(0,0,1536,768);
    const starCount=kind==='space'?1600:kind==='ice'?500:kind==='city'?240:100;
    for(let i=0;i<starCount;i++){
      const x=rand()*1536,y=rand()*570,r=rand()*(kind==='space'?.95:.55)+.15;
      ctx.globalAlpha=.25+rand()*.75;ctx.fillStyle=i%9===0?'#b9f3ff':'#ffffff';
      ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.fill();
    }
    ctx.globalAlpha=1;
    if(kind==='ice'||kind==='garden'||kind==='space'){
      for(let band=0;band<5;band++){
        ctx.beginPath();
        const base=180+band*48;
        for(let x=0;x<=1536;x+=12){
          const y=base+Math.sin(x*.006+band*1.7)*35+Math.sin(x*.014+band)*13;
          if(x===0)ctx.moveTo(x,y);else ctx.lineTo(x,y);
        }
        ctx.strokeStyle=kind==='space'?'rgba(123,91,255,.13)':kind==='ice'?'rgba(89,255,209,.19)':'rgba(179,255,212,.15)';
        ctx.lineWidth=18+band*5;ctx.shadowBlur=35;ctx.shadowColor=ctx.strokeStyle;ctx.stroke();
      }
    }
    if(kind==='city'){
      for(let i=0;i<100;i++){
        const x=rand()*1536,w=8+rand()*22,h=20+rand()*100;
        ctx.fillStyle=i%4===0?'rgba(52,111,147,.8)':'rgba(5,15,31,.9)';
        ctx.fillRect(x,768-h,w,h);
        for(let wy=768-h+8;wy<760;wy+=12) for(let wx=x+3;wx<x+w-2;wx+=8){
          if(rand()>.45){ctx.fillStyle='rgba(74,222,255,.75)';ctx.fillRect(wx,wy,3,5);}
        }
      }
    }
    const texture=new THREE.CanvasTexture(canvas);texture.colorSpace=THREE.SRGBColorSpace;
    texture.mapping=THREE.EquirectangularReflectionMapping;return texture;
  };
  const skyTexture=makeSkyTexture();
  if(skyTexture){
    const sky=new THREE.Mesh(new THREE.SphereGeometry(255,48,32),new THREE.MeshBasicMaterial({map:skyTexture,side:THREE.BackSide,depthWrite:false,fog:false}));
    sky.renderOrder=-10;scene.add(sky);extraObjects.push(sky);
  }
  if(kind==='coast'||kind==='ocean'){
    const waterMat=new THREE.ShaderMaterial({
      uniforms:{time:waterUniforms.time,deep:{value:new THREE.Color(kind==='ocean'?0x032c51:0x087b9b)},shallow:{value:new THREE.Color(kind==='ocean'?0x087d9b:0x35b8bf)}},
      vertexShader:`varying vec2 vUv; varying vec3 vWorld; void main(){vUv=uv; vec4 world=modelMatrix*vec4(position,1.0);vWorld=world.xyz;gl_Position=projectionMatrix*viewMatrix*world;}`,
      fragmentShader:`uniform float time;uniform vec3 deep;uniform vec3 shallow;varying vec2 vUv;varying vec3 vWorld;void main(){float a=sin(vWorld.x*.08+time*1.4)*.5+.5;float b=sin(vWorld.z*.11-time*1.1+sin(vWorld.x*.025))*0.5+.5;float wave=smoothstep(.62,.96,a*b);vec3 col=mix(deep,shallow,wave*.72);float crest=smoothstep(.91,.99,a*b);col+=vec3(.25,.65,.72)*crest*.42;gl_FragColor=vec4(col,.94);}`,
      transparent:true,depthWrite:false
    });
    const water=new THREE.Mesh(new THREE.PlaneGeometry(900,600,1,1),waterMat);
    water.rotation.x=-Math.PI/2;water.position.set(0,kind==='ocean'?-5:-4.2,-100);
    scene.add(water);extraObjects.push(water);
  }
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
        markAnimated(antenna);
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
      wave.rotation.x=Math.PI/2; markAnimated(wave);
    }
    addParticleField(300,0xffe2b0,100,-1,12,.16);
  } else if(kind==='space'){
    for(let i=0;i<22;i++){
      const side=i%2?1:-1,g=add(side*(19+rand()*27),4+rand()*18,-i*13-22);
      const radius=2+rand()*3;
      const ring=addMesh(g,new THREE.TorusGeometry(radius,.24,10,48),glowMat,0,0,0,1,1,.35);
      ring.rotation.x=Math.PI/2; markAnimated(ring);
      addMesh(g,new THREE.SphereGeometry(.9+rand()*1.2,18,14),accentMat,0,0,0);
      for(let m=0;m<4;m++){
        const moon=addMesh(g,new THREE.SphereGeometry(.18+rand()*.24,10,8),paleMat,
          Math.cos(m*Math.PI/2)*radius*1.6,Math.sin(m*Math.PI/2)*radius*1.6,0);
        markAnimated(moon);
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
          flower.rotation.x=Math.PI/2; markAnimated(flower);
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
      aurora.rotation.x=Math.PI/2; markAnimated(aurora);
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
      ray.rotation.z=(rand()-.5)*.4; markAnimated(ray);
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

  // A signature landmark gives every biome a recognisable destination on the horizon.
  const landmark=add(0,0,-148);
  if(kind==='city'){
    const spire=addMesh(landmark,new THREE.CylinderGeometry(.12,2.8,54,12),glowMat,0,26,0);
    addMesh(landmark,new THREE.TorusGeometry(8,.28,10,64),accentMat,0,32,0,1,1,.16);
    for(let level=0;level<7;level++){
      const ring=addMesh(landmark,new THREE.TorusGeometry(4+level*.9,.12,8,48),accentMat,0,8+level*6,0,1,1,.3);
      ring.rotation.x=Math.PI/2;markAnimated(ring);
    }
    for(let side=-1;side<=1;side+=2){
      const towerGroup=makeGroup(landmark,side*13,0,0);tower(towerGroup,28,6,6, darkMat);
    }
    spire.rotation.z=.025;
  } else if(kind==='coast'){
    const sun=addMesh(landmark,new THREE.SphereGeometry(13,32,24),accentMat,-24,43,-15);
    sun.material=material(0xffbd82,0xff8c50,.9,0);
    addMesh(landmark,new THREE.TorusGeometry(19,.16,8,96),glowMat,-24,43,-15,1,1,.25);
    for(let i=0;i<5;i++){
      const stack=addMesh(landmark,new THREE.CylinderGeometry(1.5+rand()*2,3+rand()*3,12+rand()*15,7),groundMat,
        17+i*6,5+rand()*5,-8-rand()*8);
      stack.rotation.z=(rand()-.5)*.2;
    }
  } else if(kind==='space'){
    const planet=addMesh(landmark,new THREE.SphereGeometry(20,48,36),material(0x285b91,0x10294c,.8,.12),-18,26,-12);
    const planetRing=addMesh(landmark,new THREE.TorusGeometry(28,1.15,12,100),glowMat,-18,26,-12,1,1,.32);
    planetRing.rotation.set(.72,.18,.24);
    addMesh(landmark,new THREE.SphereGeometry(20.8,48,36),material(0x63c9ff,0x2a8fff,.28,.25),-18,26,-12).scale.setScalar(1.015);
    for(let i=0;i<4;i++){
      const station=addMesh(landmark,new THREE.TorusGeometry(3+i*.7,.18,8,48),accentMat,24+i*4,18+i*5,-10,1,1,.35);
      station.rotation.x=Math.PI/2;markAnimated(station);
    }
    planet.rotation.y=.2;
  } else if(kind==='forest'){
    const ancient=makeGroup(landmark,-5,0,0);tree(ancient,44,groundMat);
    addMesh(ancient,new THREE.TorusGeometry(13,.42,10,64),glowMat,0,26,0,1,1,.55).rotation.x=Math.PI/2;
    for(let root=0;root<8;root++){
      const a=root*Math.PI/4;
      const rootMesh=addMesh(ancient,new THREE.CylinderGeometry(.12,.9,18,8),darkMat,
        Math.cos(a)*7,2,Math.sin(a)*7);
      rootMesh.rotation.z=Math.cos(a)*.9;rootMesh.rotation.x=Math.sin(a)*.9;
    }
  } else if(kind==='ice'){
    const arch=addMesh(landmark,new THREE.TorusGeometry(17,3.2,12,64,Math.PI),paleMat,0,17,0,1,1,1);
    arch.rotation.z=Math.PI;
    for(let side=-1;side<=1;side+=2){
      addMesh(landmark,new THREE.ConeGeometry(7,38,7),glowMat,side*21,18,-3);
      addMesh(landmark,new THREE.OctahedronGeometry(5,1),accentMat,side*21,41,-3,1,2.4,1);
    }
    for(let i=0;i<5;i++){
      const shard=addMesh(landmark,new THREE.ConeGeometry(1.4,15+rand()*12,6),paleMat,-10+i*5,7,-8);
      shard.rotation.z=(rand()-.5)*.25;
    }
  } else if(kind==='lava'){
    const caldera=addMesh(landmark,new THREE.ConeGeometry(27,48,12,5),darkMat,0,18,0,1.25,1,.9);
    const crater=addMesh(landmark,new THREE.TorusGeometry(11,1.1,12,64),accentMat,0,40,0,1,1,.72);
    crater.rotation.x=Math.PI/2;
    addMesh(landmark,new THREE.CylinderGeometry(8,11,2.2,24),glowMat,0,39,0);
    for(let i=0;i<9;i++){
      const fissure=addMesh(landmark,new THREE.BoxGeometry(.5,15+rand()*14,.6),glowMat,
        (rand()-.5)*24,8+rand()*6,(rand()-.5)*12);
      fissure.rotation.z=(rand()-.5)*.8;
    }
    caldera.rotation.z=.08;
  } else if(kind==='garden'){
    const island=addMesh(landmark,new THREE.CylinderGeometry(22,12,12,9,4),groundMat,0,21,0,1,1,.82);
    island.rotation.z=.08;
    for(let i=0;i<9;i++){
      const root=addMesh(landmark,new THREE.ConeGeometry(1.2,16+rand()*15,6),darkMat,
        (rand()-.5)*25,5,(rand()-.5)*18);
      root.rotation.z=(rand()-.5)*.22;
    }
    const treeCrown=addMesh(landmark,new THREE.IcosahedronGeometry(10,2),accentMat,0,38,0,1.4,1.1,1.2);
    for(let i=0;i<8;i++){
      const petal=addMesh(landmark,new THREE.SphereGeometry(2.8,14,10),glowMat,
        Math.cos(i*Math.PI/4)*8,39+Math.sin(i*Math.PI/4)*5,Math.sin(i*Math.PI/4)*8,1.4,.55,.65);
      petal.rotation.z=i*Math.PI/4;
    }
    treeCrown.rotation.y=.4;
  } else if(kind==='ocean'){
    const whale=makeGroup(landmark,0,22,0);
    addMesh(whale,new THREE.SphereGeometry(9,32,20),paleMat,0,0,0,2.2,.62,.78);
    addMesh(whale,new THREE.ConeGeometry(4,10,8),paleMat,0,1,-18,1,.3,.55).rotation.x=-Math.PI/2;
    for(let side=-1;side<=1;side+=2){
      const fin=addMesh(whale,new THREE.ConeGeometry(2.8,11,8),paleMat,side*12,-2,-1,1,.25,1);
      fin.rotation.z=side*.55;
    }
    const eyeMat=material(0x061a2b,0,0.25);
    for(let side=-1;side<=1;side+=2) addMesh(whale,new THREE.SphereGeometry(.32,12,8),eyeMat,side*15,1,3);
    markAnimated(whale);
    for(let i=0;i<12;i++){
      const ray=addMesh(landmark,new THREE.TorusGeometry(4+i*1.5,.08,6,36),glowMat,
        (rand()-.5)*40,rand()*24,-15-rand()*20,1,1,.22);
      ray.rotation.x=Math.PI/2;markAnimated(ray);
    }
  } else if(kind==='desert'){
    for(let side=-1;side<=1;side+=2){
      const monolith=addMesh(landmark,new THREE.BoxGeometry(7,42+rand()*12,5),darkMat,side*15,21,0);
      monolith.rotation.z=side*.08;
      addMesh(landmark,new THREE.BoxGeometry(7.2,.22,5.2),accentMat,side*15,43,0);
      const portal=addMesh(landmark,new THREE.TorusGeometry(8,.42,10,48),glowMat,side*15,24,-2,1,1,.24);
      portal.rotation.y=Math.PI/2;markAnimated(portal);
    }
    addMesh(landmark,new THREE.SphereGeometry(8,32,24),accentMat,0,39,-12);
  }

  // Biome-specific floating navigation beacons add scale and a readable horizon.
  for(let i=0;i<14;i++){
    const side=i%2?1:-1,g=add(side*(9.5+rand()*2),2+rand()*7,-i*19-18);
    const beacon=addMesh(g,new THREE.OctahedronGeometry(.42,1),glowMat,0,0,0);
    markAnimated(beacon);
    addMesh(g,new THREE.TorusGeometry(.8,.045,6,20),accentMat,0,0,0,1,1,.5).rotation.x=Math.PI/2;
  }

  return {
    update:(time:number,delta:number,travel:number)=>{\n      waterUniforms.time.value=time;
      for(let i=0;i<animated.length;i++){
        const object=animated[i];
        object.rotation.y+=delta*(.25+(i%5)*.08);
        object.position.y=(object.userData.baseY as number ?? object.position.y)+Math.sin(time*1.2+i)*.22;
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
