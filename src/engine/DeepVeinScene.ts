import * as THREE from 'three';
import { soundEngine } from '../audio/soundEngine';
import { publishRiftTelemetry } from './riftTelemetry';
import {
  CART_UPGRADE_MAP,
  getUpgradeCost,
  getZoneUnlockCost,
  MINE_CART_CREW_COST,
  MINER_MAP,
  MINERS,
  ORE_META,
  SAVE_KEY,
  SKILLS,
  TOOL_MAP,
  TOTAL_DEPTH_ZONES,
  UPGRADES,
  xpNeededForLevel,
} from '../data/gameData';
import {
  CrewUpgradeId,
  FoundryUpgradeId,
  GameStatsSnapshot,
  MinerId,
  OreKind,
  PovMode,
  SmelterContractSnapshot,
  TargetOreSnapshot,
  ToastItem,
  ToolId,
  UpgradeId,
} from '../types/game';
import { AdaptiveDirector, LearnedTelemetry } from './AdaptiveDirector';
import { CavernHazardManager } from './CavernHazard';
import { MineField, OreBlockNode } from './mineField';
import { createMineTexturePack, MineTexturePack } from './proceduralTextures';
import { buildCavernEnvironment, CavernEnvProps, MinerRig } from './voxelMineProps';

interface CarriedOre {
  kind: OreKind;
  value: number;
  xp: number;
}

interface DroppedOre {
  id: number;
  kind: OreKind;
  value: number;
  xp: number;
  pos: THREE.Vector3;
  vel: THREE.Vector3;
  thrownToRail: boolean;
  mesh: THREE.Mesh;
}

interface ParticleState {
  active: boolean;
  x: number;
  y: number;
  z: number;
  vx: number;
  vy: number;
  vz: number;
  life: number;
  maxLife: number;
  colorHex: number;
}

interface DeepVeinSave {
  cash: number;
  totalEarned: number;
  totalOresSmelted: number;
  level: number;
  xp: number;
  skillPoints: number;
  minerId: MinerId;
  equippedTool: ToolId;
  unlockedTools: ToolId[];
  upgrades: Record<UpgradeId, number>;
  foundryUpgrades: Record<FoundryUpgradeId, number>;
  unlockedZone: number;
  bestChainBlast: number;
  skills: string[];
  foundRelics: string[];
  crewActive: boolean;
  crewUpgrades: Record<CrewUpgradeId, number>;
  cartFleet?: Record<CrewUpgradeId, number>[];
  adaptive?: LearnedTelemetry;
}

export class DeepVeinScene {
  private container: HTMLElement;
  private onStats: (stats: GameStatsSnapshot) => void;
  private onToast: (toast: Omit<ToastItem, 'id'>) => void;

  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private camera: THREE.PerspectiveCamera;
  private texPack: MineTexturePack;
  private envProps: CavernEnvProps;
  private playerRig: MinerRig;
  private hazards: CavernHazardManager;
  private field: MineField;
  private director: AdaptiveDirector;

  // Instanced ore block meshes keyed by OreKind
  private oreMeshes = new Map<OreKind, { mesh: THREE.InstancedMesh; nodeIds: number[] }>();
  private dummy = new THREE.Object3D();

  // Loot & particles
  private droppedOres: DroppedOre[] = [];
  private nextDropId = 1;
  private relicMarkers: { id: string; mesh: THREE.Mesh }[] = [];
  private targetLockRing: THREE.Mesh;

  private readonly MAX_PARTICLES = 220;
  private particles: ParticleState[] = [];
  private particleMesh: THREE.InstancedMesh;

  // Autonomous Mine-Cart Helper Bot Fleet
  private helperCartMesh: THREE.Group;
  private helperPos = new THREE.Vector3(-4, 0, -6);
  private helperCarry = 0;
  private cartFleet: Record<CrewUpgradeId, number>[] = [];
  private extraHelperCarts: {
    mesh: THREE.Group;
    pos: THREE.Vector3;
    carry: number;
  }[] = [];

  // State
  private cash = 0;
  private totalEarned = 0;
  private totalOresSmelted = 0;
  private level = 1;
  private xp = 0;
  private skillPoints = 0;
  private minerId: MinerId = 'flint_digger';
  private equippedTool: ToolId = 'iron_pick';
  private unlockedTools = new Set<ToolId>(['iron_pick']);
  private upgrades: Record<UpgradeId, number> = {
    pick_edge: 0,
    reach: 0,
    satchel: 0,
    refinery: 0,
    boots: 0,
  };
  private foundryUpgrades: Record<FoundryUpgradeId, number> = {
    bellows: 0,
    rail_boost: 0,
    ingot_press: 0,
  };
  private unlockedZone = 1;
  private bestChainBlast = 0;
  private skills = new Set<string>();
  private foundRelics = new Set<string>();
  private crewActive = false;
  private crewUpgrades: Record<CrewUpgradeId, number> = { cart_speed: 0, cart_cap: 0 };

  private bag: CarriedOre[] = [];
  private playerPos = new THREE.Vector3(0, 0, -7);
  private playerYaw = Math.PI;
  private camYaw = Math.PI;
  private camPitch = 0.42;
  private povMode: PovMode = 'third';

  private swingCooldown = 0;
  private swingAnimTimer = 0;
  private swingHoldActive = false;
  private stunnedTimer = 0;
  private surgeTimer = 0;
  private surgeCooldown = 0;

  private feverMult = 1;
  private feverProgress = 0;
  private feverTimer = 0;

  private contract: SmelterContractSnapshot | null = null;
  private contractDelay = 6;
  private targetOre: TargetOreSnapshot | null = null;

  private keys = new Set<string>();
  private touchMove = { x: 0, y: 0 };
  private touchMining = false;
  private hasInteracted = false;
  private touchPlayActive = false;
  private pointerLocked = false;
  private dragOrbitActive = false;
  private modalOpen = false;
  private isTouchDevice = false;
  private fpToolGroup = new THREE.Group();

  private rafId = 0;
  private lastTime = performance.now();
  private elapsed = 0;
  private cartAngle = 0;
  private disposed = false;
  private vaultMat!: THREE.ShaderMaterial;
  private sessionPlaySeconds = 0;
  private bestRunSec: number | null = null;

  constructor(
    container: HTMLElement,
    onStats: (stats: GameStatsSnapshot) => void,
    onToast: (toast: Omit<ToastItem, 'id'>) => void,
  ) {
    this.container = container;
    this.onStats = onStats;
    this.onToast = onToast;
    this.isTouchDevice =
      typeof window !== 'undefined' &&
      ('ontouchstart' in window || navigator.maxTouchPoints > 0);

    const saved = this.loadSave();
    if (saved) {
      this.cash = saved.cash;
      this.totalEarned = saved.totalEarned;
      this.totalOresSmelted = saved.totalOresSmelted;
      this.level = saved.level;
      this.xp = saved.xp;
      this.skillPoints = saved.skillPoints;
      this.minerId = saved.minerId;
      this.equippedTool = saved.equippedTool;
      this.unlockedTools = new Set(saved.unlockedTools);
      this.upgrades = saved.upgrades;
      this.foundryUpgrades = saved.foundryUpgrades;
      this.unlockedZone = saved.unlockedZone;
      this.bestChainBlast = saved.bestChainBlast;
      this.skills = new Set(saved.skills);
      this.foundRelics = new Set(saved.foundRelics);
      this.crewActive = saved.crewActive;
      this.crewUpgrades = saved.crewUpgrades;
      this.cartFleet =
        saved.cartFleet && saved.cartFleet.length > 0
          ? saved.cartFleet
          : saved.crewActive
            ? [{ ...saved.crewUpgrades }]
            : [];
      if (this.cartFleet.length > 0) {
        this.crewActive = true;
        this.crewUpgrades = { ...this.cartFleet[0] };
      }
    }

    this.director = new AdaptiveDirector(saved?.adaptive);
    this.field = new MineField();

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
    );
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    container.appendChild(this.renderer.domElement);

    this.camera = new THREE.PerspectiveCamera(
      55,
      (container.clientWidth || window.innerWidth) /
        (container.clientHeight || window.innerHeight),
      0.15,
      220,
    );

    this.scene.background = new THREE.Color(0x1b233a);
    this.scene.fog = new THREE.FogExp2(0x1b233a, 0.0042);

    // GLSL Illuminated Subterranean Vault Dome Shader
    const vaultGeo = new THREE.SphereGeometry(145, 24, 16);
    const vaultMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: { uTime: { value: 0 } },
      vertexShader: `
        varying vec3 vWorldPos;
        void main() {
          vec4 wp = modelMatrix * vec4(position, 1.0);
          vWorldPos = wp.xyz;
          gl_Position = projectionMatrix * viewMatrix * wp;
        }
      `,
      fragmentShader: `
        uniform float uTime;
        varying vec3 vWorldPos;
        void main() {
          float h = clamp(normalize(vWorldPos).y, -0.2, 1.0);
          float cyc = 0.5 - 0.5 * cos(mod(uTime, 300.0) / 300.0 * 6.2831853);
          vec3 lavaHorizon = mix(vec3(0.42, 0.22, 0.12), vec3(0.54, 0.28, 0.14), cyc);
          vec3 midVault = mix(vec3(0.14, 0.20, 0.34), vec3(0.18, 0.24, 0.42), cyc);
          vec3 crystalZenith = mix(vec3(0.11, 0.14, 0.28), vec3(0.22, 0.18, 0.42), cyc);
          vec3 col = mix(lavaHorizon, midVault, smoothstep(-0.08, 0.28, h));
          col = mix(col, crystalZenith, smoothstep(0.28, 0.9, h));
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });
    this.vaultMat = vaultMat;
    this.scene.add(new THREE.Mesh(vaultGeo, vaultMat));

    this.scene.add(new THREE.HemisphereLight(0xfef3c7, 0x334155, 1.75));

    const cavernBounce = new THREE.DirectionalLight(0x7dd3fc, 0.95);
    cavernBounce.position.set(-34, 18, -28);
    this.scene.add(cavernBounce);

    const sun = new THREE.DirectionalLight(0xfffbeb, 2.35);
    sun.position.set(28, 44, 24);
    sun.castShadow = true;
    const shadowSize = this.isTouchDevice ? 512 : 2048;
    sun.shadow.mapSize.set(shadowSize, shadowSize);
    sun.shadow.camera.near = 6;
    sun.shadow.camera.far = 140;
    const d = 32;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    this.scene.add(sun);

    this.texPack = createMineTexturePack();
    this.envProps = buildCavernEnvironment(this.scene, this.texPack);
    this.syncFoundryVisuals();

    // GLSL Crystal Smelter Aura Shader Halo around Hub
    const smelterAuraGeo = new THREE.RingGeometry(5.1, 6.4, 36);
    smelterAuraGeo.rotateX(-Math.PI / 2);
    const smelterAuraMat = new THREE.ShaderMaterial({
      uniforms: this.envProps.lavaUniforms,
      transparent: true,
      depthWrite: false,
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
          float ang = atan(vPos.y, vPos.x);
          float wave = 0.5 + 0.5 * sin(ang * 8.0 + uTime * 2.8);
          vec3 col = mix(vec3(0.98, 0.55, 0.12), vec3(0.56, 0.32, 0.96), wave);
          gl_FragColor = vec4(col, 0.25 + wave * 0.35);
        }
      `,
    });
    const smelterAura = new THREE.Mesh(smelterAuraGeo, smelterAuraMat);
    smelterAura.position.y = 0.06;
    this.scene.add(smelterAura);

    this.playerRig = new MinerRig(this.minerId);
    const headlampLight = new THREE.PointLight(0xfef08a, 1.85, 28);
    headlampLight.position.set(0, 2.1, -0.4);
    this.playerRig.root.add(headlampLight);
    this.playerRig.setTool(this.equippedTool);
    this.playerRig.root.position.copy(this.playerPos);
    this.scene.add(this.playerRig.root);

    // Crisp 1st-person Voxel Pickaxe Viewmodel
    this.rebuildFirstPersonTool();
    this.fpToolGroup.visible = this.povMode === 'first';
    this.camera.add(this.fpToolGroup);
    this.scene.add(this.camera);

    this.hazards = new CavernHazardManager(this.scene);
    this.hazards.clearAll();

    // Build Instanced Ore Block Meshes
    this.buildOreInstancedMeshes();

    // Fossil Relic Markers
    for (const r of this.field.relics) {
      if (this.foundRelics.has(r.def.id)) {
        r.collected = true;
        continue;
      }
      const mesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.45, 0),
        new THREE.MeshBasicMaterial({ color: 0xfacc15 }),
      );
      mesh.position.set(r.x, 0.8, r.z);
      mesh.visible = r.def.zoneReq <= this.unlockedZone;
      r.revealed = mesh.visible;
      this.scene.add(mesh);
      this.relicMarkers.push({ id: r.def.id, mesh });
    }

    // Target Lock Ring
    this.targetLockRing = new THREE.Mesh(
      new THREE.RingGeometry(0.85, 1.05, 4),
      new THREE.MeshBasicMaterial({ color: 0x38bdf8, side: THREE.DoubleSide }),
    );
    this.targetLockRing.rotation.x = -Math.PI / 2;
    this.targetLockRing.rotation.z = Math.PI / 4;
    this.targetLockRing.visible = false;
    this.scene.add(this.targetLockRing);

    // Autonomous Mine-Cart Companion Bot
    this.helperCartMesh = new THREE.Group();
    const botBody = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.55, 0.9),
      new THREE.MeshLambertMaterial({ color: 0x0ea5e9 }),
    );
    botBody.position.y = 0.45;
    botBody.castShadow = true;
    const botLight = new THREE.Mesh(
      new THREE.BoxGeometry(0.25, 0.25, 0.25),
      new THREE.MeshBasicMaterial({ color: 0x34d399 }),
    );
    botLight.position.y = 0.85;
    this.helperCartMesh.add(botBody, botLight);
    this.helperCartMesh.visible = this.crewActive;
    this.scene.add(this.helperCartMesh);
    this.syncExtraCarts();

    // Particles
    for (let i = 0; i < this.MAX_PARTICLES; i++) {
      this.particles.push({
        active: false,
        x: 0,
        y: -40,
        z: 0,
        vx: 0,
        vy: 0,
        vz: 0,
        life: 0,
        maxLife: 1,
        colorHex: 0xffffff,
      });
    }
    this.particleMesh = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.22, 0.22, 0.22),
      new THREE.MeshBasicMaterial(),
      this.MAX_PARTICLES,
    );
    this.particleMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    this.scene.add(this.particleMesh);

    this.bindEvents();
    this.emitStats();
    this.loop();
  }

  private buildOreInstancedMeshes() {
    const texMap: Record<OreKind, THREE.CanvasTexture> = {
      coal: this.texPack.coalOre,
      copper: this.texPack.copperOre,
      gold_ore: this.texPack.goldOre,
      crystal: this.texPack.crystalOre,
      mythril: this.texPack.mythrilOre,
      star_geode: this.texPack.geodeOre,
    };

    const grouped = new Map<OreKind, number[]>();
    for (const b of this.field.blocks) {
      const arr = grouped.get(b.kind) ?? [];
      arr.push(b.id);
      grouped.set(b.kind, arr);
    }

    const boxGeo = new THREE.BoxGeometry(1.42, 1.42, 1.42);
    for (const [kind, ids] of grouped.entries()) {
      const mat = new THREE.MeshLambertMaterial({ map: texMap[kind] });
      const mesh = new THREE.InstancedMesh(boxGeo, mat, Math.max(1, ids.length + 14));
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      mesh.frustumCulled = false;
      this.scene.add(mesh);
      this.oreMeshes.set(kind, { mesh, nodeIds: ids });
    }
    this.syncOreTransforms();
  }

  private syncOreTransforms() {
    for (const [kind, entry] of this.oreMeshes.entries()) {
      const ids = entry.nodeIds;
      let count = 0;
      for (const id of ids) {
        const b = this.field.blocks[id];
        if (!b || !b.alive || b.zone > this.unlockedZone) continue;
        this.dummy.position.set(b.x, 0.71 * b.scale, b.z);
        const pulse = kind === 'star_geode' ? 1 + Math.sin(this.elapsed * 4 + id) * 0.05 : 1;
        this.dummy.scale.setScalar(b.scale * pulse);
        this.dummy.rotation.set(0, ((id * 17) % 4) * (Math.PI * 0.5), 0);
        this.dummy.updateMatrix();
        entry.mesh.setMatrixAt(count++, this.dummy.matrix);
      }
      entry.mesh.count = count;
      entry.mesh.instanceMatrix.needsUpdate = true;
    }
  }

  private loadSave(): DeepVeinSave | null {
    try {
      const raw = window.localStorage.getItem(SAVE_KEY);
      if (!raw) return null;
      const p = JSON.parse(raw) as Partial<DeepVeinSave>;
      const minerId: MinerId =
        p.minerId && Object.prototype.hasOwnProperty.call(MINER_MAP, p.minerId)
          ? p.minerId
          : 'flint_digger';
      const equippedTool: ToolId =
        p.equippedTool && Object.prototype.hasOwnProperty.call(TOOL_MAP, p.equippedTool)
          ? p.equippedTool
          : 'iron_pick';
      return {
        cash: Math.max(0, Number(p.cash) || 0),
        totalEarned: Math.max(0, Number(p.totalEarned) || 0),
        totalOresSmelted: Math.max(0, Number(p.totalOresSmelted) || 0),
        level: Math.max(1, Number(p.level) || 1),
        xp: Math.max(0, Number(p.xp) || 0),
        skillPoints: Math.max(0, Number(p.skillPoints) || 0),
        minerId,
        equippedTool,
        unlockedTools: Array.isArray(p.unlockedTools) ? p.unlockedTools : ['iron_pick'],
        upgrades: p.upgrades ?? { pick_edge: 0, reach: 0, satchel: 0, refinery: 0, boots: 0 },
        foundryUpgrades: p.foundryUpgrades ?? { bellows: 0, rail_boost: 0, ingot_press: 0 },
        unlockedZone: Math.max(1, Math.min(TOTAL_DEPTH_ZONES, Number(p.unlockedZone) || 1)),
        bestChainBlast: Math.max(0, Number(p.bestChainBlast) || 0),
        skills: Array.isArray(p.skills) ? p.skills : [],
        foundRelics: Array.isArray(p.foundRelics) ? p.foundRelics : [],
        crewActive: Boolean(p.crewActive) || (Array.isArray(p.cartFleet) && p.cartFleet.length > 0),
        crewUpgrades: p.crewUpgrades ?? { cart_speed: 0, cart_cap: 0 },
        cartFleet: Array.isArray(p.cartFleet)
          ? (p.cartFleet as unknown[])
              .filter((c): c is Record<string, unknown> => Boolean(c && typeof c === 'object'))
              .map((c) => ({
                cart_speed: Math.max(0, Math.min(CART_UPGRADE_MAP.cart_speed.maxLevel, Math.floor(Number(c.cart_speed) || 0))),
                cart_cap: Math.max(0, Math.min(CART_UPGRADE_MAP.cart_cap.maxLevel, Math.floor(Number(c.cart_cap) || 0))),
              }))
          : undefined,
        adaptive: p.adaptive,
      };
    } catch {
      return null;
    }
  }

  private saveGame() {
    try {
      const payload: DeepVeinSave = {
        cash: this.cash,
        totalEarned: this.totalEarned,
        totalOresSmelted: this.totalOresSmelted,
        level: this.level,
        xp: this.xp,
        skillPoints: this.skillPoints,
        minerId: this.minerId,
        equippedTool: this.equippedTool,
        unlockedTools: Array.from(this.unlockedTools),
        upgrades: { ...this.upgrades },
        foundryUpgrades: { ...this.foundryUpgrades },
        unlockedZone: this.unlockedZone,
        bestChainBlast: this.bestChainBlast,
        skills: Array.from(this.skills),
        foundRelics: Array.from(this.foundRelics),
        crewActive: this.crewActive,
        crewUpgrades: { ...this.crewUpgrades },
        cartFleet: this.cartFleet.map((u) => ({ ...u })),
        adaptive: this.director.exportTelemetry(),
      };
      window.localStorage.setItem(SAVE_KEY, JSON.stringify(payload));
    } catch {
      // Ignore quota limits.
    }
  }

  private syncFoundryVisuals() {
    this.envProps.bellowsGroup.visible = this.foundryUpgrades.bellows > 0;
    this.envProps.railBoostGroup.visible = this.foundryUpgrades.rail_boost > 0;
    this.envProps.ingotPressGroup.visible = this.foundryUpgrades.ingot_press > 0;
  }

  public requestPlay(preferTouch = false) {
    soundEngine.unlock();
    this.hasInteracted = true;
    this.touchPlayActive = true;
    this.emitStats();
    if (
      preferTouch ||
      this.isTouchDevice ||
      typeof this.renderer.domElement.requestPointerLock !== 'function'
    ) {
      return;
    }
    try {
      const res = this.renderer.domElement.requestPointerLock() as unknown;
      if (res && typeof (res as Promise<void>).catch === 'function') {
        (res as Promise<void>).catch(() => {
          this.touchPlayActive = true;
          this.emitStats();
        });
      }
    } catch {
      this.touchPlayActive = true;
      this.emitStats();
    }
  }

  public exitPlay() {
    this.touchPlayActive = false;
    this.dragOrbitActive = false;
    this.swingHoldActive = false;
    this.keys.clear();
    if (document.pointerLockElement === this.renderer.domElement) {
      document.exitPointerLock?.();
    }
    this.emitStats();
  }

  public setModalOpen(open: boolean) {
    this.modalOpen = open;
    if (open) {
      this.swingHoldActive = false;
      this.dragOrbitActive = false;
      this.keys.clear();
    }
  }

  public setTouchMove(x: number, y: number) {
    this.touchMove.x = x;
    this.touchMove.y = y;
  }

  public setTouchMining(active: boolean) {
    this.touchMining = active;
  }

  public setPovMode(mode: PovMode) {
    this.povMode = mode;
    this.playerRig.setFirstPersonHidden(mode === 'first');
    this.fpToolGroup.visible = mode === 'first';
    this.emitStats();
  }

  private rebuildFirstPersonTool() {
    this.fpToolGroup.clear();
    const shaft = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.06, 0.62),
      new THREE.MeshLambertMaterial({ color: 0x78350f }),
    );
    shaft.position.set(0, -0.02, 0.1);
    const headCol =
      this.equippedTool === 'diamond_rig'
        ? 0x38bdf8
        : this.equippedTool === 'plasma_drill'
          ? 0xa855f7
          : this.equippedTool === 'jackhammer'
            ? 0xea580c
            : this.equippedTool === 'steel_mattock'
              ? 0x34d399
              : 0xcbd5e1;
    const head = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.08, 0.09),
      new THREE.MeshLambertMaterial({ color: headCol }),
    );
    head.position.set(0, 0.02, -0.2);
    this.fpToolGroup.add(shaft, head);
    this.fpToolGroup.position.set(0.36, -0.28, -0.52);
    this.fpToolGroup.rotation.set(0.25, -0.2, 0.12);
  }

  public setMiner(id: MinerId) {
    if (!Object.prototype.hasOwnProperty.call(MINER_MAP, id)) return;
    if (this.minerId === id) return;
    this.minerId = id;
    this.playerRig.setMiner(id);
    const meta = MINER_MAP[id];
    this.onToast({ title: `Miner: ${meta.name}`, subtitle: meta.tagline, tone: 'sky' });
    this.saveGame();
    this.emitStats();
  }

  public cycleMiner() {
    const idx = MINERS.findIndex((m) => m.id === this.minerId);
    this.setMiner(MINERS[(idx + 1) % MINERS.length].id);
  }

  public toggleAutopilot() {
    this.director.autopilotEnabled = !this.director.autopilotEnabled;
    this.onToast({
      title: this.director.autopilotEnabled
        ? 'Adaptive AI Miner Enabled [R]'
        : 'Manual Control Restored',
      subtitle: this.director.autopilotEnabled
        ? 'AI learns vein value, dodges cave-ins & hauls to Smelter.'
        : 'Press [R] anytime to resume adaptive AI play.',
      tone: 'sky',
    });
    this.saveGame();
    this.emitStats();
  }

  public buyOrEquipTool(id: ToolId) {
    const def = TOOL_MAP[id];
    if (this.unlockedTools.has(id)) {
      this.equippedTool = id;
      this.playerRig.setTool(id);
      this.rebuildFirstPersonTool();
      this.saveGame();
      this.emitStats();
      return;
    }
    if (this.cash < def.cost) return;
    this.cash -= def.cost;
    this.unlockedTools.add(id);
    this.equippedTool = id;
    this.playerRig.setTool(id);
    this.rebuildFirstPersonTool();
    soundEngine.playRelic();
    this.onToast({ title: `Equipped ${def.name}`, tone: 'emerald' });
    this.saveGame();
    this.emitStats();
  }

  public buyUpgrade(id: UpgradeId) {
    const def = UPGRADES.find((u) => u.id === id);
    if (!def) return;
    const lvl = this.upgrades[id];
    if (lvl >= def.maxLevel) return;
    const cost = getUpgradeCost(def.baseCost, def.costScale, lvl);
    if (this.cash < cost) return;
    this.cash -= cost;
    this.upgrades[id] = lvl + 1;
    soundEngine.playPickup();
    this.saveGame();
    this.emitStats();
  }

  public buyFoundryUpgrade(id: FoundryUpgradeId) {
    if (this.foundryUpgrades[id] > 0) return;
    const costs: Record<FoundryUpgradeId, number> = {
      bellows: 360,
      rail_boost: 780,
      ingot_press: 1450,
    };
    const cost = costs[id];
    if (this.cash < cost) return;
    this.cash -= cost;
    this.foundryUpgrades[id] = 1;
    this.syncFoundryVisuals();
    soundEngine.playRelic();
    this.saveGame();
    this.emitStats();
  }

  private isCartUnitMaxed(u: Record<CrewUpgradeId, number>): boolean {
    return (
      (u.cart_speed || 0) >= CART_UPGRADE_MAP.cart_speed.maxLevel &&
      (u.cart_cap || 0) >= CART_UPGRADE_MAP.cart_cap.maxLevel
    );
  }

  private syncExtraCarts() {
    const desiredExtra = Math.min(9, Math.max(0, this.cartFleet.length - 1));
    while (this.extraHelperCarts.length < desiredExtra) {
      const idx = this.extraHelperCarts.length + 1;
      const mesh = this.helperCartMesh.clone();
      mesh.visible = true;
      const ang = idx * 1.1;
      const pos = new THREE.Vector3(Math.cos(ang) * 5, 0, Math.sin(ang) * 5);
      mesh.position.copy(pos);
      this.scene.add(mesh);
      this.extraHelperCarts.push({ mesh, pos, carry: 0 });
    }
    while (this.extraHelperCarts.length > desiredExtra) {
      const popped = this.extraHelperCarts.pop();
      if (popped) this.scene.remove(popped.mesh);
    }
  }

  public buyMineCartCrew() {
    const count = this.cartFleet.length;
    if (count > 0 && !this.isCartUnitMaxed(this.cartFleet[count - 1])) return;
    const cost = Math.round(MINE_CART_CREW_COST * Math.pow(2, count));
    if (this.cash < cost) return;
    this.cash -= cost;
    this.cartFleet.push({ cart_speed: 0, cart_cap: 0 });
    this.crewActive = true;
    this.crewUpgrades = { ...this.cartFleet[0] };
    this.helperCartMesh.visible = true;
    this.syncExtraCarts();
    soundEngine.playRelic();
    this.onToast({
      title: `Auto Mine-Cart #${this.cartFleet.length} Deployed`,
      subtitle:
        count === 0
          ? 'Shuttles nearby ore drops straight into the Blast Smelter!'
          : `Fleet expanded! Upgrade costs scale ${Math.pow(2, count)}x for Bot #${this.cartFleet.length}.`,
      tone: 'emerald',
    });
    this.saveGame();
    this.emitStats();
  }

  public buyCartUpgrade(
    id: CrewUpgradeId,
    unitIndex = Math.max(0, this.cartFleet.length - 1),
  ) {
    if (this.cartFleet.length === 0) return;
    const idx = Math.max(0, Math.min(this.cartFleet.length - 1, unitIndex));
    const unit = this.cartFleet[idx];
    const def = CART_UPGRADE_MAP[id];
    if (!def || !unit) return;
    const cur = unit[id] || 0;
    const cost = getUpgradeCost(def.baseCost, def.costScale, cur, Math.pow(2, idx));
    if (cur >= def.maxLevel || this.cash < cost) return;
    this.cash -= cost;
    unit[id] = cur + 1;
    this.crewUpgrades = { ...this.cartFleet[0] };
    soundEngine.playRelic();
    this.saveGame();
    this.emitStats();
  }

  public unlockSkill(skillId: string) {
    const def = SKILLS.find((s) => s.id === skillId);
    if (!def || this.skills.has(skillId)) return;
    if (def.requires && !this.skills.has(def.requires)) return;
    if (this.skillPoints < def.cost) return;
    this.skillPoints -= def.cost;
    this.skills.add(skillId);
    soundEngine.playRelic();
    this.onToast({ title: `Skill Unlocked: ${def.name}`, subtitle: def.description, tone: 'sky' });
    this.saveGame();
    this.emitStats();
  }

  public unlockNextDepth() {
    if (this.unlockedZone >= TOTAL_DEPTH_ZONES) return;
    const next = this.unlockedZone + 1;
    const cost = getZoneUnlockCost(next);
    if (this.cash < cost) return;
    this.cash -= cost;
    this.unlockedZone = next;
    this.syncOreTransforms();

    // Reveal zone relics
    for (const r of this.field.relics) {
      if (!r.collected && r.def.zoneReq <= this.unlockedZone) {
        r.revealed = true;
        const m = this.relicMarkers.find((rm) => rm.id === r.def.id);
        if (m) m.mesh.visible = true;
      }
    }

    soundEngine.playSurge();
    if (next >= 3) {
      const splitSec = Math.round(this.sessionPlaySeconds);
      if (this.bestRunSec === null || splitSec < this.bestRunSec) this.bestRunSec = splitSec;
    }
    this.syncRiftTelemetry();
    this.onToast({
      title: `Cavern Depth ${next} Unlocked!`,
      subtitle: 'Deeper rich crystal & mythril veins revealed.',
      tone: 'emerald',
    });
    this.saveGame();
    this.emitStats();
  }

  public triggerSurge() {
    if (!this.skills.has('seismic_surge') || this.surgeCooldown > 0) return;
    this.surgeTimer = 8.0;
    this.surgeCooldown = 22.0;
    soundEngine.playSurge();
    this.spawnParticles(this.playerPos.x, this.playerPos.z, 26, 0xa855f7);
    this.onToast({ title: 'Seismic Surge Active!', subtitle: '+120% Mining speed for 8s', tone: 'sky' });
    this.emitStats();
  }

  public deliverAtSmelter() {
    if (this.bag.length === 0) return;
    if (Math.hypot(this.playerPos.x, this.playerPos.z) > 7.5) {
      this.onToast({
        title: 'Move Closer to Smelter',
        subtitle: 'Walk within 7.5m of the Smelter or press [G] for Rail Toss!',
        tone: 'amber',
      });
      return;
    }
    this.smeltBatch(this.bag.splice(0));
  }

  public tossOresToRail() {
    if (this.bag.length === 0) return;
    const count = Math.min(4, this.bag.length);
    const curR = Math.max(0.01, Math.hypot(this.playerPos.x, this.playerPos.z));
    const railX = (this.playerPos.x / curR) * 10.5;
    const railZ = (this.playerPos.z / curR) * 10.5;
    const flightTime = 0.56;

    for (let i = 0; i < count; i++) {
      const ore = this.bag.pop()!;
      const mesh = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.42, 0.42),
        new THREE.MeshLambertMaterial({ color: ORE_META[ore.kind].colorHex }),
      );
      mesh.position.set(this.playerPos.x, 1.35, this.playerPos.z);
      this.scene.add(mesh);

      const vx = (railX - this.playerPos.x) / flightTime + (Math.random() - 0.5) * 1.1;
      const vz = (railZ - this.playerPos.z) / flightTime + (Math.random() - 0.5) * 1.1;
      this.droppedOres.push({
        id: this.nextDropId++,
        kind: ore.kind,
        value: ore.value,
        xp: ore.xp,
        pos: mesh.position.clone(),
        vel: new THREE.Vector3(vx, 4.4, vz),
        thrownToRail: true,
        mesh,
      });
    }
    soundEngine.playToss();
    this.playerRig.updateCarryVisual(this.bag.length, this.getBagCapacity());
    this.emitStats();
  }

  public resetSave() {
    window.localStorage.removeItem(SAVE_KEY);
    window.location.reload();
  }

  private getBagCapacity(): number {
    return 6 + this.upgrades.satchel * 3;
  }

  private getOreValueMult(): number {
    let mult = 1 + this.upgrades.refinery * 0.18;
    if (this.foundryUpgrades.bellows > 0) mult += 0.25;
    if (this.foundryUpgrades.ingot_press > 0) mult += 0.35;
    return mult * this.feverMult;
  }

  private smeltBatch(ores: CarriedOre[]) {
    if (ores.length === 0) return;
    const mult = this.getOreValueMult();
    const xpMult = this.skills.has('geode_radar') ? 1.18 : 1.0;

    let cashGain = 0;
    let xpGain = 0;
    for (const o of ores) {
      cashGain += Math.round(o.value * mult);
      xpGain += Math.round(o.xp * xpMult);
    }

    this.cash += cashGain;
    this.totalEarned += cashGain;
    this.totalOresSmelted += ores.length;
    this.grantXp(xpGain);

    if (this.contract) {
      this.contract.progress += ores.length;
      if (this.contract.progress >= this.contract.target) {
        const cMult = this.foundryUpgrades.ingot_press > 0 ? 1.5 : 1.0;
        const reward = Math.round(this.contract.rewardCash * cMult);
        this.cash += reward;
        this.totalEarned += reward;
        this.grantXp(Math.round(this.contract.rewardXp * cMult));
        this.onToast({
          title: `Contract Completed: ${this.contract.title}`,
          subtitle: `+$${reward} & +${Math.round(this.contract.rewardXp * cMult)} XP`,
          tone: 'emerald',
        });
        this.contract = null;
        this.contractDelay = 10;
      }
    }

    this.playerRig.updateCarryVisual(this.bag.length, this.getBagCapacity());
    this.spawnParticles(0, -1.6, 20, 0xf97316);
    this.spawnTrailParticles(this.playerPos.x, 0.9, this.playerPos.z, 0, 0, 0xf97316, 7);
    soundEngine.playSmelt();
    this.syncRiftTelemetry();
    this.saveGame();
    this.emitStats();
  }

  private grantXp(amount: number) {
    this.xp += amount;
    let needed = xpNeededForLevel(this.level);
    while (this.xp >= needed) {
      this.xp -= needed;
      this.level++;
      this.skillPoints++;
      soundEngine.playRelic();
      this.onToast({
        title: `Level ${this.level} Reached!`,
        subtitle: '+1 Skill Point unlocked for Journal [J].',
        tone: 'amber',
      });
      needed = xpNeededForLevel(this.level);
    }
  }

  private bindEvents() {
    window.addEventListener('resize', this.onResize);
    window.addEventListener('keydown', this.onKeyDown);
    window.addEventListener('keyup', this.onKeyUp);
    document.addEventListener('pointerlockchange', this.onPointerLockChange);
    const dom = this.renderer.domElement;
    dom.addEventListener('mousedown', this.onMouseDown);
    window.addEventListener('mouseup', this.onMouseUp);
    window.addEventListener('mousemove', this.onMouseMove);
  }

  private onResize = () => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  private onPointerLockChange = () => {
    this.pointerLocked = document.pointerLockElement === this.renderer.domElement;
    this.emitStats();
  };

  private onMouseDown = (e: MouseEvent) => {
    soundEngine.unlock();
    if (this.modalOpen || !this.hasInteracted) return;
    if (e.button === 0) {
      this.swingHoldActive = true;
      if (!this.pointerLocked && e.target === this.renderer.domElement) {
        this.dragOrbitActive = true;
      }
    }
  };

  private onMouseUp = (e: MouseEvent) => {
    if (e.button === 0) {
      this.swingHoldActive = false;
      this.dragOrbitActive = false;
    }
  };

  private onMouseMove = (e: MouseEvent) => {
    if (this.modalOpen) return;
    if (!this.pointerLocked && !this.dragOrbitActive) return;
    this.camYaw -= e.movementX * 0.0024;
    this.camPitch = Math.max(-0.15, Math.min(0.95, this.camPitch + e.movementY * 0.0022));
  };

  private onKeyDown = (e: KeyboardEvent) => {
    if (e.target instanceof HTMLInputElement) return;
    this.keys.add(e.code);

    // Yield autopilot if player takes manual WASD control
    if (
      this.director.autopilotEnabled &&
      ['KeyW', 'KeyA', 'KeyS', 'KeyD', 'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(
        e.code,
      )
    ) {
      this.director.autopilotEnabled = false;
      this.emitStats();
    }

    if (e.code === 'KeyF') this.deliverAtSmelter();
    else if (e.code === 'KeyG') this.tossOresToRail();
    else if (e.code === 'KeyQ') this.triggerSurge();
    else if (e.code === 'KeyC') this.cycleMiner();
    else if (e.code === 'KeyR') this.toggleAutopilot();
    else if (e.code === 'Digit1') this.setPovMode('first');
    else if (e.code === 'Digit2') this.setPovMode('second');
    else if (e.code === 'Digit3') this.setPovMode('third');
    else if (e.code === 'KeyV') {
      const next: PovMode =
        this.povMode === 'third' ? 'first' : this.povMode === 'first' ? 'second' : 'third';
      this.setPovMode(next);
    }
  };

  private onKeyUp = (e: KeyboardEvent) => {
    this.keys.delete(e.code);
  };

  private getChainCount(): number {
    if (this.skills.has('chain3')) return 3;
    if (this.skills.has('chain2')) return 2;
    if (this.skills.has('chain1')) return 1;
    return 0;
  }

  private performSwing(aimX: number, aimZ: number) {
    const tool = TOOL_MAP[this.equippedTool];
    const surgeSpeed = this.surgeTimer > 0 ? 2.2 : 1.0;
    this.swingCooldown = (tool.isMotorized ? 0.2 : 0.42) / surgeSpeed;
    this.swingAnimTimer = 0.25;

    const reach = tool.swingRadius + this.upgrades.reach * 0.35;
    const power = tool.minePower * (1 + this.upgrades.pick_edge * 0.22);
    const { cracked, hitPrimary } = this.field.mineAt(
      this.playerPos.x,
      this.playerPos.z,
      aimX,
      aimZ,
      reach,
      power,
      this.unlockedZone,
      this.getChainCount(),
    );

    if (hitPrimary) {
      soundEngine.playPickHit();
      this.spawnParticles(hitPrimary.x, hitPrimary.z, 5, ORE_META[hitPrimary.kind].colorHex);
      this.targetOre = {
        kind: hitPrimary.kind,
        name: ORE_META[hitPrimary.kind].name,
        hp: hitPrimary.hp,
        maxHp: hitPrimary.maxHp,
        value: hitPrimary.value,
      };
    }

    if (cracked.length > 0) {
      if (cracked.length > this.bestChainBlast) this.bestChainBlast = cracked.length;

      let rareHit = false;
      for (const ore of cracked) {
        if (ore.kind === 'star_geode') rareHit = true;
        this.spawnOreDrop(ore);
        this.spawnParticles(ore.x, ore.z, 10, ORE_META[ore.kind].colorHex);
      }

      soundEngine.playOreCrack(rareHit);

      this.feverTimer = 4.6;
      this.feverProgress = Math.min(100, this.feverProgress + cracked.length * 16);
      if (this.feverProgress >= 100 && this.feverMult < 3) {
        this.feverMult = Number(Math.min(3, this.feverMult + 0.5).toFixed(1));
        this.feverProgress = 20;
        soundEngine.playComboChime(this.feverMult);
      }

      this.director.recordOreCracked(cracked.length, rareHit);
      this.syncOreTransforms();

      // Auto-respawn depth ring if >85% cleared so mining stays seamless
      if (this.field.getZoneClearedPct(this.unlockedZone) > 85) {
        this.field.respawnZone(this.unlockedZone);
        this.syncOreTransforms();
        this.onToast({
          title: `Depth ${this.unlockedZone} Veins Replenished`,
          subtitle: 'Fresh high-grade Minecraft ore seams crystallized!',
          tone: 'emerald',
        });
      }

      this.emitStats();
    }
  }

  private spawnOreDrop(ore: OreBlockNode) {
    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.45, 0.45, 0.45),
      new THREE.MeshLambertMaterial({ color: ORE_META[ore.kind].colorHex }),
    );
    mesh.position.set(ore.x, 0.7, ore.z);
    mesh.castShadow = true;
    this.scene.add(mesh);

    this.droppedOres.push({
      id: this.nextDropId++,
      kind: ore.kind,
      value: ore.value,
      xp: ore.xp,
      pos: mesh.position.clone(),
      vel: new THREE.Vector3((Math.random() - 0.5) * 4, 4.2, (Math.random() - 0.5) * 4),
      thrownToRail: false,
      mesh,
    });
  }

  private loop = () => {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(this.loop);

    const now = performance.now();
    const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTime) / 1000));
    this.lastTime = now;
    this.elapsed += dt;
    if (this.pointerLocked || this.touchPlayActive) {
      this.sessionPlaySeconds += dt;
    }

    this.envProps.lavaUniforms.uTime.value = this.elapsed;
    if (this.vaultMat) this.vaultMat.uniforms.uTime.value = this.elapsed;
    (this.envProps.smelterRing.material as THREE.MeshBasicMaterial).opacity =
      0.38 + Math.sin(this.elapsed * 3.5) * 0.14;

    // Loop Mine-Cart Orbit
    const cartSpeed = this.foundryUpgrades.rail_boost > 0 ? 0.95 : 0.48;
    this.cartAngle += dt * cartSpeed;
    const cartX = Math.cos(this.cartAngle) * 10.5;
    const cartZ = Math.sin(this.cartAngle) * 10.5;
    this.envProps.mineCart.position.set(cartX, 0.1, cartZ);
    this.envProps.mineCart.rotation.y = -this.cartAngle;

    // Flicker torches & spin fossils
    for (let i = 0; i < this.envProps.flameMeshes.length; i++) {
      this.envProps.flameMeshes[i].scale.y = 0.85 + Math.sin(this.elapsed * 11 + i) * 0.25;
    }
    for (const r of this.relicMarkers) {
      if (r.mesh.visible) {
        r.mesh.rotation.y += dt * 2.2;
        r.mesh.position.y = 0.8 + Math.sin(this.elapsed * 3) * 0.16;
      }
    }

    // Cooldowns & Adaptive Director
    if (this.swingCooldown > 0) this.swingCooldown = Math.max(0, this.swingCooldown - dt);
    if (this.swingAnimTimer > 0) this.swingAnimTimer = Math.max(0, this.swingAnimTimer - dt);
    if (this.stunnedTimer > 0) this.stunnedTimer = Math.max(0, this.stunnedTimer - dt);
    if (this.surgeTimer > 0) this.surgeTimer = Math.max(0, this.surgeTimer - dt);
    if (this.surgeCooldown > 0) this.surgeCooldown = Math.max(0, this.surgeCooldown - dt);
    if (this.feverTimer > 0) {
      this.feverTimer -= dt;
      if (this.feverTimer <= 0) {
        this.feverMult = 1;
        this.feverProgress = 0;
      }
    }

    this.director.step(dt);

    // Contracts timer (pause countdown while Shop/Journal/Splash is open)
    if (this.hasInteracted && !this.modalOpen) {
      if (this.contract) {
        this.contract.timeLeft -= dt;
        if (this.contract.timeLeft <= 0) {
          this.contract = null;
          this.contractDelay = 12;
        }
      } else {
        this.contractDelay -= dt;
        if (this.contractDelay <= 0) {
          const tgt = 8 + this.unlockedZone * 4;
          this.contract = {
            title: `Smelt ${tgt} Ores`,
            progress: 0,
            target: tgt,
            timeLeft: 55,
            rewardCash: 95 + this.unlockedZone * 75,
            rewardXp: 35 + this.unlockedZone * 18,
          };
        }
      }
    }

    this.updateMovementAndActions(dt);
    this.updateDropsAndRelics(dt);
    this.updateHelperBot(dt);
    this.updateParticles(dt);
    this.updateCamera(dt);

    this.envProps.smelterBoard.update(
      this.totalOresSmelted,
      Math.round(this.getOreValueMult() * 100),
      this.field.getZoneClearedPct(this.unlockedZone),
      this.bestChainBlast,
    );

    this.renderer.render(this.scene, this.camera);
  };

  private updateMovementAndActions(dt: number) {
    if (this.stunnedTimer > 0) {
      this.playerRig.updatePose(0, 0, this.elapsed, dt);
      return;
    }

    const tool = TOOL_MAP[this.equippedTool];
    const baseSpeed = tool.moveSpeed * (1 + this.upgrades.boots * 0.08);
    let moveX = 0;
    let moveZ = 0;
    let wantMine = this.swingHoldActive || this.touchMining || this.keys.has('KeyE');

    if (this.director.autopilotEnabled) {
      // Adaptive Auto-Miner Pilot AI!
      const bagCap = this.getBagCapacity();
      if (this.hazards.isPointInDanger(this.playerPos.x, this.playerPos.z)) {
        // Evade radially toward hub
        const len = Math.hypot(this.playerPos.x, this.playerPos.z) || 1;
        moveX = -this.playerPos.x / len;
        moveZ = -this.playerPos.z / len;
      } else if (this.bag.length >= bagCap) {
        const distHub = Math.hypot(this.playerPos.x, this.playerPos.z);
        if (distHub > 13 && this.bag.length >= 4) {
          this.tossOresToRail();
        }
        const len = distHub || 1;
        moveX = -this.playerPos.x / len;
        moveZ = -this.playerPos.z / len;
        if (distHub <= 6.2) this.deliverAtSmelter();
      } else {
        const tgt = this.director.pickBestTarget(
          this.playerPos.x,
          this.playerPos.z,
          this.field.blocks,
          this.unlockedZone,
        );
        if (tgt) {
          const dx = tgt.x - this.playerPos.x;
          const dz = tgt.z - this.playerPos.z;
          const d = Math.hypot(dx, dz) || 1;
          if (d > tool.swingRadius * 0.85) {
            moveX = dx / d;
            moveZ = dz / d;
          } else {
            this.playerYaw = Math.atan2(-dx, -dz);
            wantMine = true;
          }
        }
      }
    } else {
      const fX = -Math.sin(this.camYaw);
      const fZ = -Math.cos(this.camYaw);
      const rX = Math.cos(this.camYaw);
      const rZ = -Math.sin(this.camYaw);

      if (this.keys.has('KeyW') || this.keys.has('ArrowUp')) {
        moveX += fX;
        moveZ += fZ;
      }
      if (this.keys.has('KeyS') || this.keys.has('ArrowDown')) {
        moveX -= fX;
        moveZ -= fZ;
      }
      if (this.keys.has('KeyA') || this.keys.has('ArrowLeft')) {
        moveX -= rX;
        moveZ -= rZ;
      }
      if (this.keys.has('KeyD') || this.keys.has('ArrowRight')) {
        moveX += rX;
        moveZ += rZ;
      }
      if (Math.abs(this.touchMove.x) > 0.05 || Math.abs(this.touchMove.y) > 0.05) {
        moveX += rX * this.touchMove.x - fX * this.touchMove.y;
        moveZ += rZ * this.touchMove.x - fZ * this.touchMove.y;
      }
    }

    const moveMag = Math.hypot(moveX, moveZ);
    const sprint = this.keys.has('ShiftLeft') || this.keys.has('ShiftRight') ? 1.32 : 1.0;
    if (moveMag > 0.01) {
      const nx = moveX / moveMag;
      const nz = moveZ / moveMag;
      this.playerPos.x += nx * baseSpeed * sprint * dt;
      this.playerPos.z += nz * baseSpeed * sprint * dt;
      this.playerYaw = Math.atan2(-nx, -nz);
    }

    // Clamp inside safe cavern floor (radius 81 before lava trench, outside smelter core radius 3.4)
    const rCenter = Math.hypot(this.playerPos.x, this.playerPos.z);
    if (rCenter > 80) {
      this.playerPos.x *= 80 / rCenter;
      this.playerPos.z *= 80 / rCenter;
    } else if (rCenter < 3.4 && rCenter > 0.001) {
      this.playerPos.x *= 3.4 / rCenter;
      this.playerPos.z *= 3.4 / rCenter;
    }

    this.playerRig.root.position.copy(this.playerPos);
    this.playerRig.root.rotation.y = this.playerYaw;

    // Auto-smelt when entering smelter delivery ring
    if (this.bag.length > 0 && Math.hypot(this.playerPos.x, this.playerPos.z) <= 5.4) {
      this.deliverAtSmelter();
    }

    // Update target lock indicator on nearest ore block
    const aimX = -Math.sin(this.playerYaw);
    const aimZ = -Math.cos(this.playerYaw);
    const near = this.field.queryNear(
      this.playerPos.x,
      this.playerPos.z,
      tool.swingRadius + this.upgrades.reach * 0.35,
      this.unlockedZone,
    );
    if (near.length > 0) {
      const nearest = near[0];
      this.targetLockRing.position.set(nearest.x, 0.09, nearest.z);
      this.targetLockRing.visible = true;
      this.targetOre = {
        kind: nearest.kind,
        name: ORE_META[nearest.kind].name,
        hp: nearest.hp,
        maxHp: nearest.maxHp,
        value: nearest.value,
      };
    } else {
      this.targetLockRing.visible = false;
      this.targetOre = null;
    }

    if (wantMine && this.swingCooldown <= 0) {
      this.performSwing(aimX, aimZ);
    }

    const swingAlpha = this.swingAnimTimer > 0 ? this.swingAnimTimer / 0.25 : 0;
    this.playerRig.updatePose(moveMag * baseSpeed, swingAlpha, this.elapsed, dt);
  }

  private updateDropsAndRelics(dt: number) {
    const pickupRad = this.skills.has('auto_scoop') ? 3.5 : 2.3;
    const bagCap = this.getBagCapacity();

    for (let i = this.droppedOres.length - 1; i >= 0; i--) {
      const d = this.droppedOres[i];
      d.vel.y -= 18 * dt;
      d.pos.addScaledVector(d.vel, dt);
      if (d.pos.y < 0.35) {
        d.pos.y = 0.35;
        d.vel.y = 0;
        d.vel.x *= 0.78;
        d.vel.z *= 0.78;
      }
      d.mesh.position.copy(d.pos);
      d.mesh.rotation.y += dt * 2.5;

      // Rail Magnet catch -> shoots straight into Smelter!
      const railDist = Math.abs(Math.hypot(d.pos.x, d.pos.z) - 10.5);
      const magnetW = this.foundryUpgrades.rail_boost > 0 ? 4.2 : 2.8;
      if (d.thrownToRail && railDist <= magnetW && d.pos.y <= 1.35) {
        this.scene.remove(d.mesh);
        this.droppedOres.splice(i, 1);
        this.smeltBatch([{ kind: d.kind, value: d.value, xp: d.xp }]);
        continue;
      }

      // If thrown ore settled on ground outside rail catch, allow normal pickup again
      if (d.thrownToRail && d.pos.y <= 0.25 && Math.hypot(d.vel.x, d.vel.z) < 0.45) {
        d.thrownToRail = false;
      }

      // Player pickup
      if (
        this.bag.length < bagCap &&
        !d.thrownToRail &&
        Math.hypot(d.pos.x - this.playerPos.x, d.pos.z - this.playerPos.z) <= pickupRad
      ) {
        this.bag.push({ kind: d.kind, value: d.value, xp: d.xp });
        this.scene.remove(d.mesh);
        this.droppedOres.splice(i, 1);
        soundEngine.playPickup();
        this.spawnTrailParticles(
          d.pos.x,
          d.pos.y,
          d.pos.z,
          this.playerPos.x,
          this.playerPos.z,
          ORE_META[d.kind].colorHex,
          4,
        );
        this.playerRig.updateCarryVisual(this.bag.length, bagCap);
        this.emitStats();
      }
    }

    // Relic Collection
    for (const r of this.field.relics) {
      if (r.collected || !r.revealed) continue;
      if (Math.hypot(r.x - this.playerPos.x, r.z - this.playerPos.z) <= 2.4) {
        r.collected = true;
        this.foundRelics.add(r.def.id);
        const marker = this.relicMarkers.find((rm) => rm.id === r.def.id);
        if (marker) marker.mesh.visible = false;
        this.cash += r.def.rewardCash;
        this.totalEarned += r.def.rewardCash;
        this.grantXp(r.def.rewardXp);
        soundEngine.playRelic();
        this.onToast({
          title: `Fossil Discovered: ${r.def.name}`,
          subtitle: `+$${r.def.rewardCash} & +${r.def.rewardXp} XP`,
          tone: 'amber',
        });
        this.saveGame();
        this.emitStats();
      }
    }
  }

  private stepSingleCart(
    dt: number,
    pos: THREE.Vector3,
    carry: number,
    mesh: THREE.Group,
    speed: number,
    cap: number,
    pickOffset: number,
  ): number {
    if (carry < cap && this.droppedOres.length > 0) {
      const idx = Math.min(this.droppedOres.length - 1, pickOffset % this.droppedOres.length);
      const target = this.droppedOres[idx];
      const dx = target.pos.x - pos.x;
      const dz = target.pos.z - pos.z;
      const dist = Math.hypot(dx, dz) || 1;
      pos.x += (dx / dist) * speed * dt;
      pos.z += (dz / dist) * speed * dt;
      if (dist <= 1.4) {
        carry++;
        this.scene.remove(target.mesh);
        this.droppedOres.splice(idx, 1);
        if (carry >= cap) {
          const batch: CarriedOre[] = Array.from({ length: carry }, () => ({
            kind: target.kind,
            value: target.value,
            xp: target.xp,
          }));
          this.smeltBatch(batch);
          carry = 0;
        }
      }
    } else {
      const dist = Math.hypot(pos.x, pos.z) || 1;
      if (dist > 5.5) {
        pos.x -= (pos.x / dist) * speed * dt;
        pos.z -= (pos.z / dist) * speed * dt;
      }
    }
    mesh.position.copy(pos);
    return carry;
  }

  private updateHelperBot(dt: number) {
    if (!this.crewActive) return;
    const primary = this.cartFleet[0] ?? this.crewUpgrades;
    const overflowBoost = 1 + Math.max(0, this.cartFleet.length - 10) * 0.25;
    this.helperCarry = this.stepSingleCart(
      dt,
      this.helperPos,
      this.helperCarry,
      this.helperCartMesh,
      (7.5 + (primary.cart_speed || 0) * 2) * overflowBoost,
      Math.round((4 + (primary.cart_cap || 0) * 2) * overflowBoost),
      0,
    );

    for (let i = 0; i < this.extraHelperCarts.length; i++) {
      const unit = this.cartFleet[i + 1];
      const bot = this.extraHelperCarts[i];
      if (!unit) continue;
      bot.carry = this.stepSingleCart(
        dt,
        bot.pos,
        bot.carry,
        bot.mesh,
        7.5 + (unit.cart_speed || 0) * 2,
        4 + (unit.cart_cap || 0) * 2,
        i + 1,
      );
    }
  }

  private spawnParticles(wx: number, wz: number, count: number, colorHex: number) {
    let n = 0;
    for (let i = 0; i < this.particles.length && n < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        p.active = true;
        p.x = wx + (Math.random() - 0.5) * 0.6;
        p.y = 0.7;
        p.z = wz + (Math.random() - 0.5) * 0.6;
        p.vx = (Math.random() - 0.5) * 4.5;
        p.vy = 2.4 + Math.random() * 3.5;
        p.vz = (Math.random() - 0.5) * 4.5;
        p.life = 0;
        p.maxLife = 0.35 + Math.random() * 0.25;
        p.colorHex = colorHex;
        n++;
      }
    }
  }

  private spawnTrailParticles(
    sx: number,
    sy: number,
    sz: number,
    tx: number,
    tz: number,
    colorHex: number,
    count: number,
  ) {
    const dx = tx - sx;
    const dz = tz - sz;
    let n = 0;
    for (let i = 0; i < this.particles.length && n < count; i++) {
      const p = this.particles[i];
      if (!p.active) {
        const maxLife = 0.34 + n * 0.04;
        p.active = true;
        p.x = sx + (Math.random() - 0.5) * 0.25;
        p.y = sy;
        p.z = sz + (Math.random() - 0.5) * 0.25;
        p.vx = dx / maxLife + (Math.random() - 0.5) * 0.7;
        p.vy = 2.6 + Math.random() * 0.8;
        p.vz = dz / maxLife + (Math.random() - 0.5) * 0.7;
        p.life = 0;
        p.maxLife = maxLife;
        p.colorHex = colorHex;
        n++;
      }
    }
  }

  private syncRiftTelemetry() {
    const badges: string[] = [];
    if (this.totalOresSmelted >= 5) badges.push('First Ingot');
    if (this.crewActive) badges.push('Mine-Cart Crew');
    if (this.feverMult >= 2.0) badges.push('Fever x2');
    if (this.unlockedZone >= 4) badges.push('Deep Delver');
    if (this.bestChainBlast >= 3) badges.push('Chain Blaster');
    publishRiftTelemetry({
      gameId: 'deep-vein',
      title: 'Deep Vein',
      scoreLabel: 'Ores Smelted',
      scoreValue: this.totalOresSmelted,
      bestMilestone: this.unlockedZone,
      bestRunSec: this.bestRunSec,
      badges,
      updatedAt: new Date().toISOString(),
    });
  }

  private updateParticles(dt: number) {
    const c = new THREE.Color();
    for (let i = 0; i < this.particles.length; i++) {
      const p = this.particles[i];
      if (!p.active) {
        this.dummy.position.set(0, -100, 0);
        this.dummy.scale.setScalar(0.001);
        this.dummy.updateMatrix();
        this.particleMesh.setMatrixAt(i, this.dummy.matrix);
        continue;
      }
      p.life += dt;
      if (p.life >= p.maxLife) {
        p.active = false;
        continue;
      }
      p.vy -= 12 * dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.z += p.vz * dt;
      this.dummy.position.set(p.x, p.y, p.z);
      this.dummy.scale.setScalar(1 - p.life / p.maxLife);
      this.dummy.updateMatrix();
      this.particleMesh.setMatrixAt(i, this.dummy.matrix);
      this.particleMesh.setColorAt(i, c.setHex(p.colorHex));
    }
    this.particleMesh.instanceMatrix.needsUpdate = true;
    if (this.particleMesh.instanceColor) this.particleMesh.instanceColor.needsUpdate = true;
  }

  private updateCamera(dt: number) {
    if (this.povMode === 'first') {
      this.camera.position.set(this.playerPos.x, 1.7, this.playerPos.z);
      this.camera.lookAt(
        this.playerPos.x - Math.sin(this.camYaw) * 10,
        1.7 - Math.sin(this.camPitch) * 6,
        this.playerPos.z - Math.cos(this.camYaw) * 10,
      );
      return;
    }

    const dist = this.povMode === 'second' ? 4.2 : 9.2;
    const sign = this.povMode === 'second' ? -1 : 1;
    const targetCam = new THREE.Vector3(
      this.playerPos.x + sign * Math.sin(this.camYaw) * dist,
      2.6 + Math.sin(this.camPitch) * 4.5,
      this.playerPos.z + sign * Math.cos(this.camYaw) * dist,
    );
    this.camera.position.lerp(targetCam, Math.min(1, dt * 10));
    this.camera.lookAt(this.playerPos.x, 1.35, this.playerPos.z);
  }

  private emitStats() {
    this.onStats({
      cash: Math.round(this.cash),
      totalEarned: Math.round(this.totalEarned),
      totalOresSmelted: this.totalOresSmelted,
      level: this.level,
      xp: this.xp,
      xpToNext: xpNeededForLevel(this.level),
      skillPoints: this.skillPoints,
      minerId: this.minerId,
      equippedTool: this.equippedTool,
      unlockedTools: Array.from(this.unlockedTools),
      upgrades: { ...this.upgrades },
      foundryUpgrades: { ...this.foundryUpgrades },
      bagCount: this.bag.length,
      bagCapacity: this.getBagCapacity(),
      bagValue: Math.round(
        this.bag.reduce((s, o) => s + o.value * this.getOreValueMult(), 0),
      ),
      currentDepthZone: this.unlockedZone,
      unlockedZone: this.unlockedZone,
      zoneClearedPct: this.field.getZoneClearedPct(this.unlockedZone),
      bestChainBlast: this.bestChainBlast,
      skills: Array.from(this.skills),
      foundRelics: Array.from(this.foundRelics),
      crewActive: this.crewActive,
      crewUpgrades: { ...this.crewUpgrades },
      cartFleet: this.cartFleet.map((u) => ({ ...u })),
      feverMult: this.feverMult,
      feverProgress: this.feverProgress,
      surgeReady: this.skills.has('seismic_surge') && this.surgeCooldown <= 0,
      surgeCooldown: this.surgeCooldown,
      povMode: this.povMode,
      pointerLocked: this.pointerLocked,
      hasInteracted: this.hasInteracted || this.touchPlayActive,
      isTouchDevice: this.isTouchDevice,
      stunnedTimer: this.stunnedTimer,
      caveInAlertActive: false,
      geyserActive: false,
      targetOre: this.targetOre ? { ...this.targetOre } : null,
      contract: this.contract ? { ...this.contract } : null,
      adaptive: this.director.getSnapshot(),
    });
  }

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.onResize);
    window.removeEventListener('keydown', this.onKeyDown);
    window.removeEventListener('keyup', this.onKeyUp);
    document.removeEventListener('pointerlockchange', this.onPointerLockChange);
    this.renderer.domElement.removeEventListener('mousedown', this.onMouseDown);
    window.removeEventListener('mouseup', this.onMouseUp);
    window.removeEventListener('mousemove', this.onMouseMove);
    this.texPack.dispose();
    this.playerRig.dispose();
    this.envProps.smelterBoard.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
