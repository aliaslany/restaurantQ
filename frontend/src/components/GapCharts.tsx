import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Legend,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { useLanguage } from '../i18n/LanguageContext';
import type { DimensionScore, VenueDetail, WaveTrend } from '../types';

export function ExpectationPerceptionRadar({
  dimensionScores,
}: {
  dimensionScores: DimensionScore[];
}) {
  const { pick, t } = useLanguage();

  const data = dimensionScores.map((d) => ({
    dimension: pick(d.nameFa, d.nameEn),
    expected: d.avgExpectation,
    perceived: d.avgPerception,
  }));

  return (
    <div className="h-80 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis dataKey="dimension" tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }} />
          <PolarRadiusAxis angle={30} domain={[1, 5]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
          <Radar
            name={t('expectationLegend')}
            dataKey="expected"
            stroke="#64748b"
            fill="#94a3b8"
            fillOpacity={0.2}
            strokeDasharray="4 4"
            strokeWidth={2}
          />
          <Radar
            name={t('perceptionLegend')}
            dataKey="perceived"
            stroke="#059669"
            fill="#10b981"
            fillOpacity={0.38}
            strokeWidth={2.5}
          />
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Tooltip />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function GapDivergingChart({
  dimensionScores,
}: {
  dimensionScores: DimensionScore[];
}) {
  const { pick } = useLanguage();

  const data = dimensionScores.map((d) => ({
    name: pick(d.nameFa, d.nameEn),
    gap: d.rawGap,
    score: d.normalizedScore,
  }));

  return (
    <div className="h-80 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} layout="vertical" margin={{ top: 8, right: 24, left: 20, bottom: 8 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis type="number" domain={[-2, 2]} tick={{ fontSize: 11, fill: '#475569' }} />
          <YAxis
            type="category"
            dataKey="name"
            width={130}
            tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 600 }}
          />
          <ReferenceLine x={0} stroke="#334155" strokeWidth={1.5} />
          <Tooltip
            formatter={(value: unknown) => [Number(value).toFixed(2), 'Gap-5 (P - E)']}
          />
          <Bar dataKey="gap" radius={[4, 4, 4, 4]}>
            {data.map((entry, idx) => (
              <Cell key={idx} fill={entry.gap >= 0 ? '#10b981' : '#f43f5e'} />
            ))}
          </Bar>
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

export function SpiralWaveTrendChart({ waveTrends }: { waveTrends: WaveTrend[] }) {
  const { pick, lang } = useLanguage();

  const data = waveTrends.map((w) => ({
    wave: pick(w.waveNameFa.split('—')[0], `Wave ${w.waveNumber}`),
    score: w.normalizedScore,
    gap: w.rawGap,
  }));

  return (
    <div className="h-64 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data} margin={{ top: 10, right: 20, left: 0, bottom: 0 }}>
          <defs>
            <linearGradient id="scoreGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor="#059669" stopOpacity={0.35} />
              <stop offset="95%" stopColor="#059669" stopOpacity={0.02} />
            </linearGradient>
          </defs>
          <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" />
          <XAxis dataKey="wave" tick={{ fontSize: 11, fill: '#334155' }} />
          <YAxis domain={[40, 100]} tick={{ fontSize: 11, fill: '#475569' }} />
          <Tooltip
            formatter={(val: unknown) => [
              `${Number(val).toFixed(1)} / 100`,
              lang === 'fa' ? 'شاخص کیفیت موج' : 'Wave Quality Index',
            ]}
          />
          <Area
            type="monotone"
            dataKey="score"
            stroke="#059669"
            strokeWidth={2.5}
            fill="url(#scoreGrad)"
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}

const COMPARE_COLORS = ['#059669', '#0284c7', '#d97706', '#7c3aed'];

export function ComparisonRadar({ venues }: { venues: VenueDetail[] }) {
  const { pick } = useLanguage();

  if (venues.length === 0) return null;

  const baseDimensions = venues[0].dimensionScores;
  const data = baseDimensions.map((dim) => {
    const row: Record<string, string | number> = {
      dimension: pick(dim.nameFa, dim.nameEn),
    };
    venues.forEach((v) => {
      const match = v.dimensionScores.find((d) => d.code === dim.code);
      row[`v_${v.id}`] = match ? match.normalizedScore : 50;
    });
    return row;
  });

  return (
    <div className="h-96 w-full" dir="ltr">
      <ResponsiveContainer width="100%" height="100%">
        <RadarChart cx="50%" cy="50%" outerRadius="72%" data={data}>
          <PolarGrid stroke="#e2e8f0" />
          <PolarAngleAxis dataKey="dimension" tick={{ fill: '#334155', fontSize: 11, fontWeight: 600 }} />
          <PolarRadiusAxis domain={[0, 100]} tick={{ fill: '#94a3b8', fontSize: 10 }} />
          {venues.map((v, idx) => (
            <Radar
              key={v.id}
              name={pick(v.nameFa, v.nameEn)}
              dataKey={`v_${v.id}`}
              stroke={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
              fill={COMPARE_COLORS[idx % COMPARE_COLORS.length]}
              fillOpacity={0.18}
              strokeWidth={2.5}
            />
          ))}
          <Legend wrapperStyle={{ fontSize: 12 }} />
          <Tooltip />
        </RadarChart>
      </ResponsiveContainer>
    </div>
  );
}
