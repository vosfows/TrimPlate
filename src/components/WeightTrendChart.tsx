import type { WeightLogEntry } from '../types/nutrition';

interface WeightTrendChartProps {
  entries: WeightLogEntry[];
  targetWeightKg: number;
}

export function WeightTrendChart({
  entries,
  targetWeightKg,
}: WeightTrendChartProps) {
  const points = [...entries]
    .sort((a, b) => a.dateKey.localeCompare(b.dateKey))
    .slice(-14);

  if (points.length < 2) {
    return null;
  }

  const width = 320;
  const height = 112;
  const padX = 14;
  const padY = 14;

  const weights = [...points.map((p) => p.weightKg), targetWeightKg];
  const minW = Math.min(...weights) - 1;
  const maxW = Math.max(...weights) + 1;
  const range = Math.max(1, maxW - minW);

  const toX = (index: number) =>
    padX + (index / (points.length - 1)) * (width - padX * 2);
  const toY = (w: number) =>
    padY + ((maxW - w) / range) * (height - padY * 2);

  const polyline = points
    .map((p, i) => `${toX(i).toFixed(1)},${toY(p.weightKg).toFixed(1)}`)
    .join(' ');
  const targetY = toY(targetWeightKg);

  return (
    <div
      className="card-subtle"
      style={{ padding: '10px 10px 6px' }}
      aria-label="Weight progress chart"
    >
      <svg
        viewBox={`0 0 ${width} ${height}`}
        style={{ width: '100%', height: 'auto', display: 'block' }}
      >
        <line
          x1={padX}
          y1={targetY}
          x2={width - padX}
          y2={targetY}
          stroke="#1B7F5A"
          strokeWidth="1.4"
          strokeDasharray="4 4"
          opacity="0.7"
        />
        <text
          x={width - padX}
          y={Math.max(11, targetY - 4)}
          textAnchor="end"
          fontSize="9.5"
          fontWeight="700"
          fill="#146346"
        >
          Goal {targetWeightKg}kg
        </text>

        <polyline
          fill="none"
          stroke="#1B7F5A"
          strokeWidth="2.5"
          strokeLinecap="round"
          strokeLinejoin="round"
          points={polyline}
        />

        {points.map((p, i) => (
          <circle
            key={p.dateKey}
            cx={toX(i)}
            cy={toY(p.weightKg)}
            r={i === points.length - 1 ? 4 : 2.8}
            fill={i === points.length - 1 ? '#1B7F5A' : '#FFFFFF'}
            stroke="#1B7F5A"
            strokeWidth="2"
          />
        ))}
      </svg>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          fontSize: '0.72rem',
          color: 'var(--text-muted)',
          marginTop: 2,
        }}
      >
        <span>{points[0].dateKey.slice(5)}</span>
        <span>{points[points.length - 1].dateKey.slice(5)}</span>
      </div>
    </div>
  );
}
