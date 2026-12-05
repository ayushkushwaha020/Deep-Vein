import React, { useEffect } from 'react';
import { RELICS, SKILLS } from '../data/gameData';
import { GameStatsSnapshot } from '../types/game';
import { BookOpen, BrainCircuit, Check, Compass, Lock, X } from 'lucide-react';

interface JournalModalProps {
  stats: GameStatsSnapshot;
  onClose: () => void;
  onUnlockSkill: (id: string) => void;
}

export const JournalModal: React.FC<JournalModalProps> = ({
  stats,
  onClose,
  onUnlockSkill,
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
      aria-label="Spelunker Skills, Fossils and Adaptive AI"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-4xl flex-col overflow-hidden rounded-2xl border border-stone-700/80 bg-stone-950 shadow-2xl">
        <div className="flex items-center justify-between border-b border-stone-800 px-5 py-4">
          <div className="flex items-center gap-3">
            <BookOpen className="h-5 w-5 text-emerald-400" />
            <div>
              <h2 className="text-base font-extrabold text-white">
                Skills Journal, Fossils &amp; Adaptive AI
              </h2>
              <p className="text-xs text-stone-400">
                Available Skill Points:{' '}
                <strong className="text-amber-300">{stats.skillPoints}</strong> • Best
                Chain-Blast: <strong className="text-sky-300">{stats.bestChainBlast}</strong>
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close Journal"
            className="rounded-lg border border-stone-800 bg-stone-900 p-2 text-stone-300 hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="grid flex-1 grid-cols-1 gap-6 overflow-y-auto p-5 lg:grid-cols-2">
          <div>
            <div className="mb-3 text-xs font-bold tracking-wider text-emerald-400 uppercase">
              Cavern Skills (Chain-Blast &amp; Tools)
            </div>
            <div className="space-y-2.5">
              {SKILLS.map((sk) => {
                const owned = stats.skills.includes(sk.id);
                const reqMet = !sk.requires || stats.skills.includes(sk.requires);
                const canBuy = !owned && reqMet && stats.skillPoints >= sk.cost;
                return (
                  <div
                    key={sk.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-800 bg-stone-900/75 p-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="rounded bg-stone-800 px-1.5 py-0.5 text-[10px] font-bold text-purple-300">
                          {sk.branch}
                        </span>
                        <span className="text-xs font-bold text-white">{sk.name}</span>
                      </div>
                      <p className="mt-1 text-[11px] text-stone-400">{sk.description}</p>
                    </div>
                    <button
                      type="button"
                      disabled={owned || !canBuy}
                      onClick={() => onUnlockSkill(sk.id)}
                      className={`shrink-0 rounded-lg px-3 py-1.5 text-xs font-bold ${
                        owned
                          ? 'bg-emerald-500/20 text-emerald-300'
                          : canBuy
                            ? 'bg-amber-400 text-stone-950 hover:bg-amber-300'
                            : 'cursor-not-allowed bg-stone-800 text-stone-500'
                      }`}
                    >
                      {owned ? (
                        <Check className="h-4 w-4" />
                      ) : !reqMet ? (
                        <Lock className="h-4 w-4" />
                      ) : (
                        `${sk.cost} SP`
                      )}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="space-y-5">
            {/* Adaptive Learning AI Telemetry */}
            <div className="rounded-2xl border border-sky-500/35 bg-sky-950/20 p-4">
              <div className="flex items-center gap-2 text-xs font-bold tracking-wider text-sky-300 uppercase">
                <BrainCircuit className="h-4 w-4" />
                Adaptive Learning Telemetry
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2.5 text-xs">
                <div className="rounded-xl bg-stone-900/80 p-2.5">
                  <div className="text-[10px] text-stone-400">PROFILE</div>
                  <div className="font-bold text-white">{stats.adaptive.styleLabel}</div>
                </div>
                <div className="rounded-xl bg-stone-900/80 p-2.5">
                  <div className="text-[10px] text-stone-400">LEARNED SKILL INDEX</div>
                  <div className="font-bold text-emerald-300">
                    {stats.adaptive.skillRating}/100
                  </div>
                </div>
                <div className="rounded-xl bg-stone-900/80 p-2.5">
                  <div className="text-[10px] text-stone-400">GEODE BOOST</div>
                  <div className="font-bold text-amber-300">
                    +{stats.adaptive.rareSpawnBoostPct}%
                  </div>
                </div>
                <div className="rounded-xl bg-stone-900/80 p-2.5">
                  <div className="text-[10px] text-stone-400">AUTO-MINER [R]</div>
                  <div className="font-bold text-sky-300">
                    {stats.adaptive.autopilotEnabled ? 'RUNNING' : 'MANUAL'}
                  </div>
                </div>
              </div>
            </div>

            <div>
              <div className="mb-3 flex items-center gap-2 text-xs font-bold tracking-wider text-amber-400 uppercase">
                <Compass className="h-4 w-4" />
                Cavern Fossils &amp; Relics ({stats.foundRelics.length}/{RELICS.length})
              </div>
              <div className="space-y-2">
                {RELICS.map((r) => {
                  const found = stats.foundRelics.includes(r.id);
                  return (
                    <div
                      key={r.id}
                      className={`rounded-xl border p-3 ${
                        found
                          ? 'border-amber-500/40 bg-amber-500/10'
                          : 'border-stone-800 bg-stone-900/60'
                      }`}
                    >
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-bold text-white">{r.name}</span>
                        <span className="text-[10px] text-stone-400">
                          {found ? 'Recovered' : `Depth ${r.zoneReq}`}
                        </span>
                      </div>
                      <p className="mt-1 text-[11px] text-stone-400">{r.lore}</p>
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
};
