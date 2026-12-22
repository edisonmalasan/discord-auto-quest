export type OrbMood = 'idle' | 'busy' | 'working' | 'waiting' | 'paused' | 'empty';

interface Props {
  mood: OrbMood;
  /** How full it is, from 0 to 100. */
  level: number;
  /** Shown over the liquid. Leave out when there is no measured progress. */
  label?: string;
}

/** One wave, twice as wide as the orb so it can travel without a seam. */
const WAVE = 'M0 6C12.5 6 12.5 0 25 0S37.5 6 50 6 62.5 0 75 0 87.5 6 100 6V200H0Z';

/** The liquid orb: it fills with measured progress and moves while Work does. */
export function Orb({ mood, level, label }: Props) {
  const filled = Math.max(0, Math.min(100, level));
  return (
    <div className="orb" data-mood={mood} aria-hidden="true">
      <div className="orb-liquid" style={{ transform: `translateY(${100 - filled}%)` }}>
        <svg className="orb-wave orb-wave-back" viewBox="0 0 100 200" preserveAspectRatio="none">
          <path d={WAVE} />
        </svg>
        <svg className="orb-wave orb-wave-front" viewBox="0 0 100 200" preserveAspectRatio="none">
          <path d={WAVE} />
        </svg>
      </div>
      <div className="orb-glass" />
      {label && <span className="orb-label">{label}</span>}
    </div>
  );
}
