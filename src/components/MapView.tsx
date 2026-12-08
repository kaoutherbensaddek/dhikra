import { useState } from 'react';
import { Pressable, View, type GestureResponderEvent } from 'react-native';
import Svg, { Circle, G, Path, Polyline, Rect, Text as SvgText } from 'react-native-svg';
import { MAP_H, MAP_W, STREETS, pointAt } from '@/sim/geo';
import { useStore } from '@/store/useStore';
import type { Place, Pt } from '@/store/types';
import { usePalette } from '@/theme';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { patient } from '@/data/seed';

type Props = {
  height?: number;
  mode: 'patient' | 'caregiver';
  showZones?: boolean;
  showTrail?: boolean;
  showLabels?: boolean;
  routePath?: Pt[];
  focusPlace?: string;
  onPick?: (p: Pt) => void;
  pickPreview?: Pt | null;
  onPlacePress?: (p: Place) => void;
  zoom?: { cx: number; cy: number; w: number } | null;
};

export function MapView({ height = 260, mode, showZones = true, showTrail, showLabels = true, routePath, focusPlace, onPick, pickPreview, onPlacePress, zoom }: Props) {
  const p = usePalette();
  const places = useStore((s) => s.places);
  const zones = useStore((s) => s.zones);
  const nav = useStore((s) => s.nav);
  const trail = useStore((s) => s.trail);
  const sharing = useStore((s) => s.locationSharing);
  const emergency = useStore((s) => s.emergency.active);
  const realPos = useStore((s) => s.pos);
  const sharedPos = useStore((s) => s.sharedPos);
  const bracelet = useStore((s) => s.devices.find((d) => d.id === 'bracelet')!);
  const pos = mode === 'patient' || emergency ? realPos : sharedPos;
  const fix = bracelet.connected && bracelet.gps;
  const hidden = mode === 'caregiver' && !sharing && !emergency;
  const [w, setW] = useState(0);

  const vb = zoom ? { x: Math.max(0, zoom.cx - zoom.w / 2), y: Math.max(0, zoom.cy - (zoom.w * 0.8) / 2), w: zoom.w, h: zoom.w * 0.8 } : { x: 0, y: 0, w: MAP_W, h: MAP_H };
  const sx = (x: number) => ((x - vb.x) / vb.w) * 100;
  const sy = (y: number) => ((y - vb.y) / vb.h) * 100;
  const path = routePath ?? (nav.active ? nav.path : undefined);
  const done = nav.active && !routePath ? nav.path.length && pointAt(nav.path, nav.progress) : null;

  const onRelease = (e: GestureResponderEvent) => {
    if (!onPick || !w) return;
    const hgt = w * 0.8;
    const lx = e.nativeEvent.locationX;
    const ly = e.nativeEvent.locationY;
    onPick({ x: Math.round(vb.x + (lx / w) * vb.w), y: Math.round(vb.y + (ly / hgt) * vb.h) });
  };

  return (
    <View style={{ width: '100%', aspectRatio: 1.25, maxHeight: height ? undefined : undefined, borderRadius: 18, overflow: 'hidden', backgroundColor: p.mapLand }} onLayout={(e) => setW(e.nativeEvent.layout.width)}>
      <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0 }} onStartShouldSetResponder={() => !!onPick} onResponderRelease={onRelease}>
        <Svg width="100%" height="100%" viewBox={`${vb.x} ${vb.y} ${vb.w} ${vb.h}`}>
          <Rect x={0} y={0} width={MAP_W} height={MAP_H} fill={p.mapLand} />
          {/* city blocks */}
          {[60, 170, 470, 770].map((x, i) =>
            [60, 170, 420, 670].map((y, j) => {
              const bw = [72, 260, 260, 170][i];
              const bh = [72, 210, 210, 88][j];
              return <Rect key={`${i}-${j}`} x={x} y={y} width={bw} height={bh} rx={14} fill={p.mapBlock} />;
            }),
          )}
          {/* park */}
          <Rect x={470} y={420} width={262} height={212} rx={22} fill={p.mapPark} />
          <Circle cx={600} cy={525} r={26} fill={p.mapWater} />
          <Path d="M470 520 C520 500 560 540 600 525 C640 510 690 545 732 525" stroke={p.mapRoad} strokeWidth={6} fill="none" opacity={0.7} />
          {/* sea strip */}
          <Rect x={0} y={770} width={MAP_W} height={30} fill={p.mapWater} />
          {/* streets */}
          {STREETS.map((s) => (
            <G key={s.name}>
              <Path d={`M${s.a.x} ${s.a.y} L${s.b.x} ${s.b.y}`} stroke={p.mapRoadEdge} strokeWidth={30} strokeLinecap="round" />
              <Path d={`M${s.a.x} ${s.a.y} L${s.b.x} ${s.b.y}`} stroke={p.mapRoad} strokeWidth={24} strokeLinecap="round" />
            </G>
          ))}
          {showLabels &&
            STREETS.map((s) => {
              const vertical = s.a.x === s.b.x;
              const lx = vertical ? s.a.x + 5 : s.a.y === 400 ? 300 : 600;
              const ly = vertical ? 275 : s.a.y + 5;
              return (
                <SvgText fontFamily="PlusJakartaSans_600SemiBold" key={`l-${s.name}`} x={lx} y={ly} fontSize={15} fill={p.textFaint} fontWeight="600" textAnchor="middle" transform={vertical ? `rotate(-90 ${lx} ${ly})` : undefined}>
                  {s.name}
                </SvgText>
              );
            })}
          {/* safe zones */}
          {showZones &&
            zones
              .filter((z) => z.active)
              .map((z) => <Circle key={z.id} cx={z.x} cy={z.y} r={z.r} fill={p.accent} fillOpacity={0.08} stroke={p.accent} strokeWidth={4} strokeDasharray="16 12" />)}
          {/* trail */}
          {showTrail && trail.length > 1 && !hidden && <Polyline points={trail.map((t) => `${t.x},${t.y}`).join(' ')} stroke={p.info} strokeOpacity={0.45} strokeWidth={8} strokeDasharray="2 14" strokeLinecap="round" fill="none" />}
          {/* route */}
          {path && path.length > 1 && (
            <G>
              <Polyline points={path.map((q) => `${q.x},${q.y}`).join(' ')} stroke={p.primary} strokeOpacity={0.3} strokeWidth={16} strokeLinecap="round" strokeLinejoin="round" fill="none" />
              <Polyline points={path.map((q) => `${q.x},${q.y}`).join(' ')} stroke={p.primary} strokeWidth={7} strokeLinecap="round" strokeLinejoin="round" fill="none" />
            </G>
          )}
          {done ? <Circle cx={done.x} cy={done.y} r={4} fill={p.primary} /> : null}
          {pickPreview ? <Circle cx={pickPreview.x} cy={pickPreview.y} r={16} fill={p.warning} stroke="#fff" strokeWidth={4} /> : null}
          {/* patient accuracy halo */}
          {!hidden && <Circle cx={pos.x} cy={pos.y} r={fix ? 34 : 60} fill={emergency ? p.danger : fix ? p.info : p.textFaint} fillOpacity={0.15} />}
        </Svg>
      </View>

      {/* place markers */}
      {places.map((pl) => (
        <Pressable
          key={pl.id}
          accessibilityRole="button"
          accessibilityLabel={pl.name}
          pointerEvents={onPick ? 'none' : 'auto'}
          onPress={() => onPlacePress?.(pl)}
          style={{ position: 'absolute', left: `${sx(pl.x)}%`, top: `${sy(pl.y)}%`, transform: [{ translateX: -15 }, { translateY: -30 }], alignItems: 'center' }}
        >
          <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: focusPlace === pl.id ? p.primary : pl.approved ? p.surface : p.surface2, borderWidth: 2, borderColor: focusPlace === pl.id ? '#fff' : pl.approved ? p.primary : p.textFaint, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={pl.icon} size={15} color={focusPlace === pl.id ? '#fff' : pl.approved ? p.primary : p.textFaint} />
          </View>
          <View style={{ width: 0, height: 0, borderLeftWidth: 5, borderRightWidth: 5, borderTopWidth: 6, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: focusPlace === pl.id ? p.primary : pl.approved ? p.primary : p.textFaint }} />
        </Pressable>
      ))}

      {/* patient marker */}
      {!hidden && (
        <View pointerEvents="none" style={{ position: 'absolute', left: `${sx(pos.x)}%`, top: `${sy(pos.y)}%`, transform: [{ translateX: -17 }, { translateY: -17 }] }}>
          <Avatar spec={patient.avatar} size={34} ring={emergency ? p.danger : fix ? '#FFFFFF' : p.textFaint} />
        </View>
      )}
      {hidden && (
        <View style={{ position: 'absolute', left: 10, right: 10, bottom: 10, backgroundColor: p.surface, borderRadius: 12, padding: 10, flexDirection: 'row', gap: 8, alignItems: 'center' }}>
          <Icon name="lock" size={16} color={p.textMuted} />
          <View style={{ flex: 1 }}>
            <SvgLessText color={p.textMuted} text="Ahmed has paused location sharing. Location is still shared automatically during an SOS." />
          </View>
        </View>
      )}
    </View>
  );
}

import { Txt } from './ui';
function SvgLessText({ text, color }: { text: string; color: string }) {
  return (
    <Txt size={12} color={color}>
      {text}
    </Txt>
  );
}
