import React, { useState, useEffect, useRef, useMemo } from 'react';
import { Play, RotateCcw, Sparkles, RefreshCw, Check } from 'lucide-react';
import {
  CRATE_TYPE_META_MAP,
  type CrateConfig,
  type PrizeConfig,
  type TierConfig,
} from '../types/crate';
import { MinecraftItemIcon } from './MinecraftItemIcon';
import { MiniMessageText } from './MiniMessageText';
import { computeChanceStats } from '../utils/yamlEngine';

interface AnimationSimulatorProps {
  config: CrateConfig;
  onSelectPrize: (prizeId: string) => void;
}

const RANDOM_GLASS = [
  'red_stained_glass_pane',
  'orange_stained_glass_pane',
  'yellow_stained_glass_pane',
  'lime_stained_glass_pane',
  'light_blue_stained_glass_pane',
  'cyan_stained_glass_pane',
  'magenta_stained_glass_pane',
  'pink_stained_glass_pane',
];

const WHEEL_RING_SLOTS = [
  1, 2, 3, 4, 5, 6, 7, 16, 25, 34, 43, 52, 51, 50, 49, 48, 47, 46, 37, 28, 19, 10,
];

function pickWeighted<T extends { Weight: number }>(items: T[]): T | null {
  const valid = items.filter((i) => i.Weight > 0);
  if (valid.length === 0) return null;
  const total = valid.reduce((acc, i) => acc + i.Weight, 0);
  let r = Math.random() * total;
  for (const item of valid) {
    r -= item.Weight;
    if (r <= 0) return item;
  }
  return valid[valid.length - 1];
}

function pickPrizeForTier(config: CrateConfig, tierId: string): PrizeConfig | null {
  const matching = config.Prizes.filter((p) => p.Weight > 0 && p.Tiers.includes(tierId));
  if (matching.length > 0) return pickWeighted(matching);
  return pickWeighted(config.Prizes);
}

interface SimSlot {
  material: string;
  amount?: number;
  glowing?: boolean;
  name?: string;
  highlight?: 'winner' | 'active';
  prize?: PrizeConfig;
  clickable?: boolean;
}

export const AnimationSimulator: React.FC<AnimationSimulatorProps> = ({
  config,
  onSelectPrize,
}) => {
  const meta = CRATE_TYPE_META_MAP[config.CrateType];
  const { prizeChanceMap } = useMemo(() => computeChanceStats(config), [config]);

  const [phase, setPhase] = useState<'idle' | 'spinning' | 'picking' | 'done'>('idle');
  const [tick, setTick] = useState(0);
  const [wonPrizes, setWonPrizes] = useState<PrizeConfig[]>([]);
  const [csgoStrip, setCsgoStrip] = useState<PrizeConfig[]>([]);
  const [csgoOffset, setCsgoOffset] = useState(0);
  const [roulettePrize, setRoulettePrize] = useState<PrizeConfig | null>(null);
  const [wheelPrizes, setWheelPrizes] = useState<PrizeConfig[]>([]);
  const [wheelPointer, setWheelPointer] = useState(0);
  const [wonderStep, setWonderStep] = useState(0);
  const [warHidden, setWarHidden] = useState<Array<{ prize: PrizeConfig; glass: string; revealed: boolean }>>([]);
  const [cosmicPicked, setCosmicPicked] = useState<number[]>([]);
  const [cosmicRevealed, setCosmicRevealed] = useState<Record<number, { tier: TierConfig | null; prize: PrizeConfig | null }>>({});
  const [casinoCols, setCasinoCols] = useState<[PrizeConfig[], PrizeConfig[], PrizeConfig[]]>([[], [], []]);
  const [casinoLocks, setCasinoLocks] = useState<[boolean, boolean, boolean]>([false, false, false]);
  const [respinCount, setRespinCount] = useState(0);

  const timerRef = useRef<number | null>(null);

  const clearTimer = () => {
    if (timerRef.current !== null) {
      window.clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => clearTimer(), []);

  const validPrizes = useMemo(() => config.Prizes.filter((p) => p.Weight > 0), [config.Prizes]);

  const getFrameGlass = (slotIdx: number, currentTick: number) => {
    const gf = config.Animation.GlassFrame;
    if (!gf.Toggle) {
      if (config.CrateType === 'CSGO' && gf.Items.length > 0) {
        return gf.Items[slotIdx % gf.Items.length].material;
      }
      return 'gray_stained_glass_pane';
    }
    if (config.CrateType === 'CSGO' && gf.RandomToggle && gf.RandomItems.length > 0) {
      return gf.RandomItems[(slotIdx + currentTick) % gf.RandomItems.length].material;
    }
    return RANDOM_GLASS[(slotIdx + currentTick) % RANDOM_GLASS.length];
  };

  const startSpin = (isRespin = false) => {
    clearTimer();
    if (validPrizes.length === 0) return;
    if (!isRespin) setRespinCount(0);
    setWonPrizes([]);
    setCosmicPicked([]);
    setCosmicRevealed({});

    if (config.CrateType === 'CSGO') {
      const winner = pickWeighted(validPrizes)!;
      const totalSteps = 26;
      const strip: PrizeConfig[] = [];
      for (let i = 0; i < totalSteps + 9; i++) {
        strip.push(pickWeighted(validPrizes)!);
      }
      // Slot 13 is index 4 in row (0..8)
      strip[totalSteps + 4] = winner;
      setCsgoStrip(strip);
      setCsgoOffset(0);
      setPhase('spinning');

      let step = 0;
      const advance = () => {
        step++;
        setCsgoOffset(step);
        setTick((t) => t + 1);
        if (step >= totalSteps) {
          setPhase('done');
          setWonPrizes([winner]);
          return;
        }
        const delay = 55 + Math.pow(step / totalSteps, 2.4) * 240;
        timerRef.current = window.setTimeout(advance, delay);
      };
      timerRef.current = window.setTimeout(advance, 60);
      return;
    }

    if (config.CrateType === 'Roulette') {
      const winner = pickWeighted(validPrizes)!;
      setPhase('spinning');
      let step = 0;
      const totalSteps = 22;
      const advance = () => {
        step++;
        setTick((t) => t + 1);
        if (step >= totalSteps) {
          setRoulettePrize(winner);
          setPhase('done');
          setWonPrizes([winner]);
          return;
        }
        setRoulettePrize(validPrizes[Math.floor(Math.random() * validPrizes.length)]);
        const delay = 60 + Math.pow(step / totalSteps, 2.2) * 220;
        timerRef.current = window.setTimeout(advance, delay);
      };
      advance();
      return;
    }

    if (config.CrateType === 'Wheel') {
      const ringItems = WHEEL_RING_SLOTS.map(() => pickWeighted(validPrizes)!);
      const winRingIdx = Math.floor(Math.random() * WHEEL_RING_SLOTS.length);
      const winner = pickWeighted(validPrizes)!;
      ringItems[winRingIdx] = winner;
      setWheelPrizes(ringItems);
      setPhase('spinning');

      const totalSteps = WHEEL_RING_SLOTS.length + winRingIdx;
      let step = 0;
      const advance = () => {
        setWheelPointer(step % WHEEL_RING_SLOTS.length);
        setTick((t) => t + 1);
        if (step >= totalSteps) {
          setPhase('done');
          setWonPrizes([winner]);
          return;
        }
        step++;
        const delay = 48 + Math.pow(step / totalSteps, 2.3) * 210;
        timerRef.current = window.setTimeout(advance, delay);
      };
      advance();
      return;
    }

    if (config.CrateType === 'Wonder') {
      const winner = pickWeighted(validPrizes)!;
      setRoulettePrize(winner);
      setWonderStep(0);
      setPhase('spinning');
      let step = 0;
      const maxSteps = 22;
      const advance = () => {
        step++;
        setWonderStep(step);
        setTick((t) => t + 1);
        if (step >= maxSteps) {
          setPhase('done');
          setWonPrizes([winner]);
          return;
        }
        timerRef.current = window.setTimeout(advance, 85);
      };
      timerRef.current = window.setTimeout(advance, 85);
      return;
    }

    if (config.CrateType === 'War') {
      const slotsData = Array.from({ length: 9 }, (_, i) => ({
        prize: pickWeighted(validPrizes)!,
        glass: RANDOM_GLASS[i % RANDOM_GLASS.length],
        revealed: false,
      }));
      setWarHidden(slotsData);
      setPhase('spinning');
      let flashes = 0;
      const flash = () => {
        flashes++;
        setTick((t) => t + 1);
        if (flashes >= 12) {
          setPhase('picking');
          return;
        }
        timerRef.current = window.setTimeout(flash, 95);
      };
      flash();
      return;
    }

    if (config.CrateType === 'Cosmic') {
      setPhase('picking');
      setCosmicPicked([]);
      setCosmicRevealed({});
      return;
    }

    if (config.CrateType === 'Casino') {
      setPhase('spinning');
      setCasinoLocks([false, false, false]);
      const getTierForCol = (colIdx: 0 | 1 | 2): TierConfig | null => {
        if (config.Tiers.length === 0) return null;
        if (config.random.toggle) return pickWeighted(config.Tiers);
        const key =
          colIdx === 0
            ? config.random.types.row1
            : colIdx === 1
              ? config.random.types.row2
              : config.random.types.row3;
        return config.Tiers.find((t) => t.id === key) ?? pickWeighted(config.Tiers);
      };

      const winners: [PrizeConfig, PrizeConfig, PrizeConfig] = [0, 1, 2].map((col) => {
        const tier = getTierForCol(col as 0 | 1 | 2);
        return (tier ? pickPrizeForTier(config, tier.id) : pickWeighted(validPrizes)) ?? validPrizes[0];
      }) as [PrizeConfig, PrizeConfig, PrizeConfig];

      let step = 0;
      const advance = () => {
        step++;
        setTick((t) => t + 1);
        const lock0 = step >= 12;
        const lock1 = step >= 18;
        const lock2 = step >= 24;
        setCasinoLocks([lock0, lock1, lock2]);

        const makeCol = (idx: 0 | 1 | 2, locked: boolean) => {
          const rand = () => validPrizes[Math.floor(Math.random() * validPrizes.length)];
          return locked ? [rand(), winners[idx], rand()] : [rand(), rand(), rand()];
        };
        setCasinoCols([makeCol(0, lock0), makeCol(1, lock1), makeCol(2, lock2)]);

        if (lock2) {
          setPhase('done');
          setWonPrizes(winners);
          return;
        }
        timerRef.current = window.setTimeout(advance, 90);
      };
      advance();
      return;
    }

    // World-based crates (QuickCrate, CrateOnTheGo, FireCracker, QuadCrate)
    const count = config.CrateType === 'QuadCrate' ? 4 : 1;
    const rolled: PrizeConfig[] = [];
    for (let i = 0; i < count; i++) {
      const w = pickWeighted(validPrizes);
      if (w) rolled.push(w);
    }
    setWonPrizes(rolled);
    setPhase('done');
  };

  const handleCosmicPick = (slotIdx: number) => {
    if (phase !== 'picking' || cosmicPicked.includes(slotIdx)) return;
    const maxPicks = Math.min(27, Math.max(1, config.CrateTypeSettings.TotalPrizeAmount));
    const nextPicked = [...cosmicPicked, slotIdx];
    setCosmicPicked(nextPicked);

    if (nextPicked.length >= maxPicks) {
      const revealed: Record<number, { tier: TierConfig | null; prize: PrizeConfig | null }> = {};
      const winners: PrizeConfig[] = [];
      for (const s of nextPicked) {
        const tier = config.Tiers.length > 0 ? pickWeighted(config.Tiers) : null;
        const prize = tier ? pickPrizeForTier(config, tier.id) : pickWeighted(validPrizes);
        revealed[s] = { tier, prize };
        if (prize) winners.push(prize);
      }
      setCosmicRevealed(revealed);
      setWonPrizes(winners);
      setPhase('done');
    }
  };

  const handleWarPick = (slotIdx: number) => {
    if (phase !== 'picking') return;
    const updated = warHidden.map((entry, idx) =>
      idx === slotIdx ? { ...entry, revealed: true } : entry
    );
    setWarHidden(updated);
    setWonPrizes([updated[slotIdx].prize]);
    setPhase('done');
  };

  // Build chest slots for GUI crate types
  const chestRows = meta.animationRows;
  const slots: SimSlot[] = [];

  if (chestRows > 0) {
    const total = chestRows * 9;
    for (let s = 0; s < total; s++) {
      if (config.CrateType === 'CSGO') {
        if (s === 4 || s === 22) {
          const ptrMat =
            phase === 'done'
              ? config.Settings.CSGOFinishedMaterial
              : config.Settings.CSGOCycleMaterial;
          slots.push({
            material: ptrMat || (phase === 'done' ? 'gray_stained_glass_pane' : getFrameGlass(s, tick)),
            name: phase === 'done' ? 'Winner Pointer' : 'Rolling...',
          });
        } else if (s >= 9 && s <= 17) {
          const p = csgoStrip[csgoOffset + (s - 9)] ?? validPrizes[(s + tick) % Math.max(1, validPrizes.length)];
          slots.push(
            p
              ? {
                  material: p.DisplayItem,
                  amount: p.DisplayAmount,
                  glowing: p.Glowing === 'add_glow',
                  prize: p,
                  highlight: phase === 'done' && s === 13 ? 'winner' : undefined,
                }
              : { material: 'air' }
          );
        } else {
          slots.push({ material: getFrameGlass(s, tick) });
        }
      } else if (config.CrateType === 'Roulette') {
        if (s === 13) {
          const p = roulettePrize ?? validPrizes[0];
          slots.push(
            p
              ? {
                  material: p.DisplayItem,
                  amount: p.DisplayAmount,
                  glowing: p.Glowing === 'add_glow',
                  prize: p,
                  highlight: phase === 'done' ? 'winner' : 'active',
                }
              : { material: 'air' }
          );
        } else {
          slots.push({ material: getFrameGlass(s, tick) });
        }
      } else if (config.CrateType === 'Wheel') {
        const ringPos = WHEEL_RING_SLOTS.indexOf(s);
        if (ringPos !== -1) {
          const p = wheelPrizes[ringPos] ?? validPrizes[ringPos % Math.max(1, validPrizes.length)];
          const isPtr = phase !== 'idle' && ringPos === wheelPointer;
          slots.push(
            p
              ? {
                  material: p.DisplayItem,
                  amount: p.DisplayAmount,
                  glowing: p.Glowing === 'add_glow',
                  prize: p,
                  highlight: isPtr ? (phase === 'done' ? 'winner' : 'active') : undefined,
                }
              : { material: 'air' }
          );
        } else {
          slots.push({ material: getFrameGlass(s, tick) });
        }
      } else if (config.CrateType === 'Wonder') {
        const closed = phase !== 'idle' && (s < wonderStep || s >= 45 - wonderStep);
        if (s === 22 && phase === 'done' && roulettePrize) {
          slots.push({
            material: roulettePrize.DisplayItem,
            amount: roulettePrize.DisplayAmount,
            glowing: roulettePrize.Glowing === 'add_glow',
            prize: roulettePrize,
            highlight: 'winner',
          });
        } else if (closed) {
          slots.push({ material: getFrameGlass(s, tick) });
        } else {
          const p = validPrizes[(s + tick) % Math.max(1, validPrizes.length)];
          slots.push(p ? { material: p.DisplayItem, prize: p } : { material: 'air' });
        }
      } else if (config.CrateType === 'War') {
        const entry = warHidden[s];
        if (phase === 'idle') {
          const p = validPrizes[s % Math.max(1, validPrizes.length)];
          slots.push(p ? { material: p.DisplayItem, prize: p } : { material: 'air' });
        } else if (phase === 'spinning') {
          const p = validPrizes[(s + tick) % Math.max(1, validPrizes.length)];
          slots.push(p ? { material: p.DisplayItem, prize: p } : { material: 'air' });
        } else if (phase === 'picking') {
          slots.push({ material: entry?.glass ?? 'gray_stained_glass_pane', clickable: true });
        } else {
          const p = entry?.prize;
          slots.push(
            p
              ? {
                  material: p.DisplayItem,
                  amount: p.DisplayAmount,
                  glowing: p.Glowing === 'add_glow',
                  prize: p,
                  highlight: entry.revealed ? 'winner' : undefined,
                }
              : { material: 'air' }
          );
        }
      } else if (config.CrateType === 'Cosmic') {
        const rev = cosmicRevealed[s];
        const picked = cosmicPicked.includes(s);
        if (rev?.prize) {
          slots.push({
            material: rev.prize.DisplayItem,
            amount: rev.prize.DisplayAmount,
            glowing: rev.prize.Glowing === 'add_glow',
            prize: rev.prize,
            highlight: 'winner',
          });
        } else if (picked) {
          slots.push({
            material: config.CrateTypeSettings.PickedCrate.Item || 'gray_stained_glass_pane',
            highlight: 'active',
          });
        } else {
          slots.push({
            material: config.CrateTypeSettings.MysteryCrate.Item || 'chest',
            clickable: phase === 'picking',
          });
        }
      } else if (config.CrateType === 'Casino') {
        const colMap: Record<number, [0 | 1 | 2, 0 | 1 | 2]> = {
          2: [0, 0], 11: [0, 1], 20: [0, 2],
          4: [1, 0], 13: [1, 1], 22: [1, 2],
          6: [2, 0], 15: [2, 1], 24: [2, 2],
        };
        const mapped = colMap[s];
        if (mapped) {
          const [cIdx, rIdx] = mapped;
          const p = casinoCols[cIdx]?.[rIdx] ?? validPrizes[(s + tick) % Math.max(1, validPrizes.length)];
          const isWinSlot = rIdx === 1 && casinoLocks[cIdx];
          slots.push(
            p
              ? {
                  material: p.DisplayItem,
                  amount: p.DisplayAmount,
                  glowing: p.Glowing === 'add_glow',
                  prize: p,
                  highlight: isWinSlot ? 'winner' : undefined,
                }
              : { material: 'air' }
          );
        } else {
          slots.push({ material: getFrameGlass(s, tick) });
        }
      }
    }
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 12 }}>
      <div className="sim-controls">
        <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
          <strong style={{ color: 'var(--text-primary)' }}>{config.CrateType}</strong>{' '}
          {phase === 'picking'
            ? config.CrateType === 'Cosmic'
              ? `— Pick ${Math.max(1, config.CrateTypeSettings.TotalPrizeAmount) - cosmicPicked.length} more chest(s)`
              : '— Click a glass pane to reveal!'
            : `· ${meta.animationSize}`}
        </div>
        <button
          id="sim-run-btn"
          type="button"
          className="btn btn-primary btn-sm"
          disabled={validPrizes.length === 0 || phase === 'spinning'}
          onClick={() => startSpin(false)}
        >
          {phase === 'idle' ? <Play size={13} /> : <RotateCcw size={13} />}
          {phase === 'idle' ? 'Test Open Crate' : 'Open Again'}
        </button>
      </div>

      {chestRows > 0 ? (
        <div className="mc-chest-frame">
          <div className="mc-chest-header">
            <div className="mc-chest-title">
              <MiniMessageText
                text={config.Animation.Name || config.Name || 'Crate Animation'}
                defaultColor="#3F3F3F"
              />
            </div>
            <span className="mc-page-badge">{config.CrateType}</span>
          </div>
          <div className="mc-grid">
            {slots.map((slot, idx) => (
              <div
                key={idx}
                className={`mc-slot ${
                  slot.highlight === 'winner'
                    ? 'winner-slot'
                    : slot.highlight === 'active'
                      ? 'wheel-active'
                      : ''
                }`}
                onClick={() => {
                  if (config.CrateType === 'Cosmic' && phase === 'picking') {
                    handleCosmicPick(idx);
                  } else if (config.CrateType === 'War' && phase === 'picking') {
                    handleWarPick(idx);
                  } else if (slot.prize && phase === 'done') {
                    onSelectPrize(slot.prize.id);
                  }
                }}
              >
                {slot.material !== 'air' && (
                  <MinecraftItemIcon
                    material={slot.material}
                    amount={slot.amount}
                    glowing={slot.glowing}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      ) : (
        <div className="sim-world-stage">
          <div style={{ width: 52, height: 52 }}>
            <MinecraftItemIcon
              material={wonPrizes[0]?.DisplayItem ?? config.Item ?? 'chest'}
              glowing={wonPrizes[0]?.Glowing === 'add_glow' || config.Glowing === 'add_glow'}
            />
          </div>
          <div>
            <div style={{ fontWeight: 700, fontSize: 13.5, marginBottom: 4 }}>
              {config.CrateType === 'QuadCrate'
                ? `Spawns ${config.structure.random ? 'random schematic' : config.structure.file} + 4 chests`
                : config.CrateType === 'FireCracker'
                  ? 'Launches firework rocket above physical crate'
                  : config.CrateType === 'CrateOnTheGo'
                    ? 'Right-click Physical Key anywhere for instant reward'
                    : `Physical chest animation (shift mass-open up to ${config.MaxMassOpen})`}
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-secondary)' }}>
              {config.CrateType === 'QuadCrate' &&
                `Particles: ${config.particles.type} · Timer: ${config.Settings.QuadCrateTimer}s`}
            </div>
          </div>
        </div>
      )}

      {wonPrizes.length > 0 && phase === 'done' && (
        <div className="sim-result-banner">
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
            <span style={{ display: 'flex', alignItems: 'center', gap: 6, fontWeight: 700, color: '#74e8ad' }}>
              <Sparkles size={14} />
              {wonPrizes.length === 1 ? 'Prize Rolled!' : `${wonPrizes.length} Prizes Rolled!`}
            </span>
            {meta.supportsRespin && config.Settings.Rewards.ReRollSpin && (
              <div style={{ display: 'flex', gap: 6 }}>
                <button
                  type="button"
                  className="btn btn-sm"
                  onClick={() => {
                    setRespinCount((c) => c + 1);
                    startSpin(true);
                  }}
                >
                  <RefreshCw size={12} /> Re-Roll ({respinCount})
                </button>
                <button
                  type="button"
                  className="btn btn-primary btn-sm"
                  onClick={() => setPhase('idle')}
                >
                  <Check size={12} /> Keep
                </button>
              </div>
            )}
          </div>
          {wonPrizes.map((p, idx) => (
            <div
              key={`${p.id}-${idx}`}
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 8,
                paddingTop: 4,
              }}
            >
              <span style={{ fontFamily: 'var(--font-mc)', fontSize: 11.5 }}>
                <MiniMessageText text={p.DisplayName || p.id} />
              </span>
              <span style={{ fontFamily: 'var(--font-mono)', fontSize: 11, color: 'var(--accent-gold)' }}>
                {(prizeChanceMap[p.id] ?? 0).toFixed(1)}% · w:{p.Weight}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
