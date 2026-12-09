import * as THREE from 'three';

type CinematicTerrainRuntime = {
  update: (time:number, delta:number) => void;
  dispose: () => void;
};

const terrainVertex = `
  uniform float uTime;
  varying vec3 vWorld;
  varying float vHeight;
  varying float vNoise;
  float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453123);}
  float noise(vec2 p){
    vec2 i=floor(p), f=fract(p);
    f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),
               mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
  }
  float fbm(vec2 p){
    float v=0.0,a=0.52;
    for(int i=0;i<5;i++){v+=noise(p)*a;p*=2.03;a*=0.49;}
    return v;
  }
  void main(){
    vec3 p=position;
    vec2 q=vec2(p.x*0.018,p.z*0.014);
    float broad=fbm(q);
    float ridge=1.0-abs(2.0*fbm(q*2.7+13.4)-1.0);
    float detail=fbm(q*8.0+uTime*0.002);
    float edge= smoothstep(0.0,42.0,abs(p.x));
    float h=(broad-0.48)*19.0 + pow(ridge,2.2)*8.5 + (detail-0.5)*1.4;
    p.y += h*edge;
    vec4 world=modelMatrix*vec4(p,1.0);
    vWorld=world.xyz;vHeight=h;vNoise=detail;
    gl_Position=projectionMatrix*viewMatrix*world;
  }
`;

const terrainFragment = `
  uniform vec3 uLow;
  uniform vec3 uMid;
  uniform vec3 uHigh;
  uniform vec3 uGlow;
  uniform vec3 uFogColor;
  uniform float uTime;
  varying vec3 vWorld;
  varying float vHeight;
  varying float vNoise;
  float hash(vec2 p){return fract(sin(dot(p,vec2(41.7,289.3)))*15731.743);}
  float noise(vec2 p){
    vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);
    return mix(mix(hash(i),hash(i+vec2(1.0,0.0)),f.x),
      mix(hash(i+vec2(0.0,1.0)),hash(i+vec2(1.0,1.0)),f.x),f.y);
  }
  void main(){
    float grain=noise(vWorld.xz*0.22)*0.18+vNoise*0.12;
    float elevation=smoothstep(-2.0,19.0,vHeight);
    vec3 color=mix(uLow,uMid,smoothstep(0.0,0.72,elevation));
    color=mix(color,uHigh,smoothstep(0.62,1.0,elevation)*0.72);
    float striation=pow(max(0.0,sin(vWorld.x*0.13+vWorld.z*0.035+grain*8.0)),18.0);
    color=mix(color,uGlow,striation*0.16);
    color*=0.82+grain;
    float distanceFade=smoothstep(360.0,35.0,length(vWorld.xz-vec2(0.0,-12.0)));
    color=mix(uLow*1.18,color,distanceFade);
    float fogFactor=1.0-exp(-length(cameraPosition-vWorld)*0.0018);
    color=mix(color,uFogColor,clamp(fogFactor,0.0,.88));
    gl_FragColor=vec4(color,1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`;

export function buildCinematicTerrain(
  scene:THREE.Scene, glow:number, ground:number, accent:number, fog=0x15253a
):CinematicTerrainRuntime {
  const low=new THREE.Color(ground).multiplyScalar(0.62);
  const mid=new THREE.Color(ground);
  const high=new THREE.Color(ground).lerp(new THREE.Color(0xd6e2e8),0.24);
  const glowColor=new THREE.Color(glow);
  const uniforms={
    uTime:{value:0},
    uLow:{value:low},
    uMid:{value:mid},
    uHigh:{value:high},
    uGlow:{value:new THREE.Color(accent)},
    uFogColor:{value:new THREE.Color(fog)},
  };
  const material=new THREE.ShaderMaterial({
    uniforms,vertexShader:terrainVertex,fragmentShader:terrainFragment,
    fog:false,
  });
  const geometry=new THREE.PlaneGeometry(330,720,128,180);
  geometry.rotateX(-Math.PI/2);
  const meshes:THREE.Mesh[]=[];
  for(const side of [-1,1]){
    const mesh=new THREE.Mesh(geometry,material);
    mesh.position.set(side*175,-0.57,-105);
    mesh.receiveShadow=true;
    scene.add(mesh);
    meshes.push(mesh);
  }

  // Thin, camera-facing atmospheric sheets create depth without expensive volumetric raymarching.
  const hazeMaterial=new THREE.ShaderMaterial({
    uniforms:{uTime:{value:0},uColor:{value:glowColor},uOpacity:{value:0.12}},
    transparent:true,depthWrite:false,side:THREE.DoubleSide,
    vertexShader:`
      varying vec2 vUv;
      varying vec3 vWorld;
      void main(){vUv=uv;vec4 w=modelMatrix*vec4(position,1.0);vWorld=w.xyz;gl_Position=projectionMatrix*viewMatrix*w;}
    `,
    fragmentShader:`
      uniform float uTime;uniform vec3 uColor;uniform float uOpacity;
      varying vec2 vUv;varying vec3 vWorld;
      void main(){
        float band=sin(vUv.x*18.0+uTime*.08+vWorld.z*.012)*.5+.5;
        float edge=smoothstep(0.0,.28,vUv.y)*(1.0-smoothstep(.58,1.0,vUv.y));
        float wisps=smoothstep(.32,.82,band)*.45+.35;
        float alpha=edge*wisps*uOpacity;
        gl_FragColor=vec4(uColor,alpha);
      }
    `,
  });
  const haze:THREE.Mesh[]=[];
  for(let i=0;i<4;i++){
    const plane=new THREE.Mesh(new THREE.PlaneGeometry(500,42,1,1),hazeMaterial);
    plane.position.set((i%2?1:-1)*65,7+i*4,-45-i*68);
    plane.rotation.x=-0.08;
    plane.rotation.y=(i%2?-.12:.12);
    scene.add(plane);haze.push(plane);
  }

  return {
    update:(time:number)=>{uniforms.uTime.value=time;hazeMaterial.uniforms.uTime.value=time;},
    dispose:()=>{
      meshes.forEach(mesh=>scene.remove(mesh));
      haze.forEach(mesh=>scene.remove(mesh));
      geometry.dispose();material.dispose();
      haze.forEach(mesh=>mesh.geometry.dispose());
      hazeMaterial.dispose();
    },
  };
}
