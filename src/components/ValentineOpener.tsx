import { useEffect, useRef, useState } from 'react';
import { HeartIcon } from './icons';
import { Button } from './ui';

const NO_LABELS = ['No', 'Are you sure?', 'Really sure?', 'Think again', 'Nice try', 'Not an option', 'Just press Yes'];
const EDGE = 24;

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function ValentineOpener({ onEnter }: { onEnter: () => void }) {
  const [attempts, setAttempts] = useState(0);
  const [noPosition, setNoPosition] = useState<{ left: number; top: number } | null>(null);
  const noRef = useRef<HTMLButtonElement>(null);
  const yesRef = useRef<HTMLButtonElement>(null);
  const reducedMotion = useRef(prefersReducedMotion()).current;

  useEffect(() => {
    yesRef.current?.focus();
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onEnter();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onEnter]);

  function dodge() {
    setAttempts((count) => count + 1);
    if (reducedMotion) return;
    const button = noRef.current;
    const width = button?.offsetWidth ?? 120;
    const height = button?.offsetHeight ?? 40;
    const maxLeft = Math.max(EDGE, window.innerWidth - width - EDGE);
    const maxTop = Math.max(EDGE, window.innerHeight - height - EDGE);
    setNoPosition({
      left: EDGE + Math.random() * (maxLeft - EDGE),
      top: EDGE + Math.random() * (maxTop - EDGE),
    });
  }

  const noLabel = NO_LABELS[Math.min(attempts, NO_LABELS.length - 1)];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="opener-title"
      className="fixed inset-0 z-50 flex items-center justify-center overflow-hidden bg-gradient-to-br from-rose-100 via-canvas to-rose-200 p-6 dark:from-rose-950 dark:via-canvas dark:to-[#2a0f1a]"
    >
      <div className="relative w-full max-w-md animate-card-in rounded-[2rem] border border-line bg-surface px-8 py-10 text-center shadow-2xl shadow-rose-900/20 motion-reduce:animate-none">
        <HeartIcon
          className="mx-auto mb-4 size-14 animate-heart-beat fill-accent text-accent motion-reduce:animate-none"
          strokeWidth={1}
        />
        <p className="font-display text-sm tracking-[0.2em] text-ink-muted uppercase">Happy Valentine’s Day</p>
        <h1 id="opener-title" className="mt-3 font-display text-4xl leading-tight text-ink">
          Will you be my Valentine?
        </h1>

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          <Button ref={yesRef} variant="primary" className="px-6 py-3 text-base" onClick={onEnter}>
            Yes / Enter Vault
          </Button>
          {noPosition === null && (
            <Button ref={noRef} onMouseEnter={dodge} onClick={dodge} className="px-6 py-3 text-base">
              {noLabel}
            </Button>
          )}
        </div>

        {reducedMotion && attempts > 0 && (
          <p className="mt-4 text-sm text-ink-muted" aria-live="polite">
            {noLabel}. There’s only one right answer.
          </p>
        )}

        <button type="button" onClick={onEnter} className="mt-6 text-xs text-ink-muted underline-offset-4 hover:underline">
          Skip
        </button>
      </div>

      {noPosition !== null && (
        <Button
          ref={noRef}
          onMouseEnter={dodge}
          onFocus={dodge}
          onClick={dodge}
          className="fixed z-50 px-6 py-3 text-base shadow-lg transition-[left,top] duration-300 ease-out"
          style={{ left: noPosition.left, top: noPosition.top }}
        >
          {noLabel}
        </Button>
      )}
    </div>
  );
}
