import { lazy, Suspense, useCallback, useEffect, useRef, useState } from 'react';
import { soundEngine } from './audio/soundEngine';
import { HUD } from './components/HUD';
import { MobileControls } from './components/MobileControls';
import { ToastFeed } from './components/ToastFeed';
import { DeepVeinScene } from './engine/DeepVeinScene';
import {
  CrewUpgradeId,
  FoundryUpgradeId,
  GameStatsSnapshot,
  MinerId,
  PovMode,
  ToastItem,
  ToolId,
  UpgradeId,
} from './types/game';

const ShopModal = lazy(() =>
  import('./components/ShopModal').then((m) => ({ default: m.ShopModal })),
);
const JournalModal = lazy(() =>
  import('./components/JournalModal').then((m) => ({ default: m.JournalModal })),
);

const INITIAL_STATS: GameStatsSnapshot = {
  cash: 0,
  totalEarned: 0,
  totalOresSmelted: 0,
  level: 1,
  xp: 0,
  xpToNext: 45,
  skillPoints: 0,
  minerId: 'flint_digger',
  equippedTool: 'iron_pick',
  unlockedTools: ['iron_pick'],
  upgrades: { pick_edge: 0, reach: 0, satchel: 0, refinery: 0, boots: 0 },
  foundryUpgrades: { bellows: 0, rail_boost: 0, ingot_press: 0 },
  bagCount: 0,
  bagCapacity: 6,
  bagValue: 0,
  currentDepthZone: 1,
  unlockedZone: 1,
  zoneClearedPct: 0,
  bestChainBlast: 0,
  skills: [],
  foundRelics: [],
  crewActive: false,
  crewUpgrades: { cart_speed: 0, cart_cap: 0 },
  cartFleet: [],
  feverMult: 1,
  feverProgress: 0,
  surgeReady: false,
  surgeCooldown: 0,
  povMode: 'third',
  pointerLocked: false,
  hasInteracted: false,
  isTouchDevice: false,
  stunnedTimer: 0,
  caveInAlertActive: false,
  geyserActive: false,
  targetOre: null,
  contract: null,
  adaptive: {
    styleLabel: 'Adaptive Explorer',
    skillRating: 42,
    rareSpawnBoostPct: 18,
    veinRushActive: false,
    autopilotEnabled: false,
  },
};

export function App() {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<DeepVeinScene | null>(null);

  const [stats, setStats] = useState<GameStatsSnapshot>(INITIAL_STATS);
  const [modal, setModal] = useState<'shop' | 'journal' | null>(null);
  const [muted, setMuted] = useState(false);
  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const pushToast = useCallback((toast: Omit<ToastItem, 'id'>) => {
    const id = Date.now() + Math.floor(Math.random() * 1000);
    setToasts((prev) => [...prev.slice(-2), { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((item) => item.id !== id));
    }, 3200);
  }, []);

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const engine = new DeepVeinScene(el, setStats, pushToast);
    sceneRef.current = engine;
    return () => {
      engine.dispose();
      sceneRef.current = null;
    };
  }, [pushToast]);

  useEffect(() => {
    sceneRef.current?.setModalOpen(modal !== null);
  }, [modal]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.code === 'Escape' && modal !== null) {
        setModal(null);
      } else if (e.code === 'KeyB') {
        setModal((m) => (m === 'shop' ? null : 'shop'));
      } else if (e.code === 'KeyJ') {
        setModal((m) => (m === 'journal' ? null : 'journal'));
      } else if (e.code === 'KeyM') {
        setMuted(soundEngine.toggleMute());
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [modal]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-stone-950">
      <div ref={containerRef} className="h-full w-full" />

      <MobileControls
        visible={stats.isTouchDevice && stats.hasInteracted && modal === null}
        bagCount={stats.bagCount}
        surgeReady={stats.surgeReady}
        onMove={(x, y) => sceneRef.current?.setTouchMove(x, y)}
        onMining={(active) => sceneRef.current?.setTouchMining(active)}
        onToss={() => sceneRef.current?.tossOresToRail()}
        onSurge={() => sceneRef.current?.triggerSurge()}
      />

      <HUD
        stats={stats}
        muted={muted}
        onEnterPlay={() => sceneRef.current?.requestPlay()}
        onOpenShop={() => {
          sceneRef.current?.exitPlay();
          setModal('shop');
        }}
        onOpenJournal={() => {
          sceneRef.current?.exitPlay();
          setModal('journal');
        }}
        onToggleMute={() => setMuted(soundEngine.toggleMute())}
        onCycleMiner={() => sceneRef.current?.cycleMiner()}
        onToggleAutopilot={() => sceneRef.current?.toggleAutopilot()}
        onSetPov={(m: PovMode) => sceneRef.current?.setPovMode(m)}
        onUnlockDepth={() => sceneRef.current?.unlockNextDepth()}
        onDeliver={() => sceneRef.current?.deliverAtSmelter()}
        onToss={() => sceneRef.current?.tossOresToRail()}
        onSurge={() => sceneRef.current?.triggerSurge()}
      />

      <ToastFeed toasts={toasts} />

      {modal === 'shop' && (
        <Suspense fallback={null}>
          <ShopModal
            stats={stats}
            onClose={() => setModal(null)}
            onSelectMiner={(id: MinerId) => sceneRef.current?.setMiner(id)}
            onBuyOrEquipTool={(id: ToolId) => sceneRef.current?.buyOrEquipTool(id)}
            onBuyUpgrade={(id: UpgradeId) => sceneRef.current?.buyUpgrade(id)}
            onBuyFoundryUpgrade={(id: FoundryUpgradeId) => sceneRef.current?.buyFoundryUpgrade(id)}
            onBuyCrew={() => sceneRef.current?.buyMineCartCrew()}
            onBuyCartUpgrade={(id: CrewUpgradeId, unitIdx?: number) =>
              sceneRef.current?.buyCartUpgrade(id, unitIdx)
            }
          />
        </Suspense>
      )}

      {modal === 'journal' && (
        <Suspense fallback={null}>
          <JournalModal
            stats={stats}
            onClose={() => setModal(null)}
            onUnlockSkill={(id) => sceneRef.current?.unlockSkill(id)}
          />
        </Suspense>
      )}
    </div>
  );
}

export default App;
