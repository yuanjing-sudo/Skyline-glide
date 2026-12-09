import * as THREE from 'three';

export type MicroBiome='city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
type Layer={mesh:THREE.InstancedMesh;z:Float32Array;speed:number;phase:Float32Array};
type Runtime={update:(time:number,dt:number,travel:number)=>void;dispose:()=>void};

const palettes:Record<MicroBiome,number[]> = {
  city:[0x16e8ff,0x477bff,0xff3bba,0xffbd55,0x8d5cff,0xe5fbff],
  coast:[0x16e6d2,0x44aaff,0xffb36b,0xff6d9d,0xf7e6c5,0x7cdbff],
  space:[0x9c73ff,0x42eaff,0xff5da8,0xffc66d,0x5d8cff,0xe5d9ff],
  forest:[0x39d98a,0xa5e85b,0x1aa89b,0xffc45e,0x65d9ff,0xe4f7b2],
  ice:[0x76eaff,0xd8fbff,0x7c9cff,0xc18dff,0x54d8d2,0xffffff],
  lava:[0xff4d38,0xff9a35,0xffd166,0xd92c68,0x9b4bff,0xffe7a0],
  garden:[0xff75c8,0xffd166,0x8cf06b,0x50d9e8,0xa78bfa,0xfff2c7],
  ocean:[0x25d9ef,0x477bff,0xff71c8,0x65f0b0,0xffc16b,0xd6fbff],
  desert:[0xffb35c,0xff6f61,0xf3d17a,0xb978ce,0x63c9c0,0xffe8b5],
};

const seeded=(seed:number)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};

function gradientGeometry(source:THREE.BufferGeometry,a:number,b:number,c:number){
  const g=source.toNonIndexed();
  const p=g.getAttribute('position') as THREE.BufferAttribute;
  const colors:number[]=[];
  const ca=new THREE.Color(a),cb=new THREE.Color(b),cc=new THREE.Color(c);
  const box=new THREE.Box3().setFromBufferAttribute(p);
  const h=Math.max(.001,box.max.y-box.min.y);
  for(let i=0;i<p.count;i++){
    const t=(p.getY(i)-box.min.y)/h;
    const col=t<.5?ca.clone().lerp(cb,t*2):cb.clone().lerp(cc,(t-.5)*2);
    const shimmer=.88+Math.sin(i*1.71)*.12;
    colors.push(col.r*shimmer,col.g*shimmer,col.b*shimmer);
  }
  g.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  return g;
}

export function buildMicroSculpture(scene:THREE.Scene,kind:MicroBiome,glow:number,accent:number,ground:number):Runtime{
  const random=seeded(kind.length*9187+0x73ac);
  const palette=palettes[kind];
  const materials:THREE.Material[]=[];
  const geometries:THREE.BufferGeometry[]=[];
  const layers:Layer[]=[];
  const curves:THREE.Mesh[]=[];
  const group=new THREE.Group();scene.add(group);
  const mat=(emissive=0)=>{const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.3,metalness:.28,emissive,emissiveIntensity:.28});materials.push(m);return m;};
  const shapes:THREE.BufferGeometry[]=[];
  const raw:THREE.BufferGeometry[]=[
    new THREE.IcosahedronGeometry(1,2),
    new THREE.TetrahedronGeometry(1,2),
    new THREE.OctahedronGeometry(1,1),
    new THREE.SphereGeometry(1,12,9),
    new THREE.TorusGeometry(.72,.19,7,18),
  ];
  for(let i=0;i<raw.length;i++){const g=gradientGeometry(raw[i],palette[i%palette.length],palette[(i+2)%palette.length],palette[(i+4)%palette.length]);shapes.push(g);geometries.push(g);raw[i].dispose();}
  const materialsByShape=shapes.map((_,i)=>mat(i===0?glow:0));
  const dummy=new THREE.Object3D();
  const counts=[1450,1120,850];
  const speeds=[.66,.82,1.04];
  for(let layerIndex=0;layerIndex<3;layerIndex++){
    const count=counts[layerIndex];
    const shapeIndex=kind==='city'?([3,4,1][layerIndex]):kind==='forest'||kind==='garden'?([3,0,4][layerIndex]):kind==='ice'?([2,1,0][layerIndex]):kind==='lava'?([1,0,2][layerIndex]):kind==='ocean'?([3,4,0][layerIndex]):([0,2,3][layerIndex]);
    const mesh=new THREE.InstancedMesh(shapes[shapeIndex],materialsByShape[shapeIndex],count);
    mesh.frustumCulled=false;mesh.castShadow=layerIndex===0;mesh.receiveShadow=true;
    const z=new Float32Array(count),phase=new Float32Array(count);
    for(let i=0;i<count;i++){
      const side=random()<.5?-1:1;
      const x=side*(kind==='city'?18+random()*108:kind==='space'?19+random()*130:14+random()*96);
      const y=kind==='city'?1+random()*45:kind==='space'?-8+random()*68:kind==='ocean'?-3+random()*34:kind==='ice'?1+random()*36:kind==='lava'?0+random()*28:kind==='forest'||kind==='garden'?1+random()*28:kind==='desert'?-1+random()*22:random()*24;
      z[i]=-random()*310;phase[i]=random()*Math.PI*2;
      dummy.position.set(x,y,z[i]);
      dummy.rotation.set(random()*Math.PI,random()*Math.PI,random()*Math.PI);
      const base=layerIndex===0?(.22+random()*.62):layerIndex===1?(.1+random()*.36):(.045+random()*.16);
      const sx=base*(.45+random()*1.8);
      dummy.scale.set(sx,sx*(.35+random()*2.7),sx*(.35+random()*1.8));
      dummy.updateMatrix();mesh.setMatrixAt(i,dummy.matrix);
      const color=new THREE.Color(palette[Math.floor(random()*palette.length)]);
      color.lerp(new THREE.Color(glow),random()*.25);
      mesh.setColorAt(i,color);
    }
    mesh.instanceMatrix.needsUpdate=true;if(mesh.instanceColor)mesh.instanceColor.needsUpdate=true;
    group.add(mesh);layers.push({mesh,z,phase,speed:speeds[layerIndex]});
  }

  // Sweeping, multi-hued spline ribbons add curved silhouettes instead of blocky repeated props.
  const curveColors=palette.map(c=>new THREE.Color(c));
  for(let i=0;i<9;i++){
    const side=i%2===0?-1:1;
    const x=side*(24+random()*52),z=-48-i*34;
    const points:THREE.Vector3[]=[];
    const height=kind==='space'?12+random()*25:kind==='ocean'?5+random()*16:kind==='city'?8+random()*22:kind==='ice'?12+random()*24:kind==='lava'?7+random()*20:kind==='forest'||kind==='garden'?8+random()*20:kind==='desert'?4+random()*15:7+random()*18;
    for(let p=0;p<8;p++){
      const t=p/7;
      points.push(new THREE.Vector3(x+Math.sin(t*Math.PI*2+i)* (3+random()*2),height+Math.sin(t*Math.PI*2+i*.7)*4+(t-.5)*3,z-t*22));
    }
    const curve=new THREE.CatmullRomCurve3(points,false,'centripetal');
    const tube=new THREE.TubeGeometry(curve,112,.055+random()*.11,8,false);
    const pos=tube.getAttribute('position');const colors:number[]=[];
    for(let v=0;v<pos.count;v++){
      const t=(v/pos.count)*curveColors.length,index=Math.floor(t)%curveColors.length;
      const color=curveColors[index].clone().lerp(curveColors[(index+1)%curveColors.length],t-Math.floor(t));
      colors.push(color.r,color.g,color.b);
    }
    tube.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
    geometries.push(tube);
    const ribbon=new THREE.Mesh(tube,new THREE.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:.62,blending:THREE.AdditiveBlending,depthWrite:false,toneMapped:false}));
    ribbon.position.y=0;group.add(ribbon);curves.push(ribbon);
  }

  // Biome-specific micro-clusters: dense flecks, foliage, reef polyps, mineral shards and city glints.
  const clusterGeo=gradientGeometry(new THREE.SphereGeometry(1,7,5),palette[1],palette[3],palette[5]);geometries.push(clusterGeo);
  const clusterMat=mat(glow);
  const cluster=new THREE.InstancedMesh(clusterGeo,clusterMat,760);
  const clusterZ=new Float32Array(760),clusterPhase=new Float32Array(760);
  for(let i=0;i<760;i++){
    const side=random()<.5?-1:1;
    const x=side*(13+random()*84),y=(kind==='city'?2+random()*38:kind==='space'?random()*48:kind==='ocean'?random()*25:kind==='forest'||kind==='garden'?random()*22:kind==='ice'?random()*28:kind==='lava'?random()*23:random()*18);
    clusterZ[i]=-random()*300;clusterPhase[i]=random()*6.28;
    dummy.position.set(x,y,clusterZ[i]);dummy.rotation.set(random()*6,random()*6,random()*6);
    const s=.035+random()*.2;dummy.scale.set(s,s*(.4+random()*2),s);
    dummy.updateMatrix();cluster.setMatrixAt(i,dummy.matrix);
    cluster.setColorAt(i,new THREE.Color(palette[Math.floor(random()*palette.length)]));
  }
  cluster.instanceMatrix.needsUpdate=true;if(cluster.instanceColor)cluster.instanceColor.needsUpdate=true;group.add(cluster);

  const update=(time:number,dt:number,travel:number)=>{
    for(const layer of layers){
      for(let i=0;i<layer.z.length;i++){
        layer.z[i]+=travel*layer.speed;
        if(layer.z[i]>26)layer.z[i]-=320+random()*32;
        layer.mesh.getMatrixAt(i,dummy.matrix);dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
        dummy.position.z=layer.z[i];dummy.position.y+=Math.sin(time*1.1+layer.phase[i])*dt*.09;
        dummy.rotation.y+=dt*(.12+layer.phase[i]*.012);dummy.updateMatrix();layer.mesh.setMatrixAt(i,dummy.matrix);
      }
      layer.mesh.instanceMatrix.needsUpdate=true;
    }
    for(let i=0;i<clusterZ.length;i++){
      clusterZ[i]+=travel*.94;if(clusterZ[i]>25)clusterZ[i]-=320+random()*25;
      cluster.getMatrixAt(i,dummy.matrix);dummy.matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
      dummy.position.z=clusterZ[i];dummy.position.y+=Math.sin(time*1.8+clusterPhase[i])*dt*.16;
      dummy.updateMatrix();cluster.setMatrixAt(i,dummy.matrix);
    }
    cluster.instanceMatrix.needsUpdate=true;
    curves.forEach((r,i)=>{r.rotation.y=Math.sin(time*.22+i)*.08;r.position.y=Math.sin(time*.5+i)*.45;});
  };
  return {update,dispose:()=>{
    scene.remove(group);
    layers.forEach(l=>l.mesh.dispose());cluster.dispose();
    geometries.forEach(g=>g.dispose());materials.forEach(m=>m.dispose());
    curves.forEach(c=>(c.material as THREE.Material).dispose());
  }};
}
