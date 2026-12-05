import * as THREE from 'three';

interface CaveInWarning {
  x: number;
  z: number;
  timer: number;
  maxTimer: number;
  ring: THREE.Mesh;
  stalactite: THREE.Mesh;
}

export class CavernHazardManager {
  private group = new THREE.Group();
  private caveIns: CaveInWarning[] = [];
  private spawnTimer = 9;

  public geyserActive = false;
  public geyserPos = new THREE.Vector3(16, 0, -14);
  private geyserMesh: THREE.Group;

  constructor(scene: THREE.Scene) {
    scene.add(this.group);

    this.geyserMesh = new THREE.Group();
    const vent = new THREE.Mesh(
      new THREE.BoxGeometry(1.8, 0.5, 1.8),
      new THREE.MeshLambertMaterial({ color: 0x1c1917 }),
    );
    vent.position.y = 0.25;
    const plume = new THREE.Mesh(
      new THREE.BoxGeometry(1.0, 2.2, 1.0),
      new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.78 }),
    );
    plume.position.y = 1.4;
    this.geyserMesh.add(vent, plume);
    this.geyserMesh.visible = false;
    this.group.add(this.geyserMesh);
  }

  public step(
    dt: number,
    playerPos: THREE.Vector3,
    unlockedZone: number,
    hardHelmLevel: number,
    isAiSafeZoneCheck: boolean,
  ): {
    hitStunSec: number;
    dodgedBonus: boolean;
    geyserSpawned: boolean;
  } {
    let hitStunSec = 0;
    let dodgedBonus = false;
    let geyserSpawned = false;

    this.spawnTimer -= dt;
    if (this.spawnTimer <= 0 && !isAiSafeZoneCheck) {
      this.spawnTimer = Math.max(7.5, 14 - unlockedZone * 0.8);
      if (Math.hypot(playerPos.x, playerPos.z) > 11.5) {
        this.spawnCaveIn(playerPos.x + (Math.random() - 0.5) * 3, playerPos.z + (Math.random() - 0.5) * 3);
      }

      if (!this.geyserActive && Math.random() < 0.45) {
        const ang = Math.random() * Math.PI * 2;
        const rad = 14 + Math.random() * 14;
        this.geyserPos.set(Math.cos(ang) * rad, 0, Math.sin(ang) * rad);
        this.geyserMesh.position.copy(this.geyserPos);
        this.geyserMesh.visible = true;
        this.geyserActive = true;
        geyserSpawned = true;
      }
    }

    for (let i = this.caveIns.length - 1; i >= 0; i--) {
      const c = this.caveIns[i];
      c.timer -= dt;
      const pct = Math.max(0, 1 - c.timer / c.maxTimer);
      c.stalactite.position.y = 11 * (1 - pct);
      (c.ring.material as THREE.MeshBasicMaterial).opacity = 0.35 + Math.sin(pct * 22) * 0.25;

      if (c.timer <= 0) {
        const dist = Math.hypot(playerPos.x - c.x, playerPos.z - c.z);
        if (dist <= 2.3) {
          hitStunSec = hardHelmLevel > 0 ? 0.75 : 1.5;
        } else {
          dodgedBonus = true;
        }
        this.group.remove(c.ring, c.stalactite);
        c.ring.geometry.dispose();
        c.stalactite.geometry.dispose();
        this.caveIns.splice(i, 1);
      }
    }

    if (this.geyserActive) {
      this.geyserMesh.children[1].scale.y = 0.8 + Math.sin(performance.now() * 0.008) * 0.3;
    }

    return { hitStunSec, dodgedBonus, geyserSpawned };
  }

  public spawnCaveIn(x: number, z: number) {
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.75, 2.35, 4),
      new THREE.MeshBasicMaterial({
        color: 0xef4444,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.7,
      }),
    );
    ring.rotation.x = -Math.PI / 2;
    ring.rotation.z = Math.PI / 4;
    ring.position.set(x, 0.1, z);

    const stalactite = new THREE.Mesh(
      new THREE.BoxGeometry(1.1, 2.2, 1.1),
      new THREE.MeshLambertMaterial({ color: 0x52525b }),
    );
    stalactite.position.set(x, 11, z);
    stalactite.castShadow = true;

    this.group.add(ring, stalactite);
    this.caveIns.push({ x, z, timer: 1.85, maxTimer: 1.85, ring, stalactite });
  }

  public trySealGeyser(playerPos: THREE.Vector3): boolean {
    if (!this.geyserActive) return false;
    if (Math.hypot(playerPos.x - this.geyserPos.x, playerPos.z - this.geyserPos.z) <= 2.8) {
      this.geyserActive = false;
      this.geyserMesh.visible = false;
      return true;
    }
    return false;
  }

  public isPointInDanger(x: number, z: number): boolean {
    return this.caveIns.some((c) => Math.hypot(x - c.x, z - c.z) <= 2.9);
  }

  public clearAll() {
    for (const c of this.caveIns) {
      this.group.remove(c.ring, c.stalactite);
      c.ring.geometry.dispose();
      c.stalactite.geometry.dispose();
    }
    this.caveIns = [];
    this.geyserActive = false;
    this.geyserMesh.visible = false;
  }
}
