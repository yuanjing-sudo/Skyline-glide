import {useCallback, useEffect, useRef, useState} from 'react';
import * as THREE from 'three';
import {buildBiomeEnvironment} from '../genie/liveWorldBiomeEngine';
import {buildCinematicTerrain} from '../genie/liveWorldCinematicRenderer';
import {buildBiomeDressing} from '../genie/liveWorldBiomeDressing';
import {buildCinematicAtmosphere} from '../genie/liveWorldCinematicAtmosphere';
import {buildBiomeLandmarks} from '../genie/liveWorldBiomeLandmarks';
import {buildMicroSculpture} from '../genie/liveWorldMicroSculpture';
import {buildBiomeRelief} from '../genie/liveWorldBiomeRelief';
import {buildBiomeDynamics} from '../genie/liveWorldBiomeDynamics';
import {buildBiomeTextureField} from '../genie/liveWorldTextureField';
import {buildLiveWorldWildlife} from '../genie/liveWorldWildlife';
import {LiveWorldAudio, type LiveWorldSoundEvent} from '../game/liveWorldAudio';
import {
  ArrowDown, ArrowLeft, ArrowRight, ArrowUp, Check, Compass,
  Gauge, Keyboard, Pause, Play, RotateCcw, Sparkles, Square,
  Timer, Trophy, Wind, Zap,
} from 'lucide-react';
import {LIVE_WORLD_PRESETS} from '../genie/liveWorldPresets';

interface GenieWorldViewProps {
  onBackToArcade: () => void;
}

type Palette = {
  sky: number; fog: number; road: number; trim: number; glow: number;
  accent: number; ground: number; landmark: 'city'|'coast'|'space'|'forest'|'ice'|'lava'|'garden'|'ocean'|'desert';
};

const PALETTES: Record<string, Palette> = {
  'neon-skyrail': {sky:0x07152b,fog:0x07152b,road:0x111d31,trim:0x16d9f5,glow:0x21d9ff,accent:0xff3fa4,ground:0x101b31,landmark:'city'},
  'sunset-coast': {sky:0xffa66f,fog:0xffb18a,road:0x263c49,trim:0xffe0a3,glow:0x5ff4ef,accent:0xffb54a,ground:0x168b9a,landmark:'coast'},
  orbital: {sky:0x080b25,fog:0x101438,road:0x171a38,trim:0x9c79ff,glow:0x7c5cff,accent:0x43e9ff,ground:0x11152d,landmark:'space'},
  overgrown: {sky:0x102d2b,fog:0x21443b,road:0x253d32,trim:0x8ee7a0,glow:0x69ef9a,accent:0xc3e86b,ground:0x1d4b36,landmark:'forest'},
  arctic: {sky:0x102b49,fog:0x5e9bb9,road:0x253e58,trim:0xb6f6ff,glow:0x78eaff,accent:0xd8aaff,ground:0x9bd6e8,landmark:'ice'},
  volcanic: {sky:0x260e18,fog:0x4b1b22,road:0x251b20,trim:0xff693d,glow:0xff9b32,accent:0xff3b24,ground:0x391b1a,landmark:'lava'},
  'sky-garden': {sky:0x80b9d4,fog:0xa9d8d7,road:0x263c43,trim:0xd6ffac,glow:0x9effc3,accent:0xffd2fa,ground:0x5b9d85,landmark:'garden'},
  undersea: {sky:0x042b50,fog:0x075078,road:0x123c55,trim:0x6cf4ff,glow:0x4deaff,accent:0xff83d6,ground:0x07516a,landmark:'ocean'},
  desert: {sky:0x4b2b46,fog:0xb66b58,road:0x392c37,trim:0xffc16b,glow:0xffd36e,accent:0xff7d58,ground:0xb96d48,landmark:'desert'},
};

const clamp=(v:number,min:number,max:number)=>Math.max(min,Math.min(max,v));
const laneX=(lane:number)=> (lane-1)*4.25;

function makeMaterial(color:number, emissive=0x000000, roughness=0.72, metalness=0.18) {
  return new THREE.MeshStandardMaterial({color,emissive,emissiveIntensity:emissive?0.65:0,roughness,metalness});
}

function buildWorld(host:HTMLDivElement, presetId:string, callbacks:{
  onStats:(distance:number,score:number,speed:number,shards:number)=>void;
  onEnd:()=>void;
  onAudio:(event:LiveWorldSoundEvent)=>void;
  onMotion:(speed:number,boosting:boolean)=>void;
}) {
  const palette=PALETTES[presetId] ?? PALETTES['neon-skyrail'];
  const scene=new THREE.Scene();
  scene.background=new THREE.Color(palette.sky);
  scene.fog=new THREE.Fog(palette.fog,58,320);
  const camera=new THREE.PerspectiveCamera(56,1,0.1,900);
  camera.position.set(0,6.6,12.4);
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.domElement.style.width='100%';
  renderer.domElement.style.height='100%';
  renderer.domElement.style.display='block';
  renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,1.85));
  renderer.sortObjects=true;
  renderer.shadowMap.enabled=true;
  renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure=1.12;
  host.appendChild(renderer.domElement);

  scene.add(new THREE.HemisphereLight(0xc7eaff,0x263047,1.45));
  const cinematicFill=new THREE.DirectionalLight(palette.glow,1.15);cinematicFill.position.set(18,10,-24);scene.add(cinematicFill);
  const rimLight=new THREE.DirectionalLight(palette.accent,1.35);rimLight.position.set(-16,8,18);scene.add(rimLight);
  const sun=new THREE.DirectionalLight(0xffffff,2.5);
  sun.position.set(-12,24,10); sun.castShadow=true; sun.shadow.mapSize.set(2048,2048); sun.shadow.camera.left=-42;sun.shadow.camera.right=42;sun.shadow.camera.top=42;sun.shadow.camera.bottom=-42;sun.shadow.bias=-0.00018;sun.shadow.radius=4;scene.add(sun);
  const glowLight=new THREE.PointLight(palette.glow,30,65); glowLight.position.set(0,9,-30); scene.add(glowLight);
  const biomeEnvironment=buildBiomeEnvironment(scene,palette.landmark,palette.glow,palette.accent,palette.ground);

  const matRoad=makeMaterial(palette.road,0x080b13);
  const matTrim=makeMaterial(palette.trim,palette.trim);
  const matGround=makeMaterial(palette.ground);
  const matGlow=makeMaterial(palette.glow,palette.glow,0.28);
  const matAccent=makeMaterial(palette.accent,palette.accent,0.3);
  const matDark=makeMaterial(0x101827);
  const road=new THREE.Mesh(new THREE.BoxGeometry(14,0.45,240),matRoad);
  road.position.set(0,-0.35,-80); road.receiveShadow=true; scene.add(road);
  const ground=new THREE.Mesh(new THREE.PlaneGeometry(700,700),matGround);
  ground.rotation.x=-Math.PI/2; ground.position.set(0,-0.62,-100); ground.receiveShadow=true; scene.add(ground);
  const biomeTextures=buildBiomeTextureField(scene,palette.landmark,palette.glow,palette.accent);
  const cinematicTerrain=buildCinematicTerrain(scene,palette.glow,palette.ground,palette.accent,palette.fog);
  const biomeDressing=buildBiomeDressing(scene,palette.landmark,palette.glow,palette.accent,palette.ground);
  const cinematicAtmosphere=buildCinematicAtmosphere(scene,palette.landmark,palette.sky,palette.fog,palette.glow,palette.accent);
  const biomeLandmarks=buildBiomeLandmarks(scene,palette.landmark,palette.glow,palette.accent,palette.ground);
  const microSculpture=buildMicroSculpture(scene,palette.landmark,palette.glow,palette.accent,palette.ground);
  const biomeRelief=buildBiomeRelief(scene,palette.landmark,palette.glow,palette.accent,palette.ground);
  const biomeDynamics=buildBiomeDynamics(scene,palette.landmark,palette.glow,palette.accent,palette.ground,()=>callbacks.onAudio('thunder'));
  const biomeWildlife=buildLiveWorldWildlife(scene,palette.landmark);

  // Repeating lane guides and luminous edge rails.
  const moving:THREE.Object3D[]=[];
  for(let i=0;i<44;i++){
    const z=-i*5.2;
    for(const x of [-2.12,2.12]){
      const dash=new THREE.Mesh(new THREE.BoxGeometry(0.075,0.035,2.15),matTrim);
      dash.position.set(x,-0.09,z); scene.add(dash); moving.push(dash);
    }
  }
  for(const x of [-6.9,6.9]){
    const rail=new THREE.Mesh(new THREE.BoxGeometry(0.22,0.42,240),matTrim);
    rail.position.set(x,-0.04,-80); scene.add(rail);
  }

  // Cinematic route kit: layered deck, structural ribs, light channels and repeating portal gates.
  const deckEdgeMat=makeMaterial(0x25384d,0x071522,0.38,0.72);
  const deckLightMat=makeMaterial(palette.glow,palette.glow,0.24,0.5);
  const deckDarkMat=makeMaterial(0x080f1d,0x02060b,0.82,0.25);
  for(const side of [-1,1]){
    const shoulder=new THREE.Mesh(new THREE.BoxGeometry(1.05,.22,240),deckEdgeMat);
    shoulder.position.set(side*6.35,-.08,-80);scene.add(shoulder);
    const lightChannel=new THREE.Mesh(new THREE.BoxGeometry(.09,.06,240),deckLightMat);
    lightChannel.position.set(side*5.82,.02,-80);scene.add(lightChannel);
    for(let i=0;i<18;i++){
      const rib=new THREE.Mesh(new THREE.BoxGeometry(.16,.16,1.15),deckEdgeMat);
      rib.position.set(side*6.15,-.48,-i*13.2-3);scene.add(rib);moving.push(rib);
    }
    for(let i=0;i<12;i++){
      const pylon=new THREE.Group();pylon.position.set(side*8.2,0,-i*21-14);
      const leg=new THREE.Mesh(new THREE.CylinderGeometry(.12,.28,7,8),deckEdgeMat);
      leg.position.y=-2.7;pylon.add(leg);
      const cap=new THREE.Mesh(new THREE.OctahedronGeometry(.42,1),deckLightMat);
      cap.position.y=.9;pylon.add(cap);scene.add(pylon);moving.push(pylon);
    }
  }
  for(let i=0;i<10;i++){
    const gate=new THREE.Group();gate.position.set(0,0,-i*24-10);
    const arch=new THREE.Mesh(new THREE.TorusGeometry(7.25,.16,10,64,Math.PI),matTrim);
    arch.position.y=1.2;arch.rotation.z=Math.PI;gate.add(arch);
    const left=new THREE.Mesh(new THREE.BoxGeometry(.32,4.2,.42),deckEdgeMat);left.position.set(-7.1,1.8,0);gate.add(left);
    const right=left.clone();right.position.x=7.1;gate.add(right);
    const header=new THREE.Mesh(new THREE.BoxGeometry(8.5,.24,.65),deckLightMat);header.position.y=4.0;gate.add(header);
    for(let side=-1;side<=1;side+=2){
      const lamp=new THREE.Mesh(new THREE.SphereGeometry(.24,12,10),matAccent);
      lamp.position.set(side*6.8,3.9,.35);gate.add(lamp);
    }
    scene.add(gate);moving.push(gate);
  }
  // Fine lane inlays and reflective centre spine.
  for(let i=0;i<40;i++){
    const z=-i*6-2;
    const spine=new THREE.Mesh(new THREE.BoxGeometry(.035,.025,2.2),deckLightMat);
    spine.position.set(0,-.105,z);scene.add(spine);moving.push(spine);
    for(const x of [-4.25,4.25]){
      const marker=new THREE.Mesh(new THREE.BoxGeometry(.055,.025,1.1),matAccent);
      marker.position.set(x,-.105,z);scene.add(marker);moving.push(marker);
    }
  }

  // Horizon scenery: distinct silhouettes make each biome immediately recognisable.
  const scenery:THREE.Group[]=[];
  const addScenery=(side:number,z:number)=>{
    const group=new THREE.Group(); group.position.set(side*(12+Math.random()*18),0,z);
    const h=4+Math.random()*15;
    if(palette.landmark==='city'){
      const building=new THREE.Mesh(new THREE.BoxGeometry(4+Math.random()*4,h,4+Math.random()*4),matDark);
      building.position.y=h/2-0.5; group.add(building);
      const windows=new THREE.Mesh(new THREE.BoxGeometry(4.1,h*0.72,0.08),matGlow);
      windows.position.set(0,h*0.48,2.03); group.add(windows);
      const antenna=new THREE.Mesh(new THREE.CylinderGeometry(0.04,0.08,2,6),matAccent); antenna.position.y=h+0.5; group.add(antenna);
    } else if(palette.landmark==='forest'||palette.landmark==='garden'){
      const trunk=new THREE.Mesh(new THREE.CylinderGeometry(0.35,0.6,4,7),matDark); trunk.position.y=2; group.add(trunk);
      for(let j=0;j<3;j++){const crown=new THREE.Mesh(new THREE.IcosahedronGeometry(2.4-j*0.35,1),j%2?matGlow:matGround);crown.position.set((Math.random()-.5)*1.4,4.2+j*1.3,0);group.add(crown);}
      if(palette.landmark==='garden'){const flower=new THREE.Mesh(new THREE.TorusGeometry(1.1,0.18,8,18),matAccent);flower.position.y=7;group.add(flower);}
    } else if(palette.landmark==='ice'||palette.landmark==='desert'||palette.landmark==='lava'){
      const peak=new THREE.Mesh(new THREE.ConeGeometry(3+Math.random()*4,h+5,5),palette.landmark==='ice'?matGlow:palette.landmark==='lava'?matAccent:matGround);
      peak.position.y=(h+5)/2-1; group.add(peak);
    } else if(palette.landmark==='space'){
      const station=new THREE.Mesh(new THREE.TorusGeometry(3,0.32,8,32),matGlow);station.rotation.x=Math.PI/2;station.position.y=7+Math.random()*12;group.add(station);
      const core=new THREE.Mesh(new THREE.SphereGeometry(1.3,16,12),matAccent);core.position.y=station.position.y;group.add(core);
    } else {
      const rock=new THREE.Mesh(new THREE.IcosahedronGeometry(3+Math.random()*3,1),matGround);rock.position.y=1;group.add(rock);
      const orb=new THREE.Mesh(new THREE.SphereGeometry(0.7,12,12),matAccent);orb.position.set(1.8,3,0);group.add(orb);
    }
    scene.add(group); scenery.push(group);
  };
  for(let i=0;i<24;i++){addScenery(i%2===0?-1:1,-i*12-15);}

  // Hoverboard and rider.
  const rider=new THREE.Group(); rider.position.set(0,0.2,2.1); scene.add(rider);
  // Sculpted anti-gravity board: layered carbon shell, ceramic deck, side fins and ion engines.
  const boardShell=new THREE.Mesh(new THREE.CylinderGeometry(.72,.98,3.35,8,1),makeMaterial(0x101b2c,0x071522,.24,.88));
  boardShell.rotation.x=Math.PI/2;boardShell.scale.set(1,.18,1);boardShell.position.y=.43;boardShell.castShadow=true;rider.add(boardShell);
  const board=new THREE.Mesh(new THREE.BoxGeometry(1.92,.2,3.0),makeMaterial(0x24364d,palette.glow,.22,.78));
  board.position.y=.52;board.castShadow=true;rider.add(board);
  const nose=new THREE.Mesh(new THREE.ConeGeometry(.96,.9,4),makeMaterial(0x40566f,palette.glow,.2,.8));
  nose.rotation.x=-Math.PI/2;nose.position.set(0,.5,-1.68);rider.add(nose);
  const deckGlow=new THREE.Mesh(new THREE.BoxGeometry(1.72,.045,2.7),matGlow);deckGlow.position.y=.64;rider.add(deckGlow);
  const deckStripe=new THREE.Mesh(new THREE.BoxGeometry(.12,.055,2.85),matAccent);deckStripe.position.set(0,.68,0);rider.add(deckStripe);
  for(const x of [-.86,.86]){
    const rail=new THREE.Mesh(new THREE.BoxGeometry(.11,.16,2.65),deckLightMat);rail.position.set(x,.56,0);rider.add(rail);
    const fin=new THREE.Mesh(new THREE.BoxGeometry(.12,.38,.68),deckEdgeMat);fin.position.set(x,.28,.9);fin.rotation.z=x*.12;rider.add(fin);
    const thruster=new THREE.Group();thruster.position.set(x,.32,.92);rider.add(thruster);
    const nozzle=new THREE.Mesh(new THREE.CylinderGeometry(.24,.32,.42,20),makeMaterial(0x0a1423,palette.glow,.2,.85));nozzle.rotation.z=Math.PI/2;thruster.add(nozzle);
    const turbine=new THREE.Mesh(new THREE.TorusGeometry(.23,.055,8,24),matAccent);turbine.rotation.y=Math.PI/2;turbine.position.x=x<0?-.22:.22;thruster.add(turbine);
    const core=new THREE.Mesh(new THREE.SphereGeometry(.13,16,12),matGlow);core.position.x=x<0?-.25:.25;thruster.add(core);
  }
  const suit=makeMaterial(0x17263c,0x06182a,.48,.42), suitLight=makeMaterial(0x6f91b4,0x102b42,.42,.45);
  const body=new THREE.Mesh(new THREE.CapsuleGeometry(.38,.92,7,14),suit);body.position.set(0,1.52,.1);body.castShadow=true;rider.add(body);
  const chest=new THREE.Mesh(new THREE.BoxGeometry(.62,.55,.32),suitLight);chest.position.set(0,1.72,-.13);chest.rotation.x=-.12;rider.add(chest);
  const harness=new THREE.Mesh(new THREE.BoxGeometry(.68,.09,.36),matAccent);harness.position.set(0,1.82,-.31);rider.add(harness);
  const pack=new THREE.Mesh(new THREE.BoxGeometry(.62,.8,.3),makeMaterial(0x101c2d,0x061421,.55,.55));pack.position.set(0,1.55,.43);rider.add(pack);
  const head=new THREE.Mesh(new THREE.SphereGeometry(.34,24,18),makeMaterial(0x17283d,0x061421,.2,.6));head.position.set(0,2.42,.02);rider.add(head);
  const helmet=new THREE.Mesh(new THREE.SphereGeometry(.4,24,18),makeMaterial(0x304a66,palette.glow,.18,.7));helmet.position.set(0,2.49,.02);rider.add(helmet);
  const visor=new THREE.Mesh(new THREE.SphereGeometry(.34,24,16,0,Math.PI*2,.28,1.05),makeMaterial(0x071c31,palette.glow,.12,.8));
  visor.scale.set(1.04,.62,.55);visor.position.set(0,2.48,-.27);rider.add(visor);
  const armMat=makeMaterial(0x314d6a,0x071b2c,.42,.55);
  for(const x of [-.55,.55]){
    const shoulder=new THREE.Mesh(new THREE.SphereGeometry(.22,16,12),suitLight);shoulder.position.set(x,1.93,.02);rider.add(shoulder);
    const arm=new THREE.Mesh(new THREE.CapsuleGeometry(.14,.72,6,10),armMat);arm.position.set(x*1.12,1.55,-.08);arm.rotation.z=x<0?-.48:.48;arm.rotation.x=-.12;rider.add(arm);
    const glove=new THREE.Mesh(new THREE.SphereGeometry(.16,12,10),makeMaterial(0x0b1726));glove.position.set(x*1.55,1.2,-.15);rider.add(glove);
  }
  for(const x of [-.22,.22]){
    const leg=new THREE.Mesh(new THREE.CapsuleGeometry(.16,.52,5,9),suit);leg.position.set(x,.96,.22);leg.rotation.x=-.22;rider.add(leg);
    const boot=new THREE.Mesh(new THREE.BoxGeometry(.28,.18,.46),suitLight);boot.position.set(x,.72,-.02);rider.add(boot);
  }
  const engineTrailMat=new THREE.MeshBasicMaterial({color:palette.glow,transparent:true,opacity:.24,depthWrite:false});
  for(const x of [-.86,.86]){
    const trail=new THREE.Mesh(new THREE.ConeGeometry(.22,2.8,16,1,true),engineTrailMat);
    trail.rotation.x=Math.PI/2;trail.position.set(x,.32,2.25);rider.add(trail);
  }

  // Obstacles and collectibles recycle forever, so the route has no end.
  type Item={mesh:THREE.Group;kind:'barrier'|'shard'|'ring';lane:number;z:number;active:boolean};
  const items:Item[]=[];
  const spawnItem=(z:number)=>{
    const lane=Math.floor(Math.random()*3); const roll=Math.random();
    const kind:Item['kind']=roll<0.48?'barrier':roll<0.78?'shard':'ring';
    const group=new THREE.Group();group.position.set(laneX(lane),0,z);
    if(kind==='barrier'){
      const block=new THREE.Mesh(new THREE.BoxGeometry(2.25,1.9,0.85),makeMaterial(0x252e43,palette.accent));
      block.position.y=0.65;block.castShadow=true;group.add(block);
      const stripe=new THREE.Mesh(new THREE.BoxGeometry(2.3,0.16,0.9),matAccent);stripe.position.y=1.2;group.add(stripe);
      const warning=new THREE.Mesh(new THREE.TorusGeometry(1.3,0.07,8,24),matAccent);warning.position.y=1.15;group.add(warning);
    } else if(kind==='shard'){
      const shard=new THREE.Mesh(new THREE.OctahedronGeometry(0.68,0),matGlow);shard.position.y=1.65;shard.rotation.set(0.3,0.4,0.2);group.add(shard);
      const halo=new THREE.Mesh(new THREE.TorusGeometry(0.95,0.035,6,24),matTrim);halo.position.y=1.65;group.add(halo);
    } else {
      const ring=new THREE.Mesh(new THREE.TorusGeometry(1.25,0.14,10,32),matAccent);ring.position.y=2.0;group.add(ring);
      const core=new THREE.Mesh(new THREE.SphereGeometry(0.28,12,12),matGlow);core.position.y=2;group.add(core);
    }
    scene.add(group);items.push({mesh:group,kind,lane,z,active:true});
  };
  for(let i=0;i<25;i++)spawnItem(-28-i*8.2);

  const keys=new Set<string>();
  let targetLane=1, playerX=0, jumpVelocity=0, jumpHeight=0, boost=0, trick=0, pulse=0;
  let distance=0,score=0,shards=0,speed=29,elapsed=0,lastHud=0,gameOver=false,paused=false;
  let frame=0;
  const clock=new THREE.Clock();
  const resize=()=>{const w=host.clientWidth||window.innerWidth,h=host.clientHeight||window.innerHeight;camera.aspect=w/h;camera.updateProjectionMatrix();renderer.setSize(w,h,false);};
  resize();window.addEventListener('resize',resize);
  const onDown=(e:KeyboardEvent)=>{if(['ArrowUp','ArrowDown','ArrowLeft','ArrowRight','Space'].includes(e.code))e.preventDefault();keys.add(e.code);};
  const onUp=(e:KeyboardEvent)=>keys.delete(e.code);
  window.addEventListener('keydown',onDown);window.addEventListener('keyup',onUp);
  const resetItem=(item:Item,z:number)=>{item.z=z;item.lane=Math.floor(Math.random()*3);item.mesh.position.set(laneX(item.lane),0,z);item.active=true;};
  const animate=()=>{
    frame=requestAnimationFrame(animate);
    const dt=Math.min(clock.getDelta(),0.04);
    if(paused||gameOver){renderer.render(scene,camera);return;}
    elapsed+=dt;distance+=speed*dt/3.6;speed=boost>0?Math.min(150,105):Math.min(112,76+distance*0.08);
    if(keys.has('ArrowLeft')||keys.has('KeyA'))targetLane=Math.max(0,targetLane-1),keys.delete('ArrowLeft'),keys.delete('KeyA');
    if(keys.has('ArrowRight')||keys.has('KeyD'))targetLane=Math.min(2,targetLane+1),keys.delete('ArrowRight'),keys.delete('KeyD');
    if((keys.has('Space')||keys.has('ArrowUp')||keys.has('KeyW'))&&jumpHeight<=0.02){jumpVelocity=9.6;callbacks.onAudio('jump');keys.delete('Space');keys.delete('ArrowUp');keys.delete('KeyW');}
    if(keys.has('KeyE')&&boost<=0){boost=2.2;callbacks.onAudio('boost');keys.delete('KeyE');}
    if(keys.has('KeyQ')&&trick<=0){trick=1.1;callbacks.onAudio('trick');keys.delete('KeyQ');}
    if(keys.has('KeyR')&&pulse<=0){pulse=0.8;callbacks.onAudio('pulse');keys.delete('KeyR');}
    boost=Math.max(0,boost-dt);trick=Math.max(0,trick-dt);pulse=Math.max(0,pulse-dt);
    playerX=THREE.MathUtils.damp(playerX,laneX(targetLane),8,dt);
    jumpVelocity-=22*dt;jumpHeight=Math.max(0,jumpHeight+jumpVelocity*dt);if(jumpHeight===0)jumpVelocity=0;
    rider.position.x=playerX;rider.position.y=0.2+jumpHeight;
    rider.rotation.z=THREE.MathUtils.damp(rider.rotation.z,(laneX(targetLane)-playerX)*0.045,7,dt);
    rider.rotation.y=trick>0?(1.1-trick)*Math.PI*2:THREE.MathUtils.damp(rider.rotation.y,0,5,dt);
    rider.position.y+=Math.sin(elapsed*7)*0.035;
    if(boost>0)deckGlow.scale.set(1+Math.random()*0.16,1,1+Math.random()*0.4);else deckGlow.scale.set(1,1,1);
    glowLight.intensity=pulse>0?65:30;
    const travel=speed*dt*0.34;
    biomeEnvironment.update(elapsed,dt,travel);
    cinematicTerrain.update(elapsed,dt);
    biomeDressing.update(elapsed,dt,travel);
    cinematicAtmosphere.update(elapsed,dt,travel);
    biomeLandmarks.update(elapsed,dt,travel);
    microSculpture.update(elapsed,dt,travel);
    biomeRelief.update(elapsed,dt,travel);
    biomeDynamics.update(elapsed,dt,travel);
    biomeWildlife.update(elapsed,dt,travel);
    biomeTextures.update(elapsed,travel);
    callbacks.onMotion(speed,boost>0);
    for(const dash of moving){dash.position.z+=travel;if(dash.position.z>12)dash.position.z-=229;}
    for(const group of scenery){group.position.z+=travel*0.8;if(group.position.z>22)group.position.z=-260-Math.random()*45;}
    for(const item of items){
      item.z+=travel;item.mesh.position.z=item.z;
      if(item.kind!=='barrier'){item.mesh.rotation.y+=dt*2.3;item.mesh.position.y=item.kind==='shard'?1.65+Math.sin(elapsed*3+item.z)*0.2:0;}
      if(item.active&&Math.abs(item.z-2.1)<1.45&&Math.abs(item.mesh.position.x-playerX)<1.45){
        if(item.kind==='barrier'&&jumpHeight<1.0){gameOver=true;callbacks.onAudio('crash');callbacks.onEnd();} 
        else if(item.kind!=='barrier'){item.active=false;item.mesh.visible=false;callbacks.onAudio('collect');shards++;score+=item.kind==='ring'?250:100;}
      }
      if(item.z>13){resetItem(item,-180-Math.random()*65);item.mesh.visible=true;}
    }
    camera.position.x=THREE.MathUtils.damp(camera.position.x,playerX*0.24,2.5,dt);
    camera.position.y=6.6+jumpHeight*0.18;camera.lookAt(playerX*0.16,1.45,-17);
    score+=Math.floor(speed*dt*0.35);
    if(elapsed-lastHud>0.16){callbacks.onStats(Math.floor(distance),score,Math.round(speed),shards);lastHud=elapsed;}
    renderer.render(scene,camera);
  };
  animate();
  return {
    pause:(value:boolean)=>{paused=value;clock.getDelta();},
    dispose:()=>{cancelAnimationFrame(frame);window.removeEventListener('resize',resize);window.removeEventListener('keydown',onDown);window.removeEventListener('keyup',onUp);biomeEnvironment.dispose();cinematicTerrain.dispose();biomeDressing.dispose();cinematicAtmosphere.dispose();biomeLandmarks.dispose();microSculpture.dispose();biomeRelief.dispose();biomeDynamics.dispose();biomeWildlife.dispose();biomeTextures.dispose();deckEdgeMat.dispose();deckLightMat.dispose();deckDarkMat.dispose();renderer.dispose();scene.traverse(o=>{const m=o as THREE.Mesh;if(m.geometry)m.geometry.dispose();if(m.material){const materials=Array.isArray(m.material)?m.material:[m.material];materials.forEach(v=>v.dispose());}});if(renderer.domElement.parentElement===host)host.removeChild(renderer.domElement);},
  };
}

export function GenieWorldView({onBackToArcade}:GenieWorldViewProps) {
  const mountRef=useRef<HTMLDivElement|null>(null);
  const audioRef=useRef<LiveWorldAudio|null>(null);
  const engineRef=useRef<ReturnType<typeof buildWorld>|null>(null);
  const [selectedPreset,setSelectedPreset]=useState(LIVE_WORLD_PRESETS[0].id);
  const [running,setRunning]=useState(false);
  const [runId,setRunId]=useState(0);
  const [paused,setPaused]=useState(false);
  const [ended,setEnded]=useState(false);
  const [distance,setDistance]=useState(0);
  const [score,setScore]=useState(0);
  const [speed,setSpeed]=useState(0);
  const [shards,setShards]=useState(0);
  const [showControls,setShowControls]=useState(false);
  const [best,setBest]=useState(()=>Number(localStorage.getItem('skyline-live-best')||0));
  const activePreset=LIVE_WORLD_PRESETS.find(p=>p.id===selectedPreset)??LIVE_WORLD_PRESETS[0];

  useEffect(()=>{
    if(!running||!mountRef.current)return;
    const engine=buildWorld(mountRef.current,selectedPreset,{onStats:(d,s,v,c)=>{setDistance(d);setScore(s);setSpeed(v);setShards(c);},onEnd:()=>setEnded(true),onAudio:(event)=>audioRef.current?.play(event),onMotion:(v,b)=>audioRef.current?.setMotion(v,b)});
    engineRef.current=engine;engine.pause(paused);
    return()=>{engine.dispose();engineRef.current=null;};
  },[running,selectedPreset,runId]);
  useEffect(()=>{engineRef.current?.pause(paused);},[paused,running]);
  useEffect(()=>{if(ended&&score>best){setBest(score);localStorage.setItem('skyline-live-best',String(score));}},[ended,score,best]);

  const launch=()=>{audioRef.current??=new LiveWorldAudio();audioRef.current.start(activePreset.id);setRunId(v=>v+1);setDistance(0);setScore(0);setSpeed(0);setShards(0);setEnded(false);setPaused(false);setRunning(true);};
  const exit=()=>{audioRef.current?.stop();setRunning(false);setPaused(false);setEnded(false);onBackToArcade();};
  const touch=(code:string,down:boolean)=>{const event=new KeyboardEvent(down?'keydown':'keyup',{code,bubbles:true});window.dispatchEvent(event);};

  return <main className="relative h-full min-h-[560px] w-full overflow-hidden bg-[#050812] text-white">
    <div ref={mountRef} className={running?'absolute inset-0':'hidden'} />
    {!running&&<div className="absolute inset-0 overflow-y-auto bg-[radial-gradient(ellipse_at_70%_15%,rgba(8,145,178,.2),transparent_42%),linear-gradient(145deg,#081426,#050812_72%)]">
      <section className="mx-auto my-6 grid w-[min(1160px,calc(100%-32px))] overflow-hidden rounded-[28px] border border-cyan-300/20 bg-[#08101f]/90 shadow-2xl lg:grid-cols-[1.1fr_.9fr]">
        <div className="p-6 sm:p-9">
          <div className="mb-6 flex items-center gap-3"><div className="flex h-11 w-11 items-center justify-center rounded-2xl border border-cyan-300/30 bg-cyan-400/10 text-cyan-200"><Sparkles className="h-5 w-5"/></div><div><div className="text-[10px] font-bold uppercase tracking-[.28em] text-cyan-300/80">Skyline Glide / Live Worlds</div><h1 className="text-2xl font-black sm:text-3xl">Your world. Your rules.</h1></div></div>
          <p className="max-w-xl text-sm leading-6 text-slate-300">Ride an endless, procedurally generated 3D world. No cloud session, external server or API key required — everything runs directly in your browser.</p>
          <div className="mt-7 flex items-center justify-between"><span className="text-[11px] font-bold uppercase tracking-[.2em] text-slate-400">Choose your universe</span><span className="rounded-full border border-white/10 bg-white/5 px-3 py-1 text-[10px] text-slate-400">{LIVE_WORLD_PRESETS.length} environments</span></div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3">
            {LIVE_WORLD_PRESETS.map((preset,index)=>{const selected=preset.id===selectedPreset;const colors=['from-cyan-400/25 to-blue-600/5','from-amber-400/25 to-orange-600/5','from-violet-400/25 to-indigo-600/5','from-emerald-400/25 to-green-600/5','from-sky-400/25 to-blue-600/5','from-rose-400/25 to-red-600/5'];return <button key={preset.id} onClick={()=>setSelectedPreset(preset.id)} className={`relative min-h-[94px] overflow-hidden rounded-2xl border p-3 text-left transition ${selected?'border-cyan-300/70 bg-cyan-300/10 ring-1 ring-cyan-300/20':'border-white/10 bg-white/[.035] hover:border-white/25'}`}><div className={`absolute inset-0 bg-gradient-to-br ${colors[index%colors.length]}`}/><div className="relative flex h-full flex-col justify-between"><div className="flex justify-between"><span className="text-[9px] font-bold tracking-[.2em] text-slate-400">WORLD 0{index+1}</span>{selected&&<Check className="h-4 w-4 text-cyan-200"/>}</div><div><div className="text-sm font-extrabold">{preset.name}</div><div className="mt-1 text-[10px] text-slate-400">{preset.subtitle}</div></div></div></button>;})}
          </div>
          <div className="mt-7 flex flex-wrap gap-3"><button onClick={onBackToArcade} className="rounded-xl border border-white/10 px-4 py-3 text-xs font-bold text-slate-300 hover:bg-white/10">Back to 3D Arcade</button><button onClick={launch} className="inline-flex flex-1 items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-cyan-300 to-sky-400 px-5 py-3 text-xs font-black uppercase tracking-widest text-slate-950 shadow-lg hover:brightness-110 sm:flex-none"><Play className="h-4 w-4 fill-current"/> Launch {activePreset.name}</button></div>
          <div className="mt-4 flex flex-wrap gap-4 text-[10px] text-slate-500"><span className="inline-flex items-center gap-1"><Wind className="h-3 w-3"/> Endless generated track</span><span className="inline-flex items-center gap-1"><Gauge className="h-3 w-3"/> Local 3D simulation</span><span className="inline-flex items-center gap-1"><Trophy className="h-3 w-3"/> Best: {best.toLocaleString()}</span></div>
        </div>
        <aside className="hidden border-l border-white/10 bg-[radial-gradient(ellipse_at_50%_40%,rgba(8,145,178,.22),transparent_60%)] p-9 lg:flex lg:flex-col lg:justify-between"><div><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-[.25em] text-cyan-200/70"><Compass className="h-4 w-4"/> Local world engine</div><h2 className="mt-5 text-4xl font-black leading-tight">A new horizon every ride.</h2><p className="mt-4 text-sm leading-6 text-slate-400">Three-dimensional scenery, endless track recycling, lane-based steering, jumps, boost, collectibles and collision detection.</p></div><div className="rounded-2xl border border-white/10 bg-black/20 p-4"><div className="flex items-center gap-2 text-[10px] font-bold uppercase tracking-widest text-slate-400"><Keyboard className="h-4 w-4"/> Controls</div><div className="mt-3 flex gap-2">{['W','A','S','D'].map(k=><span key={k} className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/15 bg-white/5 font-mono text-xs">{k}</span>)}</div><p className="mt-2 text-[10px] text-slate-500">SPACE jump · E boost · Q trick · R pulse</p></div></aside>
      </section>
    </div>}
    {running&&<><div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between p-3 sm:p-5"><div className="rounded-2xl border border-white/15 bg-[#06101f]/75 px-4 py-3 backdrop-blur-xl"><div className="text-[9px] font-black uppercase tracking-[.22em] text-cyan-200">LIVE WORLD · LOCAL ENGINE</div><div className="mt-1 text-lg font-black">{activePreset.name}</div><div className="text-[10px] text-slate-400">{distance.toLocaleString()} m travelled</div></div><div className="flex gap-2 pointer-events-auto"><button onClick={()=>setPaused(v=>!v)} className="flex h-10 items-center gap-2 rounded-xl border border-white/15 bg-[#06101f]/80 px-3 text-xs font-bold backdrop-blur-xl">{paused?<Play className="h-4 w-4"/>:<Pause className="h-4 w-4"/>}{paused?'RESUME':'PAUSE'}</button><button onClick={exit} className="flex h-10 items-center gap-2 rounded-xl bg-rose-500 px-3 text-xs font-black"><Square className="h-3.5 w-3.5 fill-current"/> EXIT</button></div></div>
      <div className="pointer-events-none absolute bottom-4 left-4 z-10 flex gap-2 sm:bottom-6 sm:left-6"><div className="rounded-xl border border-white/15 bg-[#06101f]/75 px-3 py-2 backdrop-blur-xl"><div className="text-[9px] uppercase tracking-widest text-slate-400">Speed</div><div className="text-xl font-black tabular-nums">{speed}<span className="ml-1 text-[10px] text-slate-400">km/h</span></div></div><div className="rounded-xl border border-white/15 bg-[#06101f]/75 px-3 py-2 backdrop-blur-xl"><div className="text-[9px] uppercase tracking-widest text-slate-400">Score</div><div className="text-xl font-black tabular-nums">{score.toLocaleString()}</div></div><div className="rounded-xl border border-white/15 bg-[#06101f]/75 px-3 py-2 backdrop-blur-xl"><div className="text-[9px] uppercase tracking-widest text-slate-400">Shards</div><div className="text-xl font-black tabular-nums">{shards}</div></div></div>
      <div className="absolute bottom-4 right-4 z-20 flex flex-col items-end gap-2 sm:bottom-6 sm:right-6"><button onClick={()=>setShowControls(v=>!v)} className="rounded-xl border border-white/15 bg-[#06101f]/85 px-3 py-2 text-[10px] font-bold text-cyan-100 backdrop-blur-xl">{showControls?'HIDE':'TOUCH'} CONTROLS</button>{showControls&&<div className="rounded-2xl border border-white/15 bg-[#06101f]/90 p-3 backdrop-blur-xl"><div className="grid grid-cols-3 gap-1.5"><span/>{[[ 'ArrowUp','↑' ],['ArrowLeft','←'],['ArrowDown','↓'],['ArrowRight','→']].map(([code,label])=><button key={code} onPointerDown={e=>{e.preventDefault();touch(code,true);}} onPointerUp={()=>touch(code,false)} onPointerLeave={()=>touch(code,false)} className="h-10 w-10 rounded-lg border border-white/15 bg-white/10 text-lg font-bold">{label}</button>)}<button onPointerDown={()=>touch('Space',true)} onPointerUp={()=>touch('Space',false)} className="col-span-3 h-9 rounded-lg bg-cyan-400/20 text-[10px] font-bold">JUMP</button><button onClick={()=>touch('KeyE',true)} className="col-span-3 h-9 rounded-lg bg-amber-400/20 text-[10px] font-bold">BOOST</button></div></div>}</div>
      {paused&&<div className="absolute inset-0 z-30 flex items-center justify-center bg-black/55 backdrop-blur-sm"><div className="rounded-3xl border border-white/15 bg-[#08101f]/95 p-8 text-center"><Pause className="mx-auto h-8 w-8 text-cyan-200"/><h2 className="mt-3 text-2xl font-black">Ride paused</h2><button onClick={()=>setPaused(false)} className="mt-5 rounded-xl bg-cyan-300 px-5 py-3 text-xs font-black text-slate-950">RESUME RIDE</button></div></div>}
      {ended&&<div className="absolute inset-0 z-40 flex items-center justify-center bg-black/65 backdrop-blur-sm"><div className="w-[min(420px,calc(100%-32px))] rounded-3xl border border-white/15 bg-[#08101f]/95 p-7 text-center"><div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-rose-400/10 text-rose-300"><Zap className="h-6 w-6"/></div><h2 className="mt-4 text-2xl font-black">Ride ended</h2><p className="mt-2 text-sm text-slate-400">You hit an obstacle. Your run is complete.</p><div className="mt-5 grid grid-cols-2 gap-3"><div className="rounded-xl bg-white/5 p-3"><div className="text-[9px] uppercase text-slate-500">Score</div><div className="text-2xl font-black">{score.toLocaleString()}</div></div><div className="rounded-xl bg-white/5 p-3"><div className="text-[9px] uppercase text-slate-500">Distance</div><div className="text-2xl font-black">{distance}m</div></div></div><div className="mt-5 flex gap-2"><button onClick={exit} className="flex-1 rounded-xl border border-white/15 px-4 py-3 text-xs font-bold">EXIT</button><button onClick={launch} className="flex-1 rounded-xl bg-cyan-300 px-4 py-3 text-xs font-black text-slate-950"><RotateCcw className="mr-1 inline h-4 w-4"/> RETRY</button></div></div></div>}
    </>}
  </main>;
}
