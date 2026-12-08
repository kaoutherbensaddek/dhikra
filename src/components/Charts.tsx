// Lightweight SVG charts (no native chart dependency). Follows the data-viz rules:
// one y-axis, thin 2px lines, recessive grid, crosshair + tooltip on touch/hover,
// text in text tokens, legend + direct labels for 2 series.
import { useState } from 'react';
import { View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Line, Path, Rect, Text as SvgText } from 'react-native-svg';
import { useStore } from '@/store/useStore';
import { usePalette } from '@/theme';
import { Txt, Row } from './ui';

export const seriesColors = (dark: boolean) => (dark ? ['#338ced', '#e76624'] : ['#257de0', '#f47230']);

type Series = { name: string; points: { t: number; v: number }[] };

export function LineChart({
  series,
  height = 170,
  limits = [],
  unit,
  fmtX,
  yMin,
  yMax,
  simulatedNote = true,
}: {
  series: Series[];
  height?: number;
  limits?: { v: number; label: string }[];
  unit: string;
  fmtX: (t: number) => string;
  yMin?: number;
  yMax?: number;
  simulatedNote?: boolean;
}) {
  const p = usePalette();
  const dark = useStore((s) => s.settings.theme === 'dark');
  const colors = seriesColors(dark);
  const [w, setW] = useState(300);
  const [hover, setHover] = useState<number | null>(null);
  const padL = 34, padR = series.length > 1 ? 58 : 12, padT = 12, padB = 22;
  const all = series.flatMap((s) => s.points);
  if (!all.length) {
    return (
      <View style={{ height, alignItems: 'center', justifyContent: 'center' }}>
        <Txt muted size={13}>
          No readings available
        </Txt>
      </View>
    );
  }
  const t0 = Math.min(...all.map((q) => q.t));
  const t1 = Math.max(...all.map((q) => q.t));
  const vals = [...all.map((q) => q.v), ...limits.map((l) => l.v)];
  const lo = yMin ?? Math.floor((Math.min(...vals) - 6) / 10) * 10;
  const hi = yMax ?? Math.ceil((Math.max(...vals) + 6) / 10) * 10;
  const X = (t: number) => padL + ((t - t0) / Math.max(1, t1 - t0)) * (w - padL - padR);
  const Y = (v: number) => padT + (1 - (v - lo) / Math.max(1, hi - lo)) * (height - padT - padB);
  const ticks = [lo, Math.round((lo + hi) / 2), hi];
  const base = series[0].points;
  const onMove = (e: GestureResponderEvent) => {
    const x = e.nativeEvent.locationX;
    let best = 0;
    base.forEach((q, i) => {
      if (Math.abs(X(q.t) - x) < Math.abs(X(base[best].t) - x)) best = i;
    });
    setHover(best);
  };
  const hv = hover != null ? base[hover] : null;
  const xLabels = [t0, (t0 + t1) / 2, t1];

  return (
    <View>
      {series.length > 1 && (
        <Row gap={14} style={{ marginBottom: 6 }}>
          {series.map((s, i) => (
            <Row key={s.name} gap={6}>
              <View style={{ width: 14, height: 3, borderRadius: 2, backgroundColor: colors[i] }} />
              <Txt size={12} muted scale={false}>
                {s.name}
              </Txt>
            </Row>
          ))}
        </Row>
      )}
      <View
        style={{ height }}
        onLayout={(e) => setW(e.nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onMoveShouldSetResponder={() => true}
        onResponderGrant={onMove}
        onResponderMove={onMove}
        onResponderRelease={() => setTimeout(() => setHover(null), 1800)}
        // @ts-expect-error web-only hover
        onMouseMove={(e: { nativeEvent: { offsetX: number } }) => onMove({ nativeEvent: { locationX: e.nativeEvent.offsetX } } as unknown as GestureResponderEvent)}
        onMouseLeave={() => setHover(null)}
      >
        <Svg width={w} height={height} pointerEvents="none">
          {ticks.map((tk) => (
            <G key={tk}>
              <Line x1={padL} x2={w - padR} y1={Y(tk)} y2={Y(tk)} stroke={p.border} strokeWidth={1} />
              <SvgText fontFamily="PlusJakartaSans_600SemiBold" x={padL - 6} y={Y(tk) + 4} fontSize={10} fill={p.textFaint} textAnchor="end">
                {tk}
              </SvgText>
            </G>
          ))}
          {limits.map((l) => (
            <G key={l.label}>
              <Line x1={padL} x2={w - padR} y1={Y(l.v)} y2={Y(l.v)} stroke={p.danger} strokeOpacity={0.6} strokeWidth={1} strokeDasharray="4 4" />
              <SvgText fontFamily="PlusJakartaSans_600SemiBold" x={w - padR - 2} y={Y(l.v) - 4} fontSize={9.5} fill={p.textMuted} textAnchor="end">
                {l.label}
              </SvgText>
            </G>
          ))}
          {series.map((s, i) => {
            const d = s.points.map((q, j) => `${j ? 'L' : 'M'}${X(q.t).toFixed(1)} ${Y(q.v).toFixed(1)}`).join(' ');
            const last = s.points[s.points.length - 1];
            return (
              <G key={s.name}>
                <Path d={d} stroke={colors[i]} strokeWidth={2} fill="none" strokeLinejoin="round" strokeLinecap="round" />
                {last && <Circle cx={X(last.t)} cy={Y(last.v)} r={4} fill={colors[i]} stroke={p.surface} strokeWidth={2} />}
                {series.length > 1 && last && (
                  <SvgText fontFamily="PlusJakartaSans_600SemiBold" x={X(last.t) + 8} y={Y(last.v) + 4} fontSize={10.5} fill={p.textMuted}>
                    {s.name}
                  </SvgText>
                )}
              </G>
            );
          })}
          {xLabels.map((t, i) => (
            <SvgText fontFamily="PlusJakartaSans_600SemiBold" key={i} x={X(t)} y={height - 6} fontSize={10} fill={p.textFaint} textAnchor={i === 0 ? 'start' : i === 2 ? 'end' : 'middle'}>
              {fmtX(t)}
            </SvgText>
          ))}
          {hv && (
            <G>
              <Line x1={X(hv.t)} x2={X(hv.t)} y1={padT} y2={height - padB} stroke={p.textMuted} strokeWidth={1} />
              {series.map((s, i) => {
                const q = s.points[hover!];
                return q ? <Circle key={s.name} cx={X(q.t)} cy={Y(q.v)} r={4.5} fill={colors[i]} stroke={p.surface} strokeWidth={2} /> : null;
              })}
            </G>
          )}
        </Svg>
        {hv && (
          <View pointerEvents="none" style={{ position: 'absolute', top: 0, left: Math.min(Math.max(0, X(hv.t) - 70), w - 140), width: 140, backgroundColor: p.surface, borderRadius: 10, borderWidth: 1, borderColor: p.border, padding: 8 }}>
            <Txt size={11} muted scale={false}>
              {fmtX(hv.t)}
            </Txt>
            <Txt size={13} weight="bold" scale={false}>
              {series.map((s) => s.points[hover!]?.v).filter((v) => v != null).join(' / ')} {unit}
            </Txt>
          </View>
        )}
      </View>
      {simulatedNote && (
        <Txt size={10.5} faint scale={false}>
          Simulated sensor data · spot readings, not continuous monitoring
        </Txt>
      )}
    </View>
  );
}

export function BarChart({ data, height = 150, max, unit, fmt }: { data: { label: string; v: number; note?: string }[]; height?: number; max?: number; unit?: string; fmt?: (v: number) => string }) {
  const p = usePalette();
  const dark = useStore((s) => s.settings.theme === 'dark');
  const color = seriesColors(dark)[0];
  const [w, setW] = useState(300);
  const [hover, setHover] = useState<number | null>(null);
  const top = max ?? Math.max(1, ...data.map((d) => d.v));
  const padB = 20, padT = 18;
  const bw = Math.min(28, (w / data.length) * 0.56);
  const slot = w / data.length;
  return (
    <View style={{ height }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <Svg width={w} height={height}>
        <Line x1={0} x2={w} y1={height - padB} y2={height - padB} stroke={p.border} />
        {data.map((d, i) => {
          const h = (d.v / top) * (height - padB - padT);
          const x = i * slot + slot / 2 - bw / 2;
          const y = height - padB - h;
          return (
            <G key={d.label} onPress={() => setHover(hover === i ? null : i)}>
              <Rect x={i * slot} y={0} width={slot} height={height} fill="transparent" />
              <Path d={`M${x} ${height - padB} L${x} ${y + 4} Q${x} ${y} ${x + 4} ${y} L${x + bw - 4} ${y} Q${x + bw} ${y} ${x + bw} ${y + 4} L${x + bw} ${height - padB} Z`} fill={color} opacity={hover == null || hover === i ? 1 : 0.45} />
              <SvgText fontFamily="PlusJakartaSans_600SemiBold" x={i * slot + slot / 2} y={height - 5} fontSize={10.5} fill={p.textFaint} textAnchor="middle">
                {d.label}
              </SvgText>
              {(hover === i || i === data.length - 1) && (
                <SvgText fontFamily="PlusJakartaSans_600SemiBold" x={i * slot + slot / 2} y={y - 5} fontSize={10.5} fontWeight="700" fill={p.text} textAnchor="middle">
                  {fmt ? fmt(d.v) : d.v}
                  {unit ?? ''}
                </SvgText>
              )}
            </G>
          );
        })}
      </Svg>
    </View>
  );
}

export function Sparkline({ points, width = 90, height = 30 }: { points: number[]; width?: number; height?: number }) {
  const dark = useStore((s) => s.settings.theme === 'dark');
  const p = usePalette();
  if (points.length < 2) return null;
  const lo = Math.min(...points) - 2, hi = Math.max(...points) + 2;
  const d = points.map((v, i) => `${i ? 'L' : 'M'}${((i / (points.length - 1)) * (width - 6) + 3).toFixed(1)} ${(3 + (1 - (v - lo) / (hi - lo)) * (height - 6)).toFixed(1)}`).join(' ');
  const lx = width - 3, ly = 3 + (1 - (points[points.length - 1] - lo) / (hi - lo)) * (height - 6);
  return (
    <Svg width={width} height={height}>
      <Path d={d} stroke={seriesColors(dark)[0]} strokeWidth={2} fill="none" strokeLinecap="round" />
      <Circle cx={lx} cy={ly} r={3} fill={seriesColors(dark)[0]} stroke={p.surface} strokeWidth={1.5} />
    </Svg>
  );
}
