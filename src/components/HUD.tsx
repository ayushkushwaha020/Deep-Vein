import React, { useState } from 'react';
import { getZoneUnlockCost, MINER_MAP, TOTAL_DEPTH_ZONES } from '../data/gameData';
import { GameStatsSnapshot, PovMode } from '../types/game';
import {
  BookOpen,
  Bot,
  Flame,
  HelpCircle,
  Layers,
  Pickaxe,
  Play,
  SendHorizontal,
  ShoppingBag,
  TriangleAlert,
  User,
  Volume2,
  VolumeX,
  X,
  Zap,
} from 'lucide-react';

interface HUDProps {
  stats: GameStatsSnapshot;
  muted: boolean;
  onEnterPlay: () => void;
  onOpenShop: () => void;
  onOpenJournal: () => void;
  onToggleMute: () => void;
  onCycleMiner: () => void;
  onToggleAutopilot: () => void;
  onSetPov: (mode: PovMode) => void;
  onUnlockDepth: () => void;
  onDeliver: () => void;
  onToss: () => void;
  onSurge: () => void;
}

export const HUD: React.FC<HUDProps> = ({
  stats,
  muted,
  onEnterPlay,
  onOpenShop,
  onOpenJournal,
  onToggleMute,
  onCycleMiner,
  onToggleAutopilot,
  onSetPov,
  onUnlockDepth,
  onDeliver,
  onToss,
  onSurge,
}) => {
  const nextZone = stats.unlockedZone + 1;
  const nextZoneCost = getZoneUnlockCost(nextZone);
  const canUnlockDepth = stats.unlockedZone < TOTAL_DEPTH_ZONES && stats.cash >= nextZoneCost;
  const [helpOpen, setHelpOpen] = useState(false);

  return (
    <div className="pointer-events-none fixed inset-0 z-20 flex flex-col justify-between p-3 sm:p-4">
      {/* Top Bar */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col items-start gap-2">
          <div className="pointer-events-auto flex flex-wrap items-center gap-2.5 rounded-xl border border-purple-400/35 bg-stone-950/85 px-3.5 py-2 shadow-xl backdrop-blur-md">
            <div className="border-r border-stone-800 pr-2.5">
              <div className="text-[10px] font-bold text-stone-400 uppercase">Cash</div>
              <div className="text-sm font-black text-amber-300">${stats.cash.toLocaleString()}</div>
            </div>
            <div className="border-r border-stone-800 pr-2.5">
              <div className="text-[10px] font-bold text-stone-400 uppercase">
                Lv {stats.level}
              </div>
              <div className="text-xs font-bold text-emerald-300">
                {stats.xp}/{stats.xpToNext} XP
              </div>
            </div>
            <div className="border-r border-stone-800 pr-2.5">
              <div className="text-[10px] font-bold text-stone-400 uppercase">Satchel</div>
              <div className="text-xs font-extrabold text-white">
                {stats.bagCount}/{stats.bagCapacity}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold text-stone-400 uppercase">
                Depth {stats.unlockedZone}/{TOTAL_DEPTH_ZONES}
              </div>
              <div className="text-xs font-bold text-purple-300">
                {Math.round(stats.zoneClearedPct)}% Mined
              </div>
            </div>
            {stats.feverMult > 1 && (
              <div className="flex items-center gap-1 rounded-full border border-orange-500/40 bg-orange-500/20 px-2.5 py-0.5 text-xs font-black text-orange-300">
                <Flame className="h-3.5 w-3.5" />
                {stats.feverMult}x
              </div>
            )}
          </div>

          {stats.hasInteracted && stats.contract && (
            <div className="pointer-events-none w-60 rounded-xl border border-purple-400/45 bg-stone-950/85 px-3 py-2 shadow-xl backdrop-blur-md">
              <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-purple-300">
                <span>Contract • +${stats.contract.rewardCash}</span>
                <span className="rounded bg-stone-900 px-1.5 py-0.5 text-stone-200">
                  {Math.ceil(stats.contract.timeLeft)}s
                </span>
              </div>
              <div className="mt-0.5 text-xs font-semibold text-stone-100">
                {stats.contract.title} ({stats.contract.progress}/{stats.contract.target})
              </div>
            </div>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-1.5">
          {/* Adaptive AI Auto-Miner Button */}
          <button
            type="button"
            onClick={onToggleAutopilot}
            title="Toggle Adaptive Learning Auto-Miner AI (R)"
            className={`flex items-center gap-1.5 rounded-full border px-3 py-2 text-xs font-extrabold backdrop-blur-md transition ${
              stats.adaptive.autopilotEnabled
                ? 'border-emerald-400 bg-emerald-500/20 text-emerald-200'
                : 'border-stone-700/70 bg-stone-950/80 text-stone-200 hover:border-sky-400'
            }`}
          >
            <Bot className="h-4 w-4 text-sky-400" />
            <span className="hidden sm:inline">
              {stats.adaptive.autopilotEnabled ? 'AI Playing' : 'AI Pilot'}
            </span>
            <span className="text-[10px] text-stone-400">[R]</span>
          </button>

          <button
            type="button"
            onClick={onCycleMiner}
            title={`Switch Miner: ${MINER_MAP[stats.minerId].name} (C)`}
            className="flex items-center gap-1.5 rounded-full border border-stone-700/70 bg-stone-950/80 px-3 py-2 text-xs font-bold text-stone-100 backdrop-blur-md hover:border-sky-400"
          >
            <User className="h-4 w-4 text-sky-400" />
            <span className="hidden md:inline">{MINER_MAP[stats.minerId].name}</span>
            <span className="text-[10px] text-stone-400">[C]</span>
          </button>

          <button
            type="button"
            onClick={onOpenShop}
            className="flex items-center gap-1.5 rounded-full border border-stone-700/70 bg-stone-950/80 px-3 py-2 text-xs font-bold text-stone-100 backdrop-blur-md hover:border-amber-400"
          >
            <ShoppingBag className="h-4 w-4 text-amber-400" />
            <span className="hidden sm:inline">Shop</span>
            <span className="text-[10px] text-stone-400">[B]</span>
          </button>

          <button
            type="button"
            onClick={onOpenJournal}
            className="relative flex items-center gap-1.5 rounded-full border border-stone-700/70 bg-stone-950/80 px-3 py-2 text-xs font-bold text-stone-100 backdrop-blur-md hover:border-emerald-400"
          >
            <BookOpen className="h-4 w-4 text-emerald-400" />
            <span className="hidden sm:inline">Skills</span>
            {stats.skillPoints > 0 && (
              <span className="absolute -top-1 -right-1 flex h-4 w-4 items-center justify-center rounded-full bg-amber-400 text-[10px] font-black text-stone-950">
                {stats.skillPoints}
              </span>
            )}
          </button>

          <div className="hidden rounded-full border border-stone-700/70 bg-stone-950/80 p-1 backdrop-blur-md md:flex">
            {(['first', 'second', 'third'] as PovMode[]).map((m, idx) => (
              <button
                key={m}
                type="button"
                onClick={() => onSetPov(m)}
                className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                  stats.povMode === m ? 'bg-purple-500 text-white' : 'text-stone-400'
                }`}
              >
                {idx + 1}P
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={() => setHelpOpen((v) => !v)}
            title="Controls & How to Play"
            className="flex items-center gap-1 rounded-full border border-emerald-500/40 bg-stone-950/80 px-2.5 py-2 text-xs font-bold text-emerald-300 backdrop-blur-md hover:border-emerald-400"
          >
            <HelpCircle className="h-4 w-4" />
            <span className="hidden sm:inline">Controls</span>
          </button>

          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute audio' : 'Mute audio'}
            className="rounded-full border border-stone-700/70 bg-stone-950/80 p-2 text-stone-300 backdrop-blur-md hover:text-white"
          >
            {muted ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
          </button>
        </div>
      </div>

      {/* 1P Center Crosshair (zero center overlap in 3P) */}
      {stats.hasInteracted && stats.povMode === 'first' && (
        <div className="pointer-events-none fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2">
          <div
            className={`h-2.5 w-2.5 rounded-full border-2 transition ${
              stats.targetOre ? 'border-amber-300 bg-amber-300/25 scale-125' : 'border-white/55'
            }`}
          />
        </div>
      )}

      {/* Entry Splash */}
      {!stats.hasInteracted && (
        <div className="pointer-events-auto mx-auto my-auto max-w-md rounded-3xl border border-purple-500/35 bg-stone-950/90 p-6 text-center shadow-2xl backdrop-blur-xl">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-purple-400/40 bg-purple-500/15 text-purple-300">
            <Pickaxe className="h-6 w-6" />
          </div>
          <h1 className="mt-3 text-3xl font-black tracking-tight text-white">DEEP VEIN</h1>
          <p className="mt-2 text-xs leading-relaxed text-stone-300">
            Minecraft-style 3D cavern mining! Switch camera POVs <strong>[1/2/3]</strong>,
            unlock <strong>Chain-Blast</strong> in Skills <strong>[J]</strong>, toss ore onto rails{' '}
            <strong>[G]</strong>, or engage <strong>AI Pilot [R]</strong>.
          </p>
          <div className="mt-3 grid grid-cols-2 gap-2 text-left text-[11px] text-stone-300">
            <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
              <span className="font-bold text-amber-300">WASD + Shift</span> — Walk / Sprint
            </div>
            <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
              <span className="font-bold text-amber-300">Left Click / E</span> — Mine Ore
            </div>
            <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
              <span className="font-bold text-emerald-300">F / G</span> — Smelt / Rail Toss
            </div>
            <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
              <span className="font-bold text-cyan-300">R / C / B / J</span> — AI / Hero / Shop / Skills
            </div>
          </div>
          <button
            type="button"
            onClick={onEnterPlay}
            className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-2xl bg-purple-500 px-5 py-3 text-xs font-black tracking-wider text-white uppercase hover:bg-purple-400"
          >
            <Play className="h-4 w-4 fill-current" />
            Enter the Cavern
          </button>
        </div>
      )}

      {helpOpen && (
        <div
          className="pointer-events-auto fixed inset-0 z-40 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
          onClick={(e) => {
            if (e.target === e.currentTarget) setHelpOpen(false);
          }}
        >
          <div className="w-full max-w-md rounded-2xl border border-stone-700 bg-stone-950 p-5 shadow-2xl">
            <div className="flex items-center justify-between border-b border-stone-800 pb-3">
              <h3 className="text-sm font-extrabold text-white">Controls — Deep Vein</h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-lg bg-stone-800 p-1.5 text-stone-300 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-4 grid grid-cols-2 gap-2 text-left text-[11px] text-stone-300">
              <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
                <span className="font-bold text-amber-300">WASD + Shift</span> — Walk / Sprint
              </div>
              <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
                <span className="font-bold text-amber-300">Left Click / E</span> — Mine Ore
              </div>
              <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
                <span className="font-bold text-emerald-300">F at Smelter</span> — Deliver &amp; Smelt
              </div>
              <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
                <span className="font-bold text-emerald-300">G Key</span> — Toss Ore to Rail
              </div>
              <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
                <span className="font-bold text-cyan-300">R / Q / C</span> — AI Pilot / Surge / Hero
              </div>
              <div className="rounded-lg bg-stone-900/90 px-2.5 py-1.5">
                <span className="font-bold text-cyan-300">B / J / 1-3</span> — Shop / Skills / POV
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Target Ore & Action Bar (unobstructed center view!) */}
      <div className="flex flex-col gap-2">
        {(stats.caveInAlertActive || stats.targetOre) && (
          <div className="pointer-events-none flex flex-col items-center gap-1.5">
            {stats.caveInAlertActive && (
              <div className="flex items-center gap-2 rounded-full border border-rose-500 bg-rose-950/90 px-4 py-1.5 text-xs font-black text-rose-200 shadow-lg">
                <TriangleAlert className="h-4 w-4 text-rose-400" />
                CAVE-IN WARNING — DODGE RED ZONE!
              </div>
            )}
            {stats.targetOre && (
              <div className="w-60 rounded-xl border border-stone-700/80 bg-stone-950/85 px-3 py-1.5 shadow-xl backdrop-blur-md">
                <div className="flex items-center justify-between text-[11px] font-bold text-white">
                  <span>{stats.targetOre.name}</span>
                  <span className="text-amber-300">${stats.targetOre.value}</span>
                </div>
                <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-stone-800">
                  <div
                    className="h-full bg-emerald-400 transition-all"
                    style={{
                      width: `${Math.max(0, Math.min(100, (stats.targetOre.hp / stats.targetOre.maxHp) * 100))}%`,
                    }}
                  />
                </div>
              </div>
            )}
          </div>
        )}

        <div className="flex flex-wrap items-end justify-between gap-2">
        <div className="pointer-events-auto rounded-xl border border-stone-800 bg-stone-950/80 px-3 py-1.5 text-[11px] text-stone-300 backdrop-blur-md">
          AI Rating: <strong className="text-emerald-300">{stats.adaptive.skillRating}/100</strong> •{' '}
          Geode Boost: <strong className="text-amber-300">+{stats.adaptive.rareSpawnBoostPct}%</strong>
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center gap-2">
          {stats.bagCount > 0 && (
            <>
              <button
                type="button"
                onClick={onDeliver}
                className="rounded-xl border border-orange-500/50 bg-orange-500/20 px-3.5 py-2 text-xs font-extrabold text-orange-200 backdrop-blur-md hover:bg-orange-500/35"
              >
                Smelt [F] (${stats.bagValue})
              </button>
              <button
                type="button"
                onClick={onToss}
                className="inline-flex items-center gap-1 rounded-xl border border-sky-400/50 bg-sky-500/20 px-3.5 py-2 text-xs font-extrabold text-sky-200 backdrop-blur-md hover:bg-sky-500/35"
              >
                <SendHorizontal className="h-3.5 w-3.5" />
                Rail Toss [G]
              </button>
            </>
          )}

          {stats.skills.includes('seismic_surge') && (
            <button
              type="button"
              disabled={!stats.surgeReady}
              onClick={onSurge}
              className={`inline-flex items-center gap-1 rounded-xl border px-3.5 py-2 text-xs font-extrabold backdrop-blur-md ${
                stats.surgeReady
                  ? 'border-purple-400 bg-purple-500/25 text-purple-200'
                  : 'border-stone-800 bg-stone-950/75 text-stone-500'
              }`}
            >
              <Zap className="h-3.5 w-3.5" />
              {stats.surgeReady ? 'Surge [Q]' : `${Math.ceil(stats.surgeCooldown)}s`}
            </button>
          )}

          {stats.unlockedZone < TOTAL_DEPTH_ZONES && (
            <button
              type="button"
              disabled={!canUnlockDepth}
              onClick={onUnlockDepth}
              className={`inline-flex items-center gap-1.5 rounded-xl px-4 py-2 text-xs font-black uppercase ${
                canUnlockDepth
                  ? 'bg-emerald-400 text-stone-950 shadow-lg hover:bg-emerald-300'
                  : 'border border-stone-800 bg-stone-950/80 text-stone-400'
              }`}
            >
              <Layers className="h-3.5 w-3.5" />
              Depth {nextZone}: ${nextZoneCost.toLocaleString()}
            </button>
          )}
        </div>
        </div>
      </div>
    </div>
  );
};
