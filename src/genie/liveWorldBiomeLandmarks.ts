import * as THREE from 'three';

type Biome='city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
type Runtime={update:(time:number,delta:number,travel:number)=>void;dispose:()=>void};

const seeded=(seed:number)=>()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};

export function buildBiomeLandmarks(
  scene:THREE.Scene,kind:Biome,glow:number,accent:number,ground:number
):Runtime{
  const random=seeded(kind.length*7919+0x51a7);
  const glowMat=new THREE.MeshStandardMaterial({color:glow,emissive:glow,emissiveIntensity:1.4,roughness:.28,metalness:.42});
  const accentMat=new THREE.MeshStandardMaterial({color:accent,emissive:accent,emissiveIntensity:.72,roughness:.34,metalness:.32});
  const darkMat=new THREE.MeshStandardMaterial({color:0x172333,roughness:.86,metalness:.18});
  const stoneMat=new THREE.MeshStandardMaterial({color:ground,roughness:.94,metalness:.04});
  const paleMat=new THREE.MeshStandardMaterial({color:kind==='ice'?0xc8f4ff:kind==='desert'?0xd6a078:0x9ab6bd,roughness:.72,metalness:.08});
  const waterMat=new THREE.MeshStandardMaterial({color:kind==='ocean'?0x087da1:0x238da2,roughness:.2,metalness:.55,transparent:true,opacity:.76});
  const rigs:THREE.Group[]=[];
  const spin:THREE.Object3D[]=[];
  const add=(side:number,z:number,scale:number)=>{
    const root=new THREE.Group();
    root.position.set(side*(18+random()*17),-0.45,z);
    root.scale.setScalar(scale);
    scene.add(root);rigs.push(root);
    const box=(w:number,h:number,d:number,x:number,y:number,zp:number,mat:THREE.Material,bevel=false)=>{
      const g=bevel?new THREE.BoxGeometry(w,h,d,2,2,2):new THREE.BoxGeometry(w,h,d);
      const m=new THREE.Mesh(g,mat);m.position.set(x,y,zp);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;
    };
    const cylinder=(rt:number,rb:number,h:number,x:number,y:number,zp:number,mat:THREE.Material,segments=12)=>{
      const m=new THREE.Mesh(new THREE.CylinderGeometry(rt,rb,h,segments,2),mat);
      m.position.set(x,y,zp);m.castShadow=true;m.receiveShadow=true;root.add(m);return m;
    };
    const sphere=(r:number,x:number,y:number,zp:number,mat:THREE.Material,detail=1)=>{
      const m=new THREE.Mesh(new THREE.IcosahedronGeometry(r,detail),mat);
      m.position.set(x,y,zp);m.castShadow=true;root.add(m);return m;
    };
    const torus=(r:number,t:number,x:number,y:number,zp:number,mat:THREE.Material)=>{
      const m=new THREE.Mesh(new THREE.TorusGeometry(r,t,8,48),mat);m.position.set(x,y,zp);root.add(m);return m;
    };

    if(kind==='city'){
      const floors=9+Math.floor(random()*13),height=floors*1.65;
      box(6,height,6,0,height/2,0,darkMat,true);
      box(6.18,.22,6.18,0,height*.72,0,accentMat);
      for(let f=0;f<floors;f++){
        const y=1+f*1.65;
        for(let side=-1;side<=1;side+=2){
          box(.055,1.05,.035,side*3.04,y,3.04,glowMat);
          box(.055,1.05,.035,side*3.04,y,-3.04,glowMat);
          box(5.5,.045,.04,0,y-.58,3.04,accentMat);
        }
      }
      const crown=cylinder(.2,.9,3,0,height+1,0,glowMat,8);
      const antenna=cylinder(.035,.09,5,0,height+4.5,0,paleMat,6);
      torus(3.5,.08,0,height*.78,0,glowMat).rotation.x=Math.PI/2;
      for(let k=0;k<3;k++)box(7.2-k*.9,.12,7.2-k*.9,0,height+k*.48,0,accentMat);
      const crane=box(.16,12,.16,4,height+4,-1,paleMat);crane.rotation.z=.08;
      box(7,.12,.16,4,height+9,-1,glowMat);
      for(let i=0;i<4;i++)box(.08,2,.08,2.8+i*.5,height+8,-1,accentMat);
    }else if(kind==='coast'){
      // A layered sea cliff with strata, sea cave, lighthouse and a curling wave crest.
      const cliff=sphere(7,0,4,0,stoneMat,2);cliff.scale.set(1.35,.95,.92);
      for(let i=0;i<5;i++){
        const ledge=box(13-i*.8,.34,5-i*.4,0,1.2+i*1.65,-.6,paleMat,true);
        ledge.rotation.z=(i%2?-.025:.035);
      }
      cylinder(.8,.8,11,4,7,-1,paleMat,12);
      cylinder(1.05,.82,1.2,4,12.5,-1,accentMat,12);
      const lamp=sphere(.42,4,13,-1,glowMat,2);
      const beacon=torus(1.1,.07,4,13,-1,glowMat);
      beacon.rotation.x=Math.PI/2;spin.push(beacon);
      for(let i=0;i<4;i++){
        const wave=torus(4+i*1.25,.12,-5,1.5+i*.22,2+i*.5,waterMat);
        wave.rotation.x=Math.PI/2;wave.scale.set(1.5,.65,1);spin.push(wave);
      }
      box(1.2,7,1.2,-5,4,1,darkMat);
    }else if(kind==='space'){
      const planet=sphere(7,0,13,0,paleMat,3);planet.scale.set(1.25,1,.9);
      const ring=torus(11,.28,0,13,0,glowMat);ring.rotation.set(.45,.2,.28);ring.scale.y=.42;spin.push(ring);
      const ring2=torus(13,.08,0,13,0,accentMat);ring2.rotation.copy(ring.rotation);ring2.scale.y=.42;spin.push(ring2);
      for(let i=0;i<5;i++){
        const arm=box(.3,.3,7,Math.cos(i*1.256)*7,13+Math.sin(i*1.256)*7,0,darkMat);arm.rotation.z=i*1.256;
        sphere(1.15,Math.cos(i*1.256)*11,13+Math.sin(i*1.256)*11,0,glowMat,1);
      }
      for(let i=0;i<9;i++){
        const rock=sphere(.6+random()*1.8,(random()-.5)*23,7+random()*17,(random()-.5)*13,stoneMat,1);
        rock.rotation.set(random()*3,random()*3,random()*3);
      }
      const satellite=box(3,.45,1,0,23,0,accentMat);box(8,.08,2,0,23,0,glowMat);
      const solar=box(10,.08,3,0,23,0,paleMat);solar.rotation.z=.08;
    }else if(kind==='forest'||kind==='garden'){
      const trunk=cylinder(1.4,2.1,19,0,9.5,0,darkMat,12);
      for(let i=0;i<7;i++){
        const root=cylinder(.12,1.3,7,Math.cos(i*.9)*2,1.2,Math.sin(i*.9)*2,stoneMat,7);
        root.rotation.z=Math.cos(i*.9)*.85;root.rotation.x=Math.sin(i*.9)*.7;
      }
      for(let i=0;i<8;i++){
        const branch=cylinder(.28,.65,7,Math.cos(i*.78)*3,12+i%3,Math.sin(i*.78)*3,stoneMat,8);
        branch.rotation.z=Math.cos(i*.78)*.72;branch.rotation.x=Math.sin(i*.78)*.7;
        const crown=sphere(4.1,Math.cos(i*.78)*4,15+i%3,Math.sin(i*.78)*4,kind==='garden'?paleMat:stoneMat,2);
        crown.scale.set(1.1,.78,1);
        if(kind==='garden'){
          const flower=torus(1.1,.24,Math.cos(i*.78)*4,18+i%3,Math.sin(i*.78)*4,accentMat);spin.push(flower);
          sphere(.45,Math.cos(i*.78)*4,18+i%3,Math.sin(i*.78)*4,glowMat,2);
        }
      }
      for(let i=0;i<6;i++){
        const mushroom=cylinder(.13,.2,1.4,(random()-.5)*12,1,(random()-.5)*9,glowMat,8);
        sphere(.8,mushroom.position.x,1.9,mushroom.position.z,accentMat,1);
      }
      if(kind==='garden'){
        for(let i=0;i<3;i++){const petal=sphere(1.5,(i-1)*2.3,22,0,accentMat,2);petal.scale.set(.65,2.1,.42);petal.rotation.z=(i-1)*.6;}
        cylinder(.7,.9,3,0,19,0,glowMat,10);
      }
    }else if(kind==='ice'){
      for(let i=0;i<5;i++){
        const peakHeight=16+random()*15;
        const peak=new THREE.Mesh(new THREE.ConeGeometry(2.4+random()*2,peakHeight,6,5),i%2?paleMat:stoneMat);
        peak.position.set((i-2)*3,8+random()*4,(random()-.5)*4);peak.castShadow=true;root.add(peak);
        const iceLine=box(.12,peakHeight*.72,.14,peak.position.x+.4,peak.position.y,peak.position.z+1,glowMat);
        iceLine.rotation.z=.18;
      }
      for(let i=0;i<12;i++){
        const crystal=new THREE.Mesh(new THREE.OctahedronGeometry(.8+random()*1.8,1),glowMat);
        crystal.position.set((random()-.5)*15,2+random()*9,(random()-.5)*8);crystal.scale.y=2.5;root.add(crystal);
      }
      const arch=torus(7,.65,0,10,0,paleMat);arch.scale.set(1.5,1,1);arch.rotation.x=Math.PI/2;
    }else if(kind==='lava'){
      for(let i=0;i<7;i++){
        const pillarHeight=18+random()*16;
        const pillar=cylinder(1.1+random()*1.5,2+random()*2,pillarHeight,(i-3)*3,9,0,darkMat,6);
        pillar.rotation.z=(random()-.5)*.16;
        const seam=box(.16,12,.18,pillar.position.x+.8,7,.9,glowMat);seam.rotation.z=.12;
        const cap=cylinder(1.7,2.1,.6,pillar.position.x,pillarHeight+8,0,stoneMat,6);
        for(let j=0;j<3;j++){
          const ember=sphere(.18+random()*.22,pillar.position.x+(random()-.5)*3,4+random()*15,(random()-.5)*3,accentMat,1);spin.push(ember);
        }
      }
      const lavafall=box(3,17,.18,0,8,-3,glowMat);lavafall.material=glowMat;
      for(let i=0;i<5;i++)box(3.2,.12,.24,0,2+i*3,-2.8,accentMat);
    }else if(kind==='ocean'){
      const coralBase=sphere(5,0,1,0,stoneMat,2);coralBase.scale.set(1.4,.6,1);
      for(let i=0;i<13;i++){
        const branch=cylinder(.16,.55,5+random()*6,(random()-.5)*8,3+random()*3,(random()-.5)*6,accentMat,7);
        branch.rotation.z=(random()-.5)*.8;branch.rotation.x=(random()-.5)*.7;
        sphere(.5,branch.position.x,branch.position.y+3,branch.position.z,glowMat,1);
      }
      for(let i=0;i<5;i++){
        const jelly=sphere(1.15,(i-2)*2.5,11+random()*8,0,paleMat,2);jelly.scale.set(1,.7,1);
        for(let t=0;t<5;t++){
          const tentacle=cylinder(.035,.07,3,(i-2)*2.5,8+random()*4,(t-2)*.22,glowMat,5);
          tentacle.rotation.z=(t-2)*.12;spin.push(tentacle);
        }
        spin.push(jelly);
      }
      for(let i=0;i<5;i++){const bubble=sphere(.22+random()*.3,(random()-.5)*14,random()*18,(random()-.5)*8,glowMat,2);spin.push(bubble);}
    }else if(kind==='desert'){
      const mesa=cylinder(8,10,17,0,8,0,stoneMat,7);mesa.scale.z=.8;
      for(let i=0;i<5;i++){
        const stratum=box(17-i*.8,.38,14-i*.7,0,2+i*2.6,0,paleMat,true);stratum.rotation.z=.015*i;
      }
      const arch=new THREE.Mesh(new THREE.TorusGeometry(5,.85,10,32,Math.PI),accentMat);
      arch.position.set(0,13,-1);arch.rotation.z=Math.PI;root.add(arch);
      for(let i=0;i<4;i++){
        const obelisk=new THREE.Mesh(new THREE.ConeGeometry(1.1,12+random()*10,4,2),darkMat);
        obelisk.position.set((i-1.5)*4,7,4);root.add(obelisk);
        torus(1.6,.08,obelisk.position.x,3,4,glowMat);
      }
      for(let i=0;i<6;i++){
        const dune=sphere(3,(random()-.5)*16,-1,(random()-.5)*12,paleMat,2);dune.scale.set(1.7,.35,1);
      }
    }
  };

  // Landmark groups alternate sides and distances, with three different scales to create parallax.
  for(let i=0;i<12;i++){
    const side=i%2===0?-1:1;
    add(side,-42-i*27,.72+(i%3)*.2);
  }
  const update=(time:number,delta:number,travel:number)=>{
    rigs.forEach((rig,i)=>{
      rig.position.z+=travel*(.62+(i%3)*.16);
      if(rig.position.z>34)rig.position.z=-330-i*9;
      rig.rotation.y=Math.sin(time*.18+i)*.018;
    });
    spin.forEach((object,i)=>{
      object.rotation.y+=delta*(.16+(i%4)*.035);
      if(kind==='ocean'||kind==='coast')object.position.y+=Math.sin(time*1.3+i)*delta*.12;
    });
  };
  return {update,dispose:()=>{
    rigs.forEach(r=>scene.remove(r));
    [glowMat,accentMat,darkMat,stoneMat,paleMat,waterMat].forEach(m=>m.dispose());
    rigs.forEach(r=>r.traverse(o=>{const m=o as THREE.Mesh;m.geometry?.dispose();}));
  }};
}
