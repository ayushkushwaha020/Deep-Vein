import React, { useEffect } from 'react';
import {
  FOUNDRY_UPGRADES,
  getUpgradeCost,
  MINE_CART_CREW_COST,
  MINERS,
  TOOLS,
  UPGRADES,
} from '../data/gameData';
import {
  FoundryUpgradeId,
  GameStatsSnapshot,
  MinerId,
  ToolId,
  UpgradeId,
} from '../types/game';
import { Bot, Check, Flame, Pickaxe, ShoppingBag, User, Wrench, X } from 'lucide-react';

interface ShopModalProps {
  stats: GameStatsSnapshot;
  onClose: () => void;
  onSelectMiner: (id: MinerId) => void;
  onBuyOrEquipTool: (id: ToolId) => void;
  onBuyUpgrade: (id: UpgradeId) => void;
  onBuyFoundryUpgrade: (id: FoundryUpgradeId) => void;
  onBuyCrew: () => void;
}

export const ShopModal: React.FC<ShopModalProps> = ({
  stats,
  onClose,
  onSelectMiner,
  onBuyOrEquipTool,
  onBuyUpgrade,
  onBuyFoundryUpgrade,
  onBuyCrew,
}) => {
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      aria-label="Quarry Supply & Smelter Shop"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl border border-stone-700/80 bg-stone-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <ShoppingBag className="h-5 w-5 text-purple-400" />
            <div>
              <h2 className="text-base font-extrabold text-white">Quarry Foundry &amp; Gear</h2>
              <p className="text-xs text-stone-400">
                Cash: <strong className="text-amber-300">${stats.cash.toLocaleString()}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Shop"
            className="rounded-lg border border-stone-800 bg-stone-900 p-2 text-stone-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 lg:grid-cols-2">
          {/* Left: Switch Miner + Pickaxes/Drills */}
          <div className="space-y-5">
            <div>
              <div className="mb-2.5 flex items-center justify-between">
                <span className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-400 uppercase">
                  <User className="h-4 w-4" />
                  Spelunker Character
                </span>
                <span className="text-[11px] text-stone-400">Free switch • Press [C]</span>
              </div>
              <div className="grid grid-cols-2 gap-2">
                {MINERS.map((m) => {
                  const active = stats.minerId === m.id;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onSelectMiner(m.id)}
                      className={`rounded-xl border p-2.5 text-left transition ${
                        active
                          ? 'border-sky-400 bg-sky-500/15'
                          : 'border-stone-800 bg-stone-900/70 hover:border-stone-600'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <div className="flex items-center gap-2">
                          <span
                            className="h-3.5 w-3.5 rounded-full border border-white/40"
                            style={{ backgroundColor: m.swatchHex }}
                          />
                          <span className="text-xs font-bold text-white">{m.name}</span>
                        </div>
                        {active && <Check className="h-3.5 w-3.5 text-sky-300" />}
                      </div>
                      <p className="mt-1 line-clamp-2 text-[10px] text-stone-400">{m.tagline}</p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-amber-400 uppercase">
                <Pickaxe className="h-4 w-4" />
                Pickaxes &amp; Bore Rigs
              </div>
              <div className="space-y-2">
                {TOOLS.map((t) => {
                  const unlocked = stats.unlockedTools.includes(t.id);
                  const equipped = stats.equippedTool === t.id;
                  const canAfford = stats.cash >= t.cost;
                  return (
                    <div
                      key={t.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900/75 p-3"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{t.name}</span>
                          <span className="text-[10px] text-emerald-300">Power {t.minePower}</span>
                        </div>
                        <p className="mt-0.5 text-[11px] text-stone-400">{t.tagline}</p>
                      </div>
                      <button
                        type="button"
                        disabled={!unlocked && !canAfford}
                        onClick={() => onBuyOrEquipTool(t.id)}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${
                          equipped
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : unlocked
                              ? 'bg-stone-700 text-white hover:bg-stone-600'
                              : canAfford
                                ? 'bg-amber-400 text-stone-950 hover:bg-amber-300'
                                : 'cursor-not-allowed bg-stone-800 text-stone-500'
                        }`}
                      >
                        {equipped ? 'Equipped' : unlocked ? 'Equip' : `$${t.cost.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right: Gear Upgrades + Foundry + Crew */}
          <div className="space-y-5">
            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-lime-400 uppercase">
                <Wrench className="h-4 w-4" />
                Miner Gear Upgrades
              </div>
              <div className="space-y-2">
                {UPGRADES.map((u) => {
                  const lvl = stats.upgrades[u.id] ?? 0;
                  const isMax = lvl >= u.maxLevel;
                  const cost = getUpgradeCost(u.baseCost, u.costScale, lvl);
                  const canAfford = stats.cash >= cost;
                  return (
                    <div
                      key={u.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900/75 p-2.5"
                    >
                      <div>
                        <div className="flex items-center gap-2">
                          <span className="text-xs font-bold text-white">{u.name}</span>
                          <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[10px] text-stone-300">
                            Lv {lvl}/{u.maxLevel}
                          </span>
                        </div>
                        <p className="text-[11px] text-stone-400">{u.tagline}</p>
                      </div>
                      <button
                        type="button"
                        disabled={isMax || !canAfford}
                        onClick={() => onBuyUpgrade(u.id)}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${
                          isMax
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : canAfford
                              ? 'bg-lime-400 text-stone-950 hover:bg-lime-300'
                              : 'cursor-not-allowed bg-stone-800 text-stone-500'
                        }`}
                      >
                        {isMax ? 'MAX' : `$${cost.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="mb-2.5 flex items-center gap-2 text-xs font-bold tracking-wider text-orange-400 uppercase">
                <Flame className="h-4 w-4" />
                Smelter Foundry &amp; Auto Cart
              </div>
              <div className="space-y-2">
                {FOUNDRY_UPGRADES.map((f) => {
                  const bought = (stats.foundryUpgrades[f.id] ?? 0) > 0;
                  const canAfford = stats.cash >= f.cost;
                  return (
                    <div
                      key={f.id}
                      className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900/75 p-2.5"
                    >
                      <div>
                        <div className="text-xs font-bold text-white">{f.name}</div>
                        <p className="text-[11px] text-stone-400">{f.tagline}</p>
                      </div>
                      <button
                        type="button"
                        disabled={bought || !canAfford}
                        onClick={() => onBuyFoundryUpgrade(f.id)}
                        className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${
                          bought
                            ? 'bg-emerald-500/20 text-emerald-300'
                            : canAfford
                              ? 'bg-orange-400 text-stone-950 hover:bg-orange-300'
                              : 'cursor-not-allowed bg-stone-800 text-stone-500'
                        }`}
                      >
                        {bought ? 'Active' : `$${f.cost.toLocaleString()}`}
                      </button>
                    </div>
                  );
                })}

                <div className="flex items-center justify-between gap-3 rounded-xl border border-sky-500/30 bg-sky-950/25 p-3">
                  <div>
                    <div className="flex items-center gap-1.5 text-xs font-bold text-sky-200">
                      <Bot className="h-4 w-4 text-sky-400" />
                      Autonomous Mine-Cart Bot
                    </div>
                    <p className="text-[11px] text-stone-400">
                      Automatically gathers dropped ore chips &amp; delivers to Smelter.
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={stats.crewActive || stats.cash < MINE_CART_CREW_COST}
                    onClick={onBuyCrew}
                    className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${
                      stats.crewActive
                        ? 'bg-emerald-500/20 text-emerald-300'
                        : stats.cash >= MINE_CART_CREW_COST
                          ? 'bg-sky-400 text-stone-950 hover:bg-sky-300'
                          : 'cursor-not-allowed bg-stone-800 text-stone-500'
                    }`}
                  >
                    {stats.crewActive ? 'Deployed' : `$${MINE_CART_CREW_COST}`}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
