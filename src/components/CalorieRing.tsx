import type { DailyProgress } from '../types/nutrition';

interface CalorieRingProps {
  progress: DailyProgress;
}

export function CalorieRing({ progress }: CalorieRingProps) {
  const size = 136;
  const strokeWidth = 12;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const clampedPercent = Math.min(100, Math.max(0, progress.percentConsumed));
  const strokeDashoffset =
    circumference - (clampedPercent / 100) * circumference;

  const strokeColor =
    progress.status === 'over'
      ? '#DC2626'
      : progress.status === 'on_track'
      ? '#D97706'
      : '#1B7F5A';

  return (
    <div className="ring-wrap" aria-label="Daily calorie progress">
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`}>
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#E4ECE7"
          strokeWidth={strokeWidth}
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke={strokeColor}
          strokeWidth={strokeWidth}
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(-90 ${size / 2} ${size / 2})`}
          style={{ transition: 'stroke-dashoffset 0.35s ease, stroke 0.2s ease' }}
        />
      </svg>
      <div className="ring-center">
        <span className="ring-value" data-testid="calories-consumed">
          {progress.consumedCalories}
        </span>
        <span className="ring-unit">of {progress.targetCalories} kcal</span>
      </div>
    </div>
  );
}
