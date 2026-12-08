import { View } from 'react-native';
import Svg, { Circle, Path, Rect } from 'react-native-svg';
import { usePalette } from '@/theme';
import { Txt } from './ui';

function arc(cx: number, cy: number, r: number, a0: number, a1: number) {
  const p0 = [cx + r * Math.cos(a0), cy + r * Math.sin(a0)];
  const p1 = [cx + r * Math.cos(a1), cy + r * Math.sin(a1)];
  const large = a1 - a0 > Math.PI ? 1 : 0;
  return `M ${p0[0].toFixed(2)} ${p0[1].toFixed(2)} A ${r} ${r} 0 ${large} 1 ${p1[0].toFixed(2)} ${p1[1].toFixed(2)}`;
}

export function LogoMark({ size = 48, inverted }: { size?: number; inverted?: boolean }) {
  const p = usePalette();
  const bg = inverted ? '#FFFFFF' : '#0F6378';
  const fg = inverted ? '#0F6378' : '#FFFFFF';
  const ac = inverted ? '#139E98' : '#7FE0D6';
  void p;
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Rect x={0} y={0} width={64} height={64} rx={18} fill={bg} />
      <Path d={arc(32, 32, 20, -Math.PI * 0.95, Math.PI * 0.45)} stroke={fg} strokeWidth={4.2} strokeLinecap="round" fill="none" />
      <Path d={arc(32, 32, 12.5, -Math.PI * 0.2, Math.PI * 1.15)} stroke={ac} strokeWidth={4.2} strokeLinecap="round" fill="none" />
      <Circle cx={32} cy={32} r={4.6} fill={fg} />
    </Svg>
  );
}

export function Logo({ size = 40, tagline, light }: { size?: number; tagline?: boolean; light?: boolean }) {
  const p = usePalette();
  const color = light ? '#FFFFFF' : p.text;
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: size * 0.3 }}>
      <LogoMark size={size} />
      <View>
        <Txt size={size * 0.62} weight="extrabold" color={color} style={{ letterSpacing: size * 0.08 }} scale={false}>
          DHIKRA
        </Txt>
        {tagline ? (
          <Txt size={Math.max(11, size * 0.26)} weight="medium" color={light ? 'rgba(255,255,255,0.8)' : p.textMuted} scale={false}>
            Remember more. Live independently.
          </Txt>
        ) : null}
      </View>
    </View>
  );
}
