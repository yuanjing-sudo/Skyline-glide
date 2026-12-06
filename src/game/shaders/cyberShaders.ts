import * as THREE from 'three';

export interface CyberSkyDome {
  mesh: THREE.Mesh;
  material: THREE.ShaderMaterial;
  update: (
    time: number,
    topColor: number,
    horizonColor: number,
    accentColor: number,
  ) => void;
  dispose: () => void;
}

export function createCyberSkyDome(): CyberSkyDome {
  const geometry = new THREE.SphereGeometry(185, 32, 20);
  const material = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: {
      uTime: {value: 0},
      uTopColor: {value: new THREE.Color(0x04070f)},
      uHorizonColor: {value: new THREE.Color(0x0c1a30)},
      uAccentColor: {value: new THREE.Color(0x06b6d4)},
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uTopColor;
      uniform vec3 uHorizonColor;
      uniform vec3 uAccentColor;
      varying vec3 vWorldPos;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453);
      }

      void main() {
        vec3 dir = normalize(vWorldPos);
        float elev = clamp(dir.y * 0.5 + 0.5, 0.0, 1.0);
        float horizonBand = exp(-abs(dir.y - 0.04) * 9.5);

        vec3 base = mix(uHorizonColor, uTopColor, smoothstep(0.45, 0.92, elev));
        base += uAccentColor * horizonBand * 0.24;

        // Subtle orbital ring arc across upper hemisphere
        float ringDist = abs(dir.y - 0.26 - dir.x * 0.14);
        float ring = smoothstep(0.012, 0.001, ringDist) * smoothstep(-0.2, 0.5, -dir.z);
        base += uAccentColor * ring * 0.35;

        // Crisp high-altitude stars
        vec2 starCell = floor(dir.xz / max(0.12, abs(dir.y) + 0.2) * 32.0);
        float starVal = hash(starCell);
        float starMask = step(0.992, starVal) * smoothstep(0.15, 0.55, dir.y);
        float twinkle = 0.65 + 0.35 * sin(uTime * 2.2 + starVal * 40.0);
        base += vec3(0.8, 0.92, 1.0) * starMask * twinkle * 0.7;

        gl_FragColor = vec4(base, 1.0);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  const targetTop = new THREE.Color();
  const targetHorizon = new THREE.Color();
  const targetAccent = new THREE.Color();

  return {
    mesh,
    material,
    update: (time, topColor, horizonColor, accentColor) => {
      material.uniforms.uTime.value = time;
      targetTop.setHex(topColor);
      targetHorizon.setHex(horizonColor);
      targetAccent.setHex(accentColor);
      material.uniforms.uTopColor.value.lerp(targetTop, 0.04);
      material.uniforms.uHorizonColor.value.lerp(targetHorizon, 0.04);
      material.uniforms.uAccentColor.value.lerp(targetAccent, 0.04);
    },
    dispose: () => {
      geometry.dispose();
      material.dispose();
    },
  };
}

export function extendTrackWetReflectivity(
  material: THREE.MeshStandardMaterial,
): (time: number, accentHex: number, speedFactor: number) => void {
  const accentColor = new THREE.Color(0x06b6d4);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uTrackTime = {value: 0};
    shader.uniforms.uTrackAccent = {value: accentColor};
    shader.uniforms.uSpeedFactor = {value: 1.0};
    material.userData.shader = shader;

    shader.vertexShader =
      'varying vec3 vTrackWorldPos;\n' +
      shader.vertexShader.replace(
        '#include <worldpos_vertex>',
        `#include <worldpos_vertex>
         vTrackWorldPos = (modelMatrix * vec4(transformed, 1.0)).xyz;`,
      );

    shader.fragmentShader =
      `uniform float uTrackTime;
       uniform vec3 uTrackAccent;
       uniform float uSpeedFactor;
       varying vec3 vTrackWorldPos;\n` +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        `#include <emissivemap_fragment>
         float pulseWave = sin(vTrackWorldPos.z * 0.42 - uTrackTime * (5.5 + uSpeedFactor * 2.5));
         float pulseLine = smoothstep(0.92, 1.0, pulseWave);
         float laneCenterGlow = exp(-abs(mod(vTrackWorldPos.x + 4.5, 3.0) - 1.5) * 6.0);
         totalEmissiveRadiance += uTrackAccent * (pulseLine * 0.22 + laneCenterGlow * 0.08);
        `,
      );
  };
  material.customProgramCacheKey = () => 'skyline-track-wet-pulse-v1';

  return (time: number, accentHex: number, speedFactor: number) => {
    const shader = material.userData.shader;
    if (shader) {
      shader.uniforms.uTrackTime.value = time;
      shader.uniforms.uTrackAccent.value.setHex(accentHex);
      shader.uniforms.uSpeedFactor.value = speedFactor;
    }
  };
}

export function createHoloShieldMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: {value: 0},
      uColor: {value: new THREE.Color(0x10b981)},
      uOpacity: {value: 0.55},
    },
    vertexShader: /* glsl */ `
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;
      void main() {
        vUv = uv;
        vNormalView = normalize(normalMatrix * normal);
        vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
        vViewPos = -mvPos.xyz;
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      uniform float uOpacity;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying vec2 vUv;

      void main() {
        vec3 viewDir = normalize(vViewPos);
        float fresnel = pow(1.0 - abs(dot(viewDir, vNormalView)), 2.4);
        float hexGrid = sin(vUv.y * 42.0 - uTime * 4.0) * 0.5 + 0.5;
        float alpha = (fresnel * 0.85 + hexGrid * 0.12) * uOpacity;
        gl_FragColor = vec4(uColor * (1.2 + fresnel * 0.7), clamp(alpha, 0.0, 0.85));
      }
    `,
  });
}

export function createPlasmaExhaustMaterial(): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: {value: 0},
      uColorCore: {value: new THREE.Color(0x67e8f9)},
      uColorOuter: {value: new THREE.Color(0x0284c7)},
      uIntensity: {value: 1.0},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColorCore;
      uniform vec3 uColorOuter;
      uniform float uIntensity;
      varying vec2 vUv;

      void main() {
        float taper = smoothstep(0.0, 0.95, vUv.y);
        float wave = 0.8 + 0.2 * sin(vUv.y * 28.0 - uTime * 36.0);
        vec3 col = mix(uColorOuter, uColorCore, taper);
        float alpha = taper * wave * 0.85 * uIntensity;
        gl_FragColor = vec4(col, clamp(alpha, 0.0, 1.0));
      }
    `,
  });
}

export function createDataCurtainMaterial(
  colorHex: number,
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    uniforms: {
      uTime: {value: 0},
      uColor: {value: new THREE.Color(colorHex)},
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform vec3 uColor;
      varying vec2 vUv;

      float rand(float x) {
        return fract(sin(x * 127.1) * 43758.5453);
      }

      void main() {
        float colIdx = floor(vUv.x * 14.0);
        float speed = 0.6 + rand(colIdx) * 1.4;
        float stream = fract(vUv.y * 3.0 + uTime * speed + rand(colIdx + 9.0));
        float streak = smoothstep(0.72, 1.0, stream);
        float colMask = step(0.35, fract(vUv.x * 14.0));
        float edgeFade = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.78, vUv.y);
        float alpha = streak * colMask * edgeFade * 0.55;
        gl_FragColor = vec4(uColor * 1.3, alpha);
      }
    `,
  });
}
