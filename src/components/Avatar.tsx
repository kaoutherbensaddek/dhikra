import { Image, View } from 'react-native';
import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import type { AvatarSpec } from '@/store/types';

/** Illustrated, fictional avatars — no real faces are used anywhere in the demo. */
export function Avatar({ spec, size = 56, photoUri, ring, bg }: { spec?: AvatarSpec; size?: number; photoUri?: string; ring?: string; bg?: string }) {
  const wrap = { width: size, height: size, borderRadius: size / 2, overflow: 'hidden' as const, borderWidth: ring ? 3 : 0, borderColor: ring };
  if (photoUri) {
    return (
      <View style={wrap}>
        <Image source={{ uri: photoUri }} style={{ width: '100%', height: '100%' }} />
      </View>
    );
  }
  const s: AvatarSpec = spec ?? { skin: '#9AA7AD', hair: '#6B777C', style: 'unknown', shirt: '#7C8A90' };
  const back = bg ?? (s.style === 'unknown' ? '#DDE3E6' : tint(s.shirt));
  return (
    <View style={wrap}>
      <Svg width="100%" height="100%" viewBox="0 0 100 100">
        <Rect x={0} y={0} width={100} height={100} fill={back} />
        {s.style === 'unknown' ? (
          <G>
            <Circle cx={50} cy={40} r={17} fill="#A7B3B9" />
            <Path d="M18 100 C20 72 34 62 50 62 C66 62 80 72 82 100 Z" fill="#A7B3B9" />
            <SvgText fontFamily="PlusJakartaSans_600SemiBold" x={50} y={47} fontSize={20} fontWeight="700" fill="#EEF2F4" textAnchor="middle">
              ?
            </SvgText>
          </G>
        ) : (
          <G>
            {s.style === 'long' && <Path d="M28 44 C26 22 40 16 50 16 C62 16 75 22 72 46 L76 78 L24 78 Z" fill={s.hair} />}
            {s.style === 'hijab' && <Path d="M24 50 C22 24 36 14 50 14 C64 14 78 24 76 50 L84 100 L16 100 Z" fill={s.shirt} />}
            <Path d="M14 100 C16 78 30 68 50 68 C70 68 84 78 86 100 Z" fill={s.style === 'hijab' ? darken(s.shirt) : s.shirt} />
            <Rect x={43} y={56} width={14} height={14} rx={5} fill={shade(s.skin)} />
            <Ellipse cx={50} cy={44} rx={17} ry={20} fill={s.skin} />
            {s.style === 'short' && <Path d="M33 40 C32 25 42 21 51 21 C61 21 69 27 67 40 C64 33 58 30 50 30 C42 30 36 33 33 40 Z" fill={s.hair} />}
            {s.style === 'long' && <Path d="M33 42 C33 26 42 22 51 22 C61 22 68 28 67 42 C60 34 53 30 45 31 C40 33 36 36 33 42 Z" fill={s.hair} />}
            {s.style === 'cap' && (
              <G>
                <Path d="M32 36 C32 24 42 20 50 20 C60 20 68 24 68 36 Z" fill={s.shirt} />
                <Path d="M50 34 L76 36 C76 39 70 40 64 39 L50 38 Z" fill={darken(s.shirt)} />
              </G>
            )}
            {s.style === 'bald-beard' && (
              <G>
                <Path d="M33 44 C32 36 34 31 37 29 C36 35 36 40 37 46 Z" fill={s.hair} />
                <Path d="M67 44 C68 36 66 31 63 29 C64 35 64 40 63 46 Z" fill={s.hair} />
              </G>
            )}
            {(s.beard || s.style === 'bald-beard') && (
              <Path d="M34 46 C35 60 42 66 50 66 C58 66 65 60 66 46 C63 54 58 57 50 57 C42 57 37 54 34 46 Z" fill={s.hair} opacity={s.style === 'bald-beard' ? 1 : 0.85} />
            )}
            <Circle cx={43.5} cy={44} r={2} fill="#2A211C" />
            <Circle cx={56.5} cy={44} r={2} fill="#2A211C" />
            <Path d="M44 53 C47 56 53 56 56 53" stroke="#7A4A3A" strokeWidth={1.8} fill="none" strokeLinecap="round" />
            {s.glasses && (
              <G stroke="#2E3B41" strokeWidth={1.6} fill="none">
                <Circle cx={43.5} cy={44} r={5.2} />
                <Circle cx={56.5} cy={44} r={5.2} />
                <Path d="M48.7 44 L51.3 44" />
              </G>
            )}
          </G>
        )}
      </Svg>
    </View>
  );
}

function hex(c: string) {
  const n = parseInt(c.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
const toHex = (r: number, g: number, b: number) => '#' + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
const tint = (c: string) => {
  const [r, g, b] = hex(c);
  return toHex(r + (255 - r) * 0.78, g + (255 - g) * 0.78, b + (255 - b) * 0.78);
};
const darken = (c: string) => {
  const [r, g, b] = hex(c);
  return toHex(r * 0.78, g * 0.78, b * 0.78);
};
const shade = (c: string) => {
  const [r, g, b] = hex(c);
  return toHex(r * 0.9, g * 0.9, b * 0.9);
};
