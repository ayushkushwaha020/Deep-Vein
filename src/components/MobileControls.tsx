import React, { useRef } from 'react';
import { SendHorizontal, Zap } from 'lucide-react';

interface MobileControlsProps {
  visible: boolean;
  bagCount: number;
  surgeReady: boolean;
  onMove: (x: number, y: number) => void;
  onMining: (active: boolean) => void;
  onToss: () => void;
  onSurge: () => void;
}

export const MobileControls: React.FC<MobileControlsProps> = ({
  visible,
  bagCount,
  surgeReady,
  onMove,
  onMining,
  onToss,
  onSurge,
}) => {
  const padRef = useRef<HTMLDivElement | null>(null);

  if (!visible) return null;

  const updateStick = (clientX: number, clientY: number) => {
    const el = padRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const maxR = rect.width / 2;
    const dx = clientX - cx;
    const dy = clientY - cy;
    const dist = Math.hypot(dx, dy);
    const clamped = Math.min(1, dist / maxR);
    const angle = Math.atan2(dy, dx);
    onMove(Math.cos(angle) * clamped, Math.sin(angle) * clamped);
  };

  return (
    <div className="pointer-events-none fixed inset-0 z-10 flex items-end justify-between p-4">
      <div
        ref={padRef}
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          updateStick(e.clientX, e.clientY);
        }}
        onPointerMove={(e) => {
          if (e.buttons > 0) updateStick(e.clientX, e.clientY);
        }}
        onPointerUp={() => onMove(0, 0)}
        onPointerCancel={() => onMove(0, 0)}
        className="pointer-events-auto flex h-28 w-28 touch-none items-center justify-center rounded-full border-2 border-purple-400/50 bg-stone-950/60 backdrop-blur-sm"
      >
        <div className="h-11 w-11 rounded-full bg-purple-400/80 shadow" />
      </div>

      <div className="pointer-events-auto flex flex-col items-end gap-2">
        <div className="flex gap-2">
          {bagCount > 0 && (
            <button
              type="button"
              onClick={onToss}
              className="flex items-center gap-1 rounded-full border border-sky-400/50 bg-sky-500/20 px-4 py-2 text-xs font-extrabold text-sky-200 backdrop-blur-md"
            >
              <SendHorizontal className="h-3.5 w-3.5" />
              Toss
            </button>
          )}
          {surgeReady && (
            <button
              type="button"
              onClick={onSurge}
              className="flex items-center gap-1 rounded-full border border-purple-400/60 bg-purple-500/25 px-4 py-2 text-xs font-extrabold text-purple-200 backdrop-blur-md"
            >
              <Zap className="h-3.5 w-3.5" />
              Surge
            </button>
          )}
        </div>

        <button
          type="button"
          onPointerDown={() => onMining(true)}
          onPointerUp={() => onMining(false)}
          onPointerCancel={() => onMining(false)}
          className="flex h-20 w-20 items-center justify-center rounded-full border-2 border-amber-400/70 bg-amber-500/25 text-xs font-black text-amber-200 backdrop-blur-md"
        >
          HOLD MINE
        </button>
      </div>
    </div>
  );
};
