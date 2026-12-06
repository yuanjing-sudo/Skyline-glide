import * as THREE from 'three';

interface ParticleSlot {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  scale: number;
  colorHex: number;
}

const MAX_PARTICLES = 260;

export class CyberParticleSystem {
  private mesh: THREE.InstancedMesh;
  private geometry: THREE.OctahedronGeometry;
  private material: THREE.MeshBasicMaterial;
  private slots: ParticleSlot[];
  private cursor = 0;

  private dummy = new THREE.Object3D();
  private color = new THREE.Color();

  constructor(scene: THREE.Scene) {
    this.geometry = new THREE.OctahedronGeometry(0.11, 0);
    this.material = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });

    this.mesh = new THREE.InstancedMesh(
      this.geometry,
      this.material,
      MAX_PARTICLES,
    );
    this.mesh.frustumCulled = false;

    this.slots = Array.from({length: MAX_PARTICLES}, () => ({
      active: false,
      x: 0,
      y: -999,
      z: 0,
      vx: 0,
      vy: 0,
      vz: 0,
      life: 0,
      maxLife: 1,
      scale: 1,
      colorHex: 0x06b6d4,
    }));

    for (let i = 0; i < MAX_PARTICLES; i++) {
      this.dummy.position.set(0, -999, 0);
      this.dummy.scale.setScalar(0);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.color.setHex(0x06b6d4));
    }
    this.mesh.instanceMatrix.needsUpdate = true;
    if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;

    scene.add(this.mesh);
  }

  private emitOne(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    maxLife: number,
    scale: number,
    colorHex: number,
  ) {
    const slot = this.slots[this.cursor];
    this.cursor = (this.cursor + 1) % MAX_PARTICLES;

    slot.active = true;
    slot.x = x;
    slot.y = y;
    slot.z = z;
    slot.vx = vx;
    slot.vy = vy;
    slot.vz = vz;
    slot.life = maxLife;
    slot.maxLife = maxLife;
    slot.scale = scale;
    slot.colorHex = colorHex;
  }

  public emitThrusterTrail(x: number, y: number, z: number, colorHex: number) {
    this.emitOne(
      x + (Math.random() - 0.5) * 0.22,
      y + 0.12 + (Math.random() - 0.5) * 0.06,
      z + 0.9,
      (Math.random() - 0.5) * 0.6,
      (Math.random() - 0.5) * 0.4,
      10 + Math.random() * 5,
      0.24,
      0.55 + Math.random() * 0.4,
      colorHex,
    );
  }

  public emitGrindSparks(x: number, y: number, z: number) {
    for (let i = 0; i < 3; i++) {
      this.emitOne(
        x + (Math.random() - 0.5) * 0.3,
        y + 0.05,
        z + 0.25,
        (Math.random() - 0.5) * 5.2,
        1.5 + Math.random() * 4.5,
        8 + Math.random() * 8,
        0.34,
        0.5 + Math.random() * 0.45,
        Math.random() > 0.35 ? 0xf59e0b : 0x38bdf8,
      );
    }
  }

  public emitPickupBurst(x: number, y: number, z: number, colorHex: number, count = 12) {
    for (let i = 0; i < count; i++) {
      const ang = (i / count) * Math.PI * 2 + Math.random() * 0.4;
      const spd = 2.8 + Math.random() * 4.2;
      this.emitOne(
        x,
        y,
        z,
        Math.cos(ang) * spd,
        Math.sin(ang) * spd + 1.4,
        (Math.random() - 0.5) * 4,
        0.42,
        0.85 + Math.random() * 0.5,
        colorHex,
      );
    }
  }

  public emitShockwave(x: number, y: number, z: number, colorHex: number) {
    this.emitPickupBurst(x, y, z, colorHex, 20);
  }

  public update(dt: number, forwardSpeed: number) {
    let dirty = false;
    for (let i = 0; i < MAX_PARTICLES; i++) {
      const s = this.slots[i];
      if (!s.active) continue;
      dirty = true;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        this.dummy.scale.setScalar(0);
        this.dummy.updateMatrix();
        this.mesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }

      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.z += (s.vz + forwardSpeed * 0.35) * dt;
      s.vy -= 9.5 * dt;

      const ratio = s.life / s.maxLife;
      this.dummy.position.set(s.x, s.y, s.z);
      this.dummy.rotation.set(s.life * 8, s.life * 6, 0);
      this.dummy.scale.setScalar(s.scale * ratio);
      this.dummy.updateMatrix();
      this.mesh.setMatrixAt(i, this.dummy.matrix);
      this.mesh.setColorAt(i, this.color.setHex(s.colorHex));
    }

    if (dirty) {
      this.mesh.instanceMatrix.needsUpdate = true;
      if (this.mesh.instanceColor) this.mesh.instanceColor.needsUpdate = true;
    }
  }

  public dispose() {
    this.geometry.dispose();
    this.material.dispose();
  }
}
