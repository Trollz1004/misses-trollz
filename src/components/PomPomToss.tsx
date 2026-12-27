/**
 * Pom-Pom Toss: tap anywhere and a soft pom-pom flies there.
 *
 * Rules it is built on (SAFETY.md):
 * - Pom-poms, not popcorn or anything else to eat: some players cannot eat or drink.
 * - There is no losing, no clock and no score against anyone. Every toss fills the
 *   giggle meter; hitting the star fills it faster.
 * - Works from bed with one finger, or with one big button (or one switch) alone.
 * - Every word comes from approved_banks/toss.json, and the help line is always shown.
 * - Nothing flashes. Calm motion holds the sign still, drops the confetti, and lets each
 *   pom-pom fade in where it lands instead of flying.
 * - When a grown-up is needed, a pom-pom still in the air is dropped: nothing lands,
 *   speaks or wins a sticker behind the help screen.
 */
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import bank from '../../approved_banks/toss.json';

export const TOSS = bank;
export const METER_FULL = 12;
const COLORS = ['#F472B6', '#38BDF8', '#FBBF24', '#34D399', '#A78BFA', '#FB7185'];
const INK = '#4A3222';

/** A hit is worth three giggles and a miss is worth one, so every toss helps. */
export function giggles(now: number, hit: boolean): number {
  return Math.min(METER_FULL, now + (hit ? 3 : 1));
}

/** Where the sign hangs, in percent of the scene. It drifts slowly, and holds still for calm motion. */
export function signAt(t: number, calm: boolean): { x: number; y: number } {
  if (calm) return { x: 50, y: 21 };
  return { x: 50 + 22 * Math.sin(t / 2600), y: 21 + 1.5 * Math.sin(t / 1100) };
}

/** Generous on purpose: small or shaky hands should hit it often. */
export function isHit(tap: { x: number; y: number }, sign: { x: number; y: number }, w: number, h: number): boolean {
  const dx = ((tap.x - sign.x) / 100) * w;
  const dy = ((tap.y - sign.y) / 100) * h;
  return Math.abs(dx) < 84 && Math.abs(dy) < 66;
}

interface Pom {
  id: number;
  x: number;
  y: number;
  hit: boolean;
  color: string;
  size: number;
  spin: number;
}

const PomPom: React.FC<{ color: string }> = ({ color }) => (
  <svg viewBox="-24 -24 48 48" width="100%" aria-hidden="true">
    {Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2;
      return <circle key={i} cx={Math.cos(a) * 14} cy={Math.sin(a) * 14} r="7.5" fill={color} stroke={INK} strokeWidth="2" />;
    })}
    <circle r="15.5" fill={color} />
    <circle cx="-5" cy="-6" r="5" fill="#fff" opacity=".45" />
  </svg>
);

export interface PomPomTossProps {
  /** The friend in the middle of the scene. */
  children: React.ReactNode;
  helpLine: string;
  calm?: boolean;
  /** True while the Grown-up needed screen is open. */
  paused?: boolean;
  onBack: () => void;
  onToss?: () => void;
  onHit?: () => void;
  onFull?: () => void;
  /** Reads a line aloud; the caller decides whether sound is on. */
  onLine?: (text: string) => void;
}

export const PomPomToss: React.FC<PomPomTossProps> = ({ children, helpLine, calm = false, paused = false, onBack, onToss, onHit, onFull, onLine }) => {
  const [poms, setPoms] = useState<Pom[]>([]);
  const [meter, setMeter] = useState(0);
  const [line, setLine] = useState(bank.start);
  const [flips, setFlips] = useState(0);
  const [wiggle, setWiggle] = useState(0);
  const scene = useRef<HTMLDivElement | null>(null);
  const sign = useRef<HTMLDivElement | null>(null);
  const meterRef = useRef(0);
  const t0 = useRef(0);
  const n = useRef(0);
  const nth = useRef({ hit: 0, miss: 0 });
  const timers = useRef<number[]>([]);
  const still = calm || (typeof window !== 'undefined' && !!window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
  const full = meter >= METER_FULL;

  useEffect(() => {
    let raf = 0;
    t0.current = performance.now();
    const tick = (now: number) => {
      const p = signAt(now - t0.current, still);
      if (sign.current) {
        sign.current.style.left = `${p.x}%`;
        sign.current.style.top = `${p.y}%`;
      }
      if (!still) raf = requestAnimationFrame(tick);
    };
    tick(t0.current);
    return () => cancelAnimationFrame(raf);
  }, [still]);
  const dropTosses = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };
  useEffect(() => dropTosses, []);
  // Before paint, so no landing can slip in between the button press and the help screen.
  useLayoutEffect(() => {
    if (paused) dropTosses();
  }, [paused]);

  const FLY = still ? 900 : 620;
  const toss = (x: number, y: number) => {
    const box = scene.current?.getBoundingClientRect();
    if (!box || paused || meterRef.current >= METER_FULL) return;
    onToss?.();
    const id = n.current++;
    // Judged where the sign will be when the pom-pom lands, so what she sees is what counts.
    const target = signAt(performance.now() - t0.current + FLY, still);
    const hit = isHit({ x, y }, target, box.width, box.height);
    const at = hit ? target : { x, y };
    setPoms((p) => p.slice(-9).concat({ id, x: at.x, y: at.y, hit, color: COLORS[id % COLORS.length], size: 40 + (id % 3) * 6, spin: (id % 2 ? 1 : -1) * 220 }));
    timers.current.push(
      window.setTimeout(() => {
        if (meterRef.current >= METER_FULL) return;
        meterRef.current = giggles(meterRef.current, hit);
        setMeter(meterRef.current);
        const kind = hit ? 'hit' : 'miss';
        const pool = hit ? bank.hits : bank.misses;
        const done = meterRef.current >= METER_FULL;
        const text = done ? bank.full : pool[nth.current[kind]++ % pool.length];
        setLine(text);
        onLine?.(text);
        if (hit) {
          setFlips((f) => f + 1);
          onHit?.();
        } else setWiggle((w) => w + 1);
        if (done) onFull?.();
      }, FLY),
    );
  };
  const tap = (e: React.PointerEvent<HTMLDivElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    toss(((e.clientX - r.left) / r.width) * 100, ((e.clientY - r.top) / r.height) * 100);
  };
  /** One button does the whole game: most of its tosses land on the star. */
  const tossForMe = () => {
    const s = signAt(performance.now() - t0.current + FLY, still);
    if (n.current % 3 === 2) toss(s.x > 50 ? 16 : 84, 62);
    else toss(s.x, s.y);
  };
  const again = () => {
    dropTosses();
    meterRef.current = 0;
    setMeter(0);
    setPoms([]);
    setLine(bank.start);
  };

  return (
    <main className="pt-root" data-still={still ? '1' : undefined} aria-label={bank.title}>
      <header className="pt-head">
        <button type="button" className="pt-back" onClick={onBack}>
          ← Back
        </button>
        <h1>{bank.title}</h1>
      </header>

      <div className="pt-meter" role="progressbar" aria-label={bank.meter} aria-valuemin={0} aria-valuemax={METER_FULL} aria-valuenow={meter}>
        <span>{bank.meter}</span>
        <i>
          <b style={{ width: `${(meter / METER_FULL) * 100}%` }} />
        </i>
      </div>

      <div ref={scene} className="pt-scene" onPointerDown={tap}>
        <svg className="pt-hills" viewBox="0 0 400 120" preserveAspectRatio="none" aria-hidden="true">
          <path d="M0 60 Q90 10 200 52 T400 40 V120 H0Z" fill="#BFE8B4" />
          <path d="M0 86 Q120 50 230 82 T400 74 V120 H0Z" fill="#9AD78C" />
        </svg>
        <div className="pt-friend" data-wiggle={wiggle > 0 && !still ? (wiggle % 2 ? 'a' : 'b') : undefined}>
          {children}
        </div>
        <div ref={sign} className="pt-sign" style={{ left: '50%', top: '21%' }} aria-hidden="true">
          <svg className="pt-balloons" viewBox="0 0 160 66">
            <path d="M34 44 Q40 56 30 66 M126 44 Q120 56 130 66" stroke={INK} strokeWidth="2.5" fill="none" />
            <ellipse cx="34" cy="24" rx="17" ry="21" fill="#FB7185" stroke={INK} strokeWidth="3" />
            <ellipse cx="126" cy="24" rx="17" ry="21" fill="#38BDF8" stroke={INK} strokeWidth="3" />
            <ellipse cx="28" cy="17" rx="4" ry="6" fill="#fff" opacity=".6" />
            <ellipse cx="120" cy="17" rx="4" ry="6" fill="#fff" opacity=".6" />
          </svg>
          <div className="pt-card" style={{ transform: `rotateY(${flips * 180}deg)` }}>
            <div className="pt-face">
              <svg viewBox="0 0 100 100">
                <path d="M50 8 62 37 93 39 69 59 77 90 50 73 23 90 31 59 7 39 38 37Z" fill="#FBBF24" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
              </svg>
            </div>
            <div className="pt-face pt-heart">
              <svg viewBox="0 0 100 100">
                <path d="M50 88C14 62 8 44 12 30 18 10 42 10 50 30 58 10 82 10 88 30 92 44 86 62 50 88Z" fill="#F43F5E" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
              </svg>
            </div>
          </div>
        </div>
        {poms.map((p) => (
          <div key={p.id} className="pt-fly" style={{ left: `${p.x}%`, top: `${p.y}%`, width: p.size, '--ms': `${FLY}ms`, '--dx': `${(50 - p.x) * 3}px`, '--spin': `${p.spin}deg` } as React.CSSProperties} data-hit={p.hit ? '1' : undefined}>
            <PomPom color={p.color} />
          </div>
        ))}
        {full && !still && (
          <div className="pt-confetti" aria-hidden="true">
            {Array.from({ length: 18 }, (_, i) => (
              <span key={i} style={{ left: `${(i * 37) % 96}%`, width: 26 + (i % 3) * 8, animationDelay: `${(i % 6) * 0.35}s` }}>
                <PomPom color={COLORS[i % COLORS.length]} />
              </span>
            ))}
          </div>
        )}
      </div>

      <section className="pt-say" aria-live="polite" aria-atomic="true">
        <p>{line.replace(/-/g, '\u2011')}</p>
        <small>{helpLine}</small>
      </section>
      <button type="button" className="pt-big" onClick={full ? again : tossForMe}>
        {full ? bank.again : bank.toss}
      </button>
    </main>
  );
};
