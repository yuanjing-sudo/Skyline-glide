import * as THREE from 'three';

export interface NightCitySkyTrafficBundle {
  update: (dt: number, elapsed: number, forwardSpeed: number) => void;
  dispose: () => void;
}

interface NightCar {
  x: number;
  y: number;
  z: number;
  speed: number;
}

/**
 * Adds a distant elevated midnight highway viaduct with moving multi-part cars (chassis,
 * warm amber headlights, crimson tail-light bars), drifting midnight cloud bands around
 * the moon, and a twinkling suburban night star canopy.
 */
export function buildNightCitySkyAndTraffic(
  parent: THREE.Group,
): NightCitySkyTrafficBundle {
  const disposables: Array<{dispose: () => void}> = [];
  const dummy = new THREE.Object3D();
  const tmpColor = new THREE.Color();

  // 1. Soft Twinkling Night Sky Stars (900 subtle evening stars)
  const starCount = 900;
  const starGeo = new THREE.BufferGeometry();
  const pos = new Float32Array(starCount * 3);
  const col = new Float32Array(starCount * 3);
  for (let i = 0; i < starCount; i++) {
    pos[i * 3] = (Math.random() - 0.5) * 240;
    pos[i * 3 + 1] = 28 + Math.random() * 85;
    pos[i * 3 + 2] = -Math.random() * 210 + 15;
    tmpColor.setHex(i % 3 === 0 ? 0xfef3c7 : i % 2 === 0 ? 0xbae6fd : 0xffffff);
    col[i * 3] = tmpColor.r;
    col[i * 3 + 1] = tmpColor.g;
    col[i * 3 + 2] = tmpColor.b;
  }
  starGeo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  starGeo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const starMat = new THREE.PointsMaterial({
    size: 0.55,
    vertexColors: true,
    transparent: true,
    opacity: 0.78,
  });
  const stars = new THREE.Points(starGeo, starMat);
  parent.add(stars);

  // 2. Distant Elevated Midnight Overpass Viaducts + Multi-Part Cars (Headlights + Taillights)
  const deckGeo = new THREE.BoxGeometry(5.5, 0.85, 220);
  const pierGeo = new THREE.BoxGeometry(1.6, 22, 2.2);
  const roadMat = new THREE.MeshStandardMaterial({
    color: 0x161c2c,
    roughness: 0.78,
  });

  [-32, 32].forEach((vx) => {
    const deck = new THREE.Mesh(deckGeo, roadMat);
    deck.position.set(vx, 12.2, -90);
    parent.add(deck);
    for (let pz = 0; pz >= -180; pz -= 45) {
      const pier = new THREE.Mesh(pierGeo, roadMat);
      pier.position.set(vx, 1, pz);
      parent.add(pier);
    }
  });

  const carCount = 24;
  const carBodyGeo = new THREE.BoxGeometry(1.35, 0.72, 3.1);
  const headGeo = new THREE.BoxGeometry(1.1, 0.18, 0.14);
  const tailGeo = new THREE.BoxGeometry(1.1, 0.18, 0.14);

  const carBodyMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.55,
  });
  const headMat = new THREE.MeshBasicMaterial({color: 0xfef08a});
  const tailMat = new THREE.MeshBasicMaterial({color: 0xef4444});

  const carInst = new THREE.InstancedMesh(carBodyGeo, carBodyMat, carCount);
  const headInst = new THREE.InstancedMesh(headGeo, headMat, carCount);
  const tailInst = new THREE.InstancedMesh(tailGeo, tailMat, carCount);
  carInst.frustumCulled = false;
  headInst.frustumCulled = false;
  tailInst.frustumCulled = false;

  const paintHexes = [0x334155, 0x475569, 0x7f1d1d, 0x1e3a8a, 0x78350f];
  const cars: NightCar[] = Array.from({length: carCount}, (_, i) => {
    carInst.setColorAt(i, tmpColor.setHex(paintHexes[i % paintHexes.length]));
    const side = i % 2 === 0 ? -1 : 1;
    const laneOff = (i % 4 < 2 ? -1.3 : 1.3);
    return {
      x: side * 32 + laneOff,
      y: 13.0,
      z: 10 - (i * 9) % 210,
      speed: (laneOff > 0 ? 1 : -1) * (15 + (i % 4) * 3.5),
    };
  });
  if (carInst.instanceColor) carInst.instanceColor.needsUpdate = true;
  parent.add(carInst, headInst, tailInst);

  // 3. Soft Drifting Night Cloud Ribbons
  const cloudGeo = new THREE.SphereGeometry(1, 10, 8);
  const cloudMat = new THREE.MeshBasicMaterial({
    color: 0x1e293b,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const clouds: Array<{mesh: THREE.Mesh; baseX: number; speed: number}> = [];
  for (let c = 0; c < 6; c++) {
    const cm = new THREE.Mesh(cloudGeo, cloudMat);
    const bx = (c - 2.5) * 26;
    cm.position.set(bx, 34 + (c % 3) * 6, -145 - (c % 2) * 18);
    cm.scale.set(14 + (c % 3) * 4, 2.8, 6);
    parent.add(cm);
    clouds.push({mesh: cm, baseX: bx, speed: 1.2 + (c % 2) * 0.6});
  }

  disposables.push(
    starGeo,
    starMat,
    deckGeo,
    pierGeo,
    roadMat,
    carBodyGeo,
    headGeo,
    tailGeo,
    carBodyMat,
    headMat,
    tailMat,
    cloudGeo,
    cloudMat,
  );

  return {
    update: (dt, elapsed, forwardSpeed) => {
      stars.rotation.y += dt * 0.005;

      for (const cl of clouds) {
        cl.mesh.position.x = cl.baseX + Math.sin(elapsed * 0.08 * cl.speed) * 18;
      }

      for (let i = 0; i < carCount; i++) {
        const c = cars[i];
        c.z += (c.speed + forwardSpeed * 0.4) * dt;
        if (c.z > 20) c.z -= 215;
        if (c.z < -195) c.z += 215;

        const dir = c.speed > 0 ? 1 : -1;
        dummy.position.set(c.x, c.y, c.z);
        dummy.rotation.set(0, 0, 0);
        dummy.scale.setScalar(1);
        dummy.updateMatrix();
        carInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(c.x, c.y - 0.1, c.z + dir * 1.58);
        dummy.updateMatrix();
        headInst.setMatrixAt(i, dummy.matrix);

        dummy.position.set(c.x, c.y - 0.06, c.z - dir * 1.58);
        dummy.updateMatrix();
        tailInst.setMatrixAt(i, dummy.matrix);
      }

      carInst.instanceMatrix.needsUpdate = true;
      headInst.instanceMatrix.needsUpdate = true;
      tailInst.instanceMatrix.needsUpdate = true;
    },
    dispose: () => disposables.forEach((d) => d.dispose()),
  };
}
