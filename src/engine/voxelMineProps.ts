import * as THREE from 'three';
import { MINER_MAP } from '../data/gameData';
import { MinerId, ToolId } from '../types/game';
import {
  createMinerShirtTexture,
  MineTexturePack,
  SmelterDisplayBoard,
} from './proceduralTextures';

export class MinerRig {
  public readonly root = new THREE.Group();
  private bodyGroup = new THREE.Group();
  private headGroup = new THREE.Group();
  private legLeft = new THREE.Group();
  private legRight = new THREE.Group();
  private armLeft = new THREE.Group();
  private armRight = new THREE.Group();
  private toolMount = new THREE.Group();
  private bagSlotCubes: THREE.Mesh[] = [];

  private shirtTex: THREE.CanvasTexture;
  private skinTex: THREE.CanvasTexture;
  private shadowDisc!: THREE.Mesh;
  private shirtMat: THREE.MeshLambertMaterial;
  private overallsMat: THREE.MeshLambertMaterial;
  private helmetMat: THREE.MeshLambertMaterial;
  private lampMat: THREE.MeshBasicMaterial;
  private skinMat: THREE.MeshLambertMaterial;
  private packMat: THREE.MeshLambertMaterial;

  private currentTool: ToolId = 'iron_pick';
  private drillSpin: THREE.Object3D | null = null;

  constructor(initialMiner: MinerId = 'flint_digger') {
    const def = MINER_MAP[initialMiner] ?? MINER_MAP.flint_digger;
    this.shirtTex = createMinerShirtTexture(def.shirtBase, def.shirtDark, def.shirtAccent);
    this.skinTex = createSkinPixelTexture(def.skinColor);
    this.shirtMat = new THREE.MeshLambertMaterial({ map: this.shirtTex });
    this.overallsMat = new THREE.MeshLambertMaterial({ color: def.overallsColor });
    this.helmetMat = new THREE.MeshLambertMaterial({ color: def.helmetColor });
    this.lampMat = new THREE.MeshBasicMaterial({ color: def.lampColor });
    this.skinMat = new THREE.MeshLambertMaterial({ color: 0xffffff, map: this.skinTex });
    this.packMat = new THREE.MeshLambertMaterial({ color: def.packColor });

    this.buildCharacter();
    this.setTool('iron_pick');
  }

  private buildCharacter() {
    const aoGeo = new THREE.CircleGeometry(0.56, 24);
    aoGeo.rotateX(-Math.PI / 2);
    this.shadowDisc = new THREE.Mesh(
      aoGeo,
      new THREE.MeshBasicMaterial({
        color: 0x05070e,
        transparent: true,
        opacity: 0.32,
        depthWrite: false,
      }),
    );
    this.shadowDisc.position.y = 0.03;
    this.root.add(this.shadowDisc);
    this.root.add(this.bodyGroup);

    const bootMat = new THREE.MeshLambertMaterial({ color: 0x1c1917 });
    const buildLeg = (pivot: THREE.Group, xPos: number) => {
      pivot.position.set(xPos, 0.72, 0);
      const pants = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.52, 0.26), this.overallsMat);
      pants.position.y = -0.26;
      pants.castShadow = true;
      const boot = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.2, 0.32), bootMat);
      boot.position.set(0, -0.6, -0.02);
      boot.castShadow = true;
      pivot.add(pants, boot);
      this.bodyGroup.add(pivot);
    };
    buildLeg(this.legLeft, -0.15);
    buildLeg(this.legRight, 0.15);

    // Torso & Backpack
    const torso = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.68, 0.34), this.shirtMat);
    torso.position.y = 1.06;
    torso.castShadow = true;
    const belt = new THREE.Mesh(
      new THREE.BoxGeometry(0.65, 0.1, 0.37),
      new THREE.MeshLambertMaterial({ color: 0x292524 }),
    );
    belt.position.y = 0.76;

    const pack = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.52, 0.26), this.packMat);
    pack.position.set(0, 1.08, 0.27);
    pack.castShadow = true;
    this.bodyGroup.add(torso, belt, pack);

    // Visible Ore Chips stacking on top of backpack
    const orePalette = [0xf97316, 0xfacc15, 0xa855f7, 0x38bdf8, 0x34d399];
    for (let i = 0; i < 5; i++) {
      const cube = new THREE.Mesh(
        new THREE.BoxGeometry(0.18, 0.18, 0.18),
        new THREE.MeshLambertMaterial({ color: orePalette[i % orePalette.length] }),
      );
      cube.position.set(((i % 2) - 0.5) * 0.2, 1.42 + Math.floor(i / 2) * 0.16, 0.27);
      cube.visible = false;
      this.bodyGroup.add(cube);
      this.bagSlotCubes.push(cube);
    }

    // Head + Helmet + Headlamp
    this.headGroup.position.set(0, 1.42, 0);
    const head = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.46, 0.46), this.skinMat);
    head.position.y = 0.23;
    head.castShadow = true;

    const eyeMat = new THREE.MeshBasicMaterial({ color: 0x0f172a });
    for (const ex of [-0.11, 0.11]) {
      const eye = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.04), eyeMat);
      eye.position.set(ex, 0.24, -0.23);
      this.headGroup.add(eye);
    }

    const helm = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.22, 0.54), this.helmetMat);
    helm.position.y = 0.44;
    helm.castShadow = true;
    const lamp = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.14, 0.1), this.lampMat);
    lamp.position.set(0, 0.44, -0.28);
    this.headGroup.add(head, helm, lamp);
    this.bodyGroup.add(this.headGroup);

    // Left Arm
    this.armLeft.position.set(-0.42, 1.32, 0);
    const lSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), this.shirtMat);
    lSleeve.position.y = -0.18;
    const lHand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), this.skinMat);
    lHand.position.y = -0.46;
    this.armLeft.add(lSleeve, lHand);
    this.bodyGroup.add(this.armLeft);

    // Right Arm + Tool Mount
    this.armRight.position.set(0.42, 1.32, 0);
    const rSleeve = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.42, 0.22), this.shirtMat);
    rSleeve.position.y = -0.18;
    const rHand = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.22, 0.2), this.skinMat);
    rHand.position.y = -0.46;
    this.toolMount.position.set(0, -0.52, -0.14);
    this.armRight.add(rSleeve, rHand, this.toolMount);
    this.bodyGroup.add(this.armRight);
  }

  public setMiner(id: MinerId) {
    const def = MINER_MAP[id] ?? MINER_MAP.flint_digger;
    this.shirtTex.dispose();
    this.shirtTex = createMinerShirtTexture(def.shirtBase, def.shirtDark, def.shirtAccent);
    this.shirtMat.map = this.shirtTex;
    this.shirtMat.needsUpdate = true;

    this.skinTex.dispose();
    this.skinTex = createSkinPixelTexture(def.skinColor);
    this.skinMat.map = this.skinTex;
    this.skinMat.color.setHex(0xffffff);
    this.skinMat.needsUpdate = true;

    this.overallsMat.color.setHex(def.overallsColor);
    this.helmetMat.color.setHex(def.helmetColor);
    this.lampMat.color.setHex(def.lampColor);
    this.packMat.color.setHex(def.packColor);
  }

  public setTool(tool: ToolId) {
    this.currentTool = tool;
    this.toolMount.clear();
    this.drillSpin = null;

    const handleMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const handle = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.85), handleMat);
    handle.position.set(0, 0, -0.34);
    handle.castShadow = true;
    this.toolMount.add(handle);

    if (tool === 'iron_pick' || tool === 'steel_mattock') {
      const headMat = new THREE.MeshLambertMaterial({
        color: tool === 'steel_mattock' ? 0x34d399 : 0xcbd5e1,
      });
      const crossbar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.14, 0.14), headMat);
      crossbar.position.set(0, 0, -0.74);
      crossbar.castShadow = true;
      const tipL = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), headMat);
      tipL.position.set(-0.34, 0, -0.66);
      const tipR = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.12, 0.16), headMat);
      tipR.position.set(0.34, 0, -0.66);
      this.toolMount.add(crossbar, tipL, tipR);
    } else if (tool === 'jackhammer') {
      const body = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.34, 0.68),
        new THREE.MeshLambertMaterial({ color: 0xea580c }),
      );
      body.position.set(0, 0.04, -0.5);
      const bit = new THREE.Mesh(
        new THREE.BoxGeometry(0.1, 0.1, 0.45),
        new THREE.MeshLambertMaterial({ color: 0xe2e8f0 }),
      );
      bit.position.set(0, 0, -0.95);
      this.toolMount.add(body, bit);
    } else {
      const bodyColor = tool === 'diamond_rig' ? 0x38bdf8 : 0xa855f7;
      const casing = new THREE.Mesh(
        new THREE.BoxGeometry(0.3, 0.3, 0.72),
        new THREE.MeshLambertMaterial({ color: bodyColor }),
      );
      casing.position.set(0, 0.02, -0.45);
      const cone = new THREE.Mesh(
        new THREE.BoxGeometry(0.22, 0.22, 0.56),
        new THREE.MeshBasicMaterial({ color: tool === 'diamond_rig' ? 0xa5f3fc : 0xe9d5ff }),
      );
      cone.position.set(0, 0.02, -1.0);
      this.drillSpin = cone;
      this.toolMount.add(casing, cone);
    }
  }

  public updateCarryVisual(bagCount: number, bagCap: number) {
    const ratio = bagCap > 0 ? bagCount / bagCap : 0;
    const shown = Math.min(5, Math.ceil(ratio * 5));
    for (let i = 0; i < this.bagSlotCubes.length; i++) {
      this.bagSlotCubes[i].visible = i < shown && bagCount > 0;
    }
  }

  public updatePose(moveSpeed: number, swingAlpha: number, elapsed: number, dt: number) {
    const stride = moveSpeed > 0.2 ? Math.sin(elapsed * 11) * 0.55 : 0;
    this.legLeft.rotation.x = stride;
    this.legRight.rotation.x = -stride;
    this.armLeft.rotation.x = -stride * 0.65;

    if (swingAlpha > 0) {
      this.armRight.rotation.x = -0.35 - Math.sin(swingAlpha * Math.PI) * 1.45;
    } else {
      this.armRight.rotation.x = stride * 0.45;
    }

    if (this.drillSpin) {
      this.drillSpin.rotation.z += dt * (swingAlpha > 0 || this.currentTool === 'diamond_rig' ? 18 : 6);
    }
  }

  public setFirstPersonHidden(isFirst: boolean) {
    this.bodyGroup.visible = !isFirst;
  }

  public dispose() {
    this.shirtTex.dispose();
    this.skinTex.dispose();
  }
}

function createSkinPixelTexture(skinHex: number): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = 16;
  c.height = 16;
  const ctx = c.getContext('2d')!;
  const base = new THREE.Color(skinHex);
  const hi = base.clone().offsetHSL(0, -0.02, 0.055);
  const lo = base.clone().multiplyScalar(0.92);
  const blush = base.clone().lerp(new THREE.Color(0xe87a70), 0.18);

  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      const h = (x * 73 + y * 151) % 13;
      let col = base;
      if (x === 0 || x === 15 || y === 15) col = lo;
      else if (h < 3) col = hi;
      else if (h === 12) col = lo;
      if ((y === 9 || y === 10) && (x === 3 || x === 4 || x === 11 || x === 12)) {
        col = blush;
      }
      ctx.fillStyle = `#${col.getHexString()}`;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export interface CavernEnvProps {
  smelterRing: THREE.Mesh;
  smelterBoard: SmelterDisplayBoard;
  bellowsGroup: THREE.Group;
  railBoostGroup: THREE.Group;
  ingotPressGroup: THREE.Group;
  mineCart: THREE.Group;
  lavaUniforms: { uTime: { value: number } };
  flameMeshes: THREE.Mesh[];
}

export function buildCavernEnvironment(
  scene: THREE.Scene,
  texPack: MineTexturePack,
): CavernEnvProps {
  // Ground Deepslate Floor
  const floorGeo = new THREE.PlaneGeometry(240, 240);
  floorGeo.rotateX(-Math.PI / 2);
  const floorMat = new THREE.MeshLambertMaterial({ map: texPack.stoneFloor });
  const floor = new THREE.Mesh(floorGeo, floorMat);
  floor.receiveShadow = true;
  scene.add(floor);

  // Outer Glowing Lava Trench Shader Ring
  const lavaUniforms = { uTime: { value: 0 } };
  const lavaGeo = new THREE.RingGeometry(82, 132, 48);
  lavaGeo.rotateX(-Math.PI / 2);
  const lavaMat = new THREE.ShaderMaterial({
    uniforms: lavaUniforms,
    vertexShader: `
      varying vec2 vPos;
      void main() {
        vPos = position.xz;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform float uTime;
      varying vec2 vPos;
      void main() {
        vec2 p = floor(vPos * 1.2) * 0.35;
        float glow = sin(p.x + uTime * 1.4) * cos(p.y - uTime * 1.1);
        vec3 crust = vec3(0.24, 0.05, 0.02);
        vec3 magma = vec3(1.0, 0.38, 0.04);
        vec3 core = vec3(1.0, 0.85, 0.25);
        vec3 col = mix(crust, magma, smoothstep(-0.3, 0.5, glow));
        col = mix(col, core, smoothstep(0.65, 0.95, glow));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  const lavaRing = new THREE.Mesh(lavaGeo, lavaMat);
  lavaRing.position.y = -0.05;
  scene.add(lavaRing);

  // Looping Minecraft Mine-Cart Rail around Smelter Hub (Radius 10.5)
  const railRadius = 10.5;
  const railWoodMat = new THREE.MeshLambertMaterial({ map: texPack.railWood });
  const ironMat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
  const sleepers = 44;
  for (let i = 0; i < sleepers; i++) {
    const a = (i / sleepers) * Math.PI * 2;
    const sleeper = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.08, 1.1), railWoodMat);
    sleeper.position.set(Math.cos(a) * railRadius, 0.04, Math.sin(a) * railRadius);
    sleeper.rotation.y = -a;
    sleeper.receiveShadow = true;
    scene.add(sleeper);
  }
  for (const offset of [-0.36, 0.36]) {
    const railTrack = new THREE.Mesh(
      new THREE.TorusGeometry(railRadius + offset, 0.06, 6, 48),
      ironMat,
    );
    railTrack.rotation.x = Math.PI / 2;
    railTrack.position.y = 0.09;
    scene.add(railTrack);
  }

  // Animated Loop Mine-Cart
  const mineCart = new THREE.Group();
  const cartBody = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.62, 1.35), ironMat);
  cartBody.position.y = 0.42;
  cartBody.castShadow = true;
  const cartOreFill = new THREE.Mesh(
    new THREE.BoxGeometry(0.75, 0.32, 1.05),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  cartOreFill.position.y = 0.68;
  mineCart.add(cartBody, cartOreFill);
  scene.add(mineCart);

  // Central Blast Smelter Brick Structure at (0, 0)
  const smelterBoard = new SmelterDisplayBoard();
  const smelterGroup = new THREE.Group();
  const brickMat = new THREE.MeshLambertMaterial({ map: texPack.smelterBrick });
  const darkIron = new THREE.MeshLambertMaterial({ color: 0x1e293b });

  const base = new THREE.Mesh(new THREE.BoxGeometry(4.8, 3.2, 4.4), brickMat);
  base.position.y = 1.6;
  base.castShadow = true;
  base.receiveShadow = true;

  const chimney = new THREE.Mesh(new THREE.BoxGeometry(2.1, 3.6, 2.1), brickMat);
  chimney.position.set(0, 4.6, 0.6);
  chimney.castShadow = true;

  const hearth = new THREE.Mesh(
    new THREE.BoxGeometry(2.2, 1.4, 0.4),
    new THREE.MeshBasicMaterial({ color: 0xf97316 }),
  );
  hearth.position.set(0, 1.0, -2.06);

  const boardMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(3.4, 1.5),
    new THREE.MeshBasicMaterial({ map: smelterBoard.texture }),
  );
  boardMesh.position.set(0, 4.1, -1.6);
  boardMesh.rotation.y = Math.PI;

  smelterGroup.add(base, chimney, hearth, boardMesh);

  // Live Upgrade Visuals mounted onto Smelter
  const bellowsGroup = new THREE.Group();
  const bellows = new THREE.Mesh(new THREE.BoxGeometry(1.4, 1.4, 1.4), darkIron);
  bellows.position.set(3.0, 1.0, 0);
  bellowsGroup.add(bellows);
  bellowsGroup.visible = false;
  smelterGroup.add(bellowsGroup);

  const railBoostGroup = new THREE.Group();
  const pylon = new THREE.Mesh(
    new THREE.BoxGeometry(0.9, 2.4, 0.9),
    new THREE.MeshBasicMaterial({ color: 0x38bdf8 }),
  );
  pylon.position.set(-3.1, 1.2, 0);
  railBoostGroup.add(pylon);
  railBoostGroup.visible = false;
  smelterGroup.add(railBoostGroup);

  const ingotPressGroup = new THREE.Group();
  const crown = new THREE.Mesh(
    new THREE.BoxGeometry(2.5, 0.6, 2.5),
    new THREE.MeshLambertMaterial({ color: 0xfacc15 }),
  );
  crown.position.set(0, 6.5, 0.6);
  ingotPressGroup.add(crown);
  ingotPressGroup.visible = false;
  smelterGroup.add(ingotPressGroup);

  scene.add(smelterGroup);

  // Glowing Smelter Deliver Ring
  const smelterRing = new THREE.Mesh(
    new THREE.RingGeometry(4.4, 5.1, 32),
    new THREE.MeshBasicMaterial({
      color: 0xf97316,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.5,
    }),
  );
  smelterRing.rotation.x = -Math.PI / 2;
  smelterRing.position.set(0, 0.08, 0);
  scene.add(smelterRing);

  // Minecraft Torch Posts & Cavern Pillars
  const flameMeshes: THREE.Mesh[] = [];
  const postMat = new THREE.MeshLambertMaterial({ map: texPack.railWood });
  const pillarMat = new THREE.MeshLambertMaterial({ color: 0x27272a });
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    const rad = i % 2 === 0 ? 15.5 : 34;
    const torch = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.5, 0.24), postMat);
    torch.position.set(Math.cos(a) * rad, 0.75, Math.sin(a) * rad);
    const flame = new THREE.Mesh(
      new THREE.BoxGeometry(0.28, 0.34, 0.28),
      new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
    );
    flame.position.set(Math.cos(a) * rad, 1.65, Math.sin(a) * rad);
    scene.add(torch, flame);
    flameMeshes.push(flame);

    // Tall basalt stalagmite pillars on rim
    const pil = new THREE.Mesh(new THREE.BoxGeometry(3.2, 16, 3.2), pillarMat);
    pil.position.set(Math.cos(a + 0.25) * 76, 8, Math.sin(a + 0.25) * 76);
    scene.add(pil);
  }

  return {
    smelterRing,
    smelterBoard,
    bellowsGroup,
    railBoostGroup,
    ingotPressGroup,
    mineCart,
    lavaUniforms,
    flameMeshes,
  };
}
