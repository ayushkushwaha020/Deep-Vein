import * as THREE from 'three';

function hash2d(x: number, y: number, seed: number): number {
  const n = Math.sin(x * 127.1 + y * 311.7 + seed * 74.7) * 43758.5453;
  return n - Math.floor(n);
}

function makePixelTex(
  size: number,
  draw: (ctx: CanvasRenderingContext2D, s: number) => void,
  repeat = 1,
): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  if (ctx) draw(ctx, size);
  const tex = new THREE.CanvasTexture(canvas);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeat, repeat);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

export function createMinerShirtTexture(
  baseHex: string,
  darkHex: string,
  accentHex: string,
): THREE.CanvasTexture {
  return makePixelTex(16, (ctx) => {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 16, 16);
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        if (x % 4 === 0 && y % 4 === 0) {
          ctx.fillStyle = accentHex;
          ctx.fillRect(x, y, 2, 2);
        } else if (x % 4 === 0 || y % 4 === 0) {
          ctx.fillStyle = darkHex;
          ctx.fillRect(x, y, 1, 1);
        }
      }
    }
  });
}

function drawMinecraftOreBlock(
  ctx: CanvasRenderingContext2D,
  stoneHex: string,
  stoneDark: string,
  oreHex: string,
  oreBright: string,
  seed: number,
) {
  for (let y = 0; y < 16; y++) {
    for (let x = 0; x < 16; x++) {
      ctx.fillStyle = hash2d(x, y, seed) > 0.45 ? stoneHex : stoneDark;
      ctx.fillRect(x, y, 1, 1);
    }
  }
  const flecks = [
    [2, 3, 3, 2],
    [10, 2, 3, 3],
    [5, 7, 4, 3],
    [11, 10, 3, 3],
    [2, 11, 3, 2],
  ];
  flecks.forEach(([fx, fy, fw, fh]) => {
    ctx.fillStyle = oreHex;
    ctx.fillRect(fx, fy, fw, fh);
    ctx.fillStyle = oreBright;
    ctx.fillRect(fx, fy, Math.max(1, fw - 1), 1);
  });
}

export interface MineTexturePack {
  stoneFloor: THREE.CanvasTexture;
  coalOre: THREE.CanvasTexture;
  copperOre: THREE.CanvasTexture;
  goldOre: THREE.CanvasTexture;
  crystalOre: THREE.CanvasTexture;
  mythrilOre: THREE.CanvasTexture;
  geodeOre: THREE.CanvasTexture;
  smelterBrick: THREE.CanvasTexture;
  railWood: THREE.CanvasTexture;
  dispose: () => void;
}

export function createMineTexturePack(): MineTexturePack {
  const stoneFloor = makePixelTex(
    16,
    (ctx) => {
      const shades = ['#27272a', '#2e2e36', '#1f1f26', '#33333d'];
      for (let y = 0; y < 16; y++) {
        for (let x = 0; x < 16; x++) {
          ctx.fillStyle = shades[Math.floor(hash2d(x, y, 1) * shades.length)];
          ctx.fillRect(x, y, 1, 1);
        }
      }
    },
    36,
  );

  const coalOre = makePixelTex(16, (ctx) =>
    drawMinecraftOreBlock(ctx, '#52525b', '#3f3f46', '#18181b', '#27272a', 2),
  );
  const copperOre = makePixelTex(16, (ctx) =>
    drawMinecraftOreBlock(ctx, '#52525b', '#3f3f46', '#ea580c', '#fdba74', 3),
  );
  const goldOre = makePixelTex(16, (ctx) =>
    drawMinecraftOreBlock(ctx, '#475569', '#334155', '#eab308', '#fef08a', 4),
  );
  const crystalOre = makePixelTex(16, (ctx) =>
    drawMinecraftOreBlock(ctx, '#312e81', '#1e1b4b', '#a855f7', '#e9d5ff', 5),
  );
  const mythrilOre = makePixelTex(16, (ctx) =>
    drawMinecraftOreBlock(ctx, '#1e293b', '#0f172a', '#0ea5e9', '#bae6fd', 6),
  );
  const geodeOre = makePixelTex(16, (ctx) =>
    drawMinecraftOreBlock(ctx, '#064e3b', '#022c22', '#10b981', '#a7f3d0', 7),
  );

  const smelterBrick = makePixelTex(
    16,
    (ctx) => {
      ctx.fillStyle = '#44403c';
      ctx.fillRect(0, 0, 16, 16);
      for (let row = 0; row < 4; row++) {
        const y = row * 4;
        const off = row % 2 === 0 ? 0 : 4;
        for (let x = -4; x < 16; x += 8) {
          ctx.fillStyle = (x + row) % 3 === 0 ? '#78716c' : '#57534e';
          ctx.fillRect(x + off + 1, y + 1, 6, 2);
        }
      }
    },
    2,
  );

  const railWood = makePixelTex(16, (ctx) => {
    for (let y = 0; y < 16; y++) {
      for (let x = 0; x < 16; x++) {
        ctx.fillStyle = x % 4 === 0 ? '#5c3317' : '#854d27';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  });

  return {
    stoneFloor,
    coalOre,
    copperOre,
    goldOre,
    crystalOre,
    mythrilOre,
    geodeOre,
    smelterBrick,
    railWood,
    dispose: () => {
      stoneFloor.dispose();
      coalOre.dispose();
      copperOre.dispose();
      goldOre.dispose();
      crystalOre.dispose();
      mythrilOre.dispose();
      geodeOre.dispose();
      smelterBrick.dispose();
      railWood.dispose();
    },
  };
}

export class SmelterDisplayBoard {
  public readonly canvas: HTMLCanvasElement;
  public readonly texture: THREE.CanvasTexture;
  private ctx: CanvasRenderingContext2D | null;
  private lastKey = '';

  constructor() {
    this.canvas = document.createElement('canvas');
    this.canvas.width = 320;
    this.canvas.height = 140;
    this.ctx = this.canvas.getContext('2d');
    this.texture = new THREE.CanvasTexture(this.canvas);
    this.texture.magFilter = THREE.NearestFilter;
    this.texture.minFilter = THREE.NearestFilter;
    this.update(0, 100, 0, 0);
  }

  public update(smelted: number, oreMultiplierPct: number, clearedPct: number, bestChain: number) {
    const key = `${smelted}|${oreMultiplierPct}|${Math.round(clearedPct)}|${bestChain}`;
    if (key === this.lastKey || !this.ctx) return;
    this.lastKey = key;

    const c = this.ctx;
    c.fillStyle = '#140f1d';
    c.fillRect(0, 0, 320, 140);
    c.strokeStyle = '#a855f7';
    c.lineWidth = 4;
    c.strokeRect(4, 4, 312, 132);

    c.fillStyle = '#38bdf8';
    c.font = 'bold 18px monospace';
    c.fillText('DEEP VEIN SMELTER', 18, 32);

    c.fillStyle = '#f8fafc';
    c.font = 'bold 16px monospace';
    c.fillText(`SMELTED : ${smelted}`, 18, 62);
    c.fillText(`VALUE   : ${oreMultiplierPct}%`, 18, 86);
    c.fillText(`CLEARED : ${Math.round(clearedPct)}%  CHAIN:${bestChain}`, 18, 112);

    this.texture.needsUpdate = true;
  }

  public dispose() {
    this.texture.dispose();
  }
}
