import { useEffect, useRef } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Polygon, Rect, Stop } from 'react-native-svg';
import { patient } from '@/data/seed';
import { fmtDistance } from '@/sim/geo';
import { useStore } from '@/store/useStore';
import { usePalette, useNow } from '@/theme';
import { fmtTime } from '@/utils/time';
import { Avatar } from './Avatar';
import { Icon } from './Icon';
import { Scene } from './Scene';
import { Row, SimBadge, Txt } from './ui';

export function useSpeaking() {
  const u = useStore((s) => s.utterances[s.utterances.length - 1]);
  const now = useNow(300);
  if (!u) return { u: undefined, speaking: false };
  const dur = Math.max(1800, u.text.split(' ').length * 330);
  return { u, speaking: now - u.t < dur };
}

/** What the smart-glasses camera "sees", with the HUD the wearer would see. Simulated. */
export function GlassesView({ height = 230, scanning, showHud = true, rounded = 18 }: { height?: number; scanning?: boolean; showHud?: boolean; rounded?: number }) {
  const p = usePalette();
  const g = useStore((s) => s.devices.find((d) => d.id === 'glasses')!);
  const inView = useStore((s) => s.inView);
  const room = useStore((s) => s.inViewRoom);
  const people = useStore((s) => s.people);
  const objects = useStore((s) => s.objects);
  const nav = useStore((s) => s.nav);
  const lastRec = useStore((s) => s.recognition[s.recognition.length - 1]);
  const now = useNow(500);
  const scan = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!scanning) return;
    const loop = Animated.loop(Animated.sequence([Animated.timing(scan, { toValue: 1, duration: 900, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(scan, { toValue: 0, duration: 900, useNativeDriver: Platform.OS !== 'web' })]));
    loop.start();
    return () => loop.stop();
  }, [scanning, scan]);

  if (!g.connected) {
    return (
      <View style={{ height, borderRadius: rounded, backgroundColor: '#111A1E', alignItems: 'center', justifyContent: 'center', gap: 8 }}>
        <Icon name="glasses" size={34} color="#6A838B" />
        <Txt size={14} weight="bold" color="#9DB3BA">
          Glasses disconnected
        </Txt>
        <Txt size={12} color="#6A838B">
          Camera feed unavailable
        </Txt>
      </View>
    );
  }

  const navigating = nav.active && nav.mode === 'guided';
  const recent = lastRec && now - lastRec.t < 9000 && !scanning;
  const next = navigating ? nav.steps.find((s, i) => i > 0 && s.at >= nav.progress - 1) : undefined;
  const toNext = next ? Math.max(0, next.at - nav.progress) : 0;
  const person = inView.kind === 'person' ? people.find((x) => x.id === inView.id) : undefined;
  const object = inView.kind === 'object' ? objects.find((x) => x.id === inView.id) : undefined;

  return (
    <View style={{ height, borderRadius: rounded, overflow: 'hidden', backgroundColor: '#1B2A30' }}>
      {navigating ? <StreetScene /> : <Scene kind={inView.kind === 'object' ? inView.room : room} height={height} style={{ borderRadius: 0 }} />}
      {!navigating && (inView.kind === 'person' || inView.kind === 'unknown') && (
        <View style={{ position: 'absolute', left: 0, right: 0, bottom: -height * 0.05, alignItems: 'center' }}>
          <Avatar spec={person?.avatar} photoUri={person?.photoUri} size={height * 0.62} bg="transparent" />
        </View>
      )}
      {!navigating && object && (
        <View style={{ position: 'absolute', left: 0, right: 0, top: height * 0.38, alignItems: 'center' }}>
          <View style={{ width: height * 0.34, height: height * 0.34, borderRadius: 16, backgroundColor: 'rgba(255,255,255,0.92)', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={object.icon} size={height * 0.18} color="#0F6378" />
          </View>
        </View>
      )}
      {/* focus brackets */}
      {!navigating && inView.kind !== 'none' && (
        <View pointerEvents="none" style={{ position: 'absolute', left: '26%', right: '26%', top: '14%', bottom: '14%' }}>
          {(['tl', 'tr', 'bl', 'br'] as const).map((c) => (
            <View
              key={c}
              style={{
                position: 'absolute',
                width: 22,
                height: 22,
                borderColor: recent && lastRec.result === 'match' ? '#7FE0D6' : recent ? '#F0AE4E' : '#FFFFFF',
                borderTopWidth: c[0] === 't' ? 3 : 0,
                borderBottomWidth: c[0] === 'b' ? 3 : 0,
                borderLeftWidth: c[1] === 'l' ? 3 : 0,
                borderRightWidth: c[1] === 'r' ? 3 : 0,
                top: c[0] === 't' ? 0 : undefined,
                bottom: c[0] === 'b' ? 0 : undefined,
                left: c[1] === 'l' ? 0 : undefined,
                right: c[1] === 'r' ? 0 : undefined,
              }}
            />
          ))}
          {scanning && <Animated.View style={{ position: 'absolute', left: 0, right: 0, height: 2, backgroundColor: '#7FE0D6', top: scan.interpolate({ inputRange: [0, 1], outputRange: ['5%', '95%'] }) }} />}
        </View>
      )}
      {showHud && (
        <>
          <Row between style={{ position: 'absolute', top: 8, left: 10, right: 10 }}>
            <Row gap={6} style={{ backgroundColor: 'rgba(8,24,31,0.55)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 3 }}>
              <View style={{ width: 7, height: 7, borderRadius: 4, backgroundColor: '#E8574A' }} />
              <Txt size={10.5} weight="bold" color="#FFFFFF" scale={false}>
                GLASSES CAM · SIM
              </Txt>
            </Row>
            <Txt size={11} weight="bold" color="#FFFFFF" scale={false} style={{ backgroundColor: 'rgba(8,24,31,0.55)', borderRadius: 999, paddingHorizontal: 8, paddingVertical: 2 }}>
              {fmtTime(now)}
            </Txt>
          </Row>
          {scanning && (
            <View style={{ position: 'absolute', bottom: 10, left: 10, right: 10, backgroundColor: 'rgba(8,24,31,0.7)', borderRadius: 12, padding: 8 }}>
              <Txt size={12.5} weight="semibold" color="#FFFFFF" center scale={false}>
                Analyzing (simulated recognition)…
              </Txt>
            </View>
          )}
          {recent && !navigating && (
            <View style={{ position: 'absolute', bottom: 10, left: 10, right: 10, backgroundColor: 'rgba(8,24,31,0.78)', borderRadius: 12, padding: 8, borderLeftWidth: 4, borderLeftColor: lastRec.result === 'match' ? '#7FE0D6' : '#F0AE4E' }}>
              <Txt size={14} weight="bold" color="#FFFFFF" scale={false}>
                {lastRec.result === 'match' ? lastRec.label : lastRec.result === 'uncertain' ? 'Not sure — no name shown' : 'Unknown person — no name shown'}
              </Txt>
              <Txt size={11} color="#BFD3D8" scale={false}>
                {lastRec.kind === 'face' ? 'Face' : 'Object'} match {Math.round(lastRec.confidence * 100)}% · simulated confidence
              </Txt>
            </View>
          )}
          {navigating && next && (
            <Row gap={10} style={{ position: 'absolute', bottom: 10, left: 10, right: 10, backgroundColor: 'rgba(8,24,31,0.78)', borderRadius: 14, padding: 10 }}>
              <View style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: '#139E98', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={next.kind === 'left' ? 'turnLeft' : next.kind === 'right' ? 'turnRight' : next.kind === 'arrive' ? 'pin' : 'up'} size={26} color="#FFFFFF" />
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={18} weight="extrabold" color="#FFFFFF" scale={false}>
                  {fmtDistance(toNext)}
                </Txt>
                <Txt size={12} color="#DDEEF2" scale={false} lines={2}>
                  {next.text}
                </Txt>
              </View>
            </Row>
          )}
          {navigating && nav.status === 'offroute' && (
            <View style={{ position: 'absolute', top: 36, left: 10, right: 10, backgroundColor: 'rgba(240,174,78,0.92)', borderRadius: 10, padding: 6 }}>
              <Txt size={12} weight="bold" color="#2A1A00" center scale={false}>
                Off route · recalculating
              </Txt>
            </View>
          )}
        </>
      )}
      {!showHud && <View />}
      <View pointerEvents="none" style={{ position: 'absolute', right: 8, top: 32 }}>
        {inView.kind === 'none' && !navigating ? <SimBadge label="No subject in view" /> : null}
      </View>
      {void p}
    </View>
  );
}

function StreetScene() {
  const nav = useStore((s) => s.nav);
  const next = nav.steps.find((s, i) => i > 0 && s.at >= nav.progress - 1);
  const turn = next?.kind;
  return (
    <Svg width="100%" height="100%" viewBox="0 0 320 220" preserveAspectRatio="xMidYMid slice">
      <Defs>
        <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#BFE0EE" />
          <Stop offset="1" stopColor="#E7F2F5" />
        </LinearGradient>
      </Defs>
      <Rect x={0} y={0} width={320} height={220} fill="url(#sky)" />
      <Rect x={0} y={100} width={320} height={120} fill="#C9D3CC" />
      <Polygon points="120,100 200,100 320,220 0,220" fill="#8F9A9E" />
      <Polygon points="157,100 163,100 170,220 150,220" fill="#F2F2EE" opacity={0.8} />
      <Rect x={0} y={40} width={70} height={70} fill="#E4D8C6" />
      <Rect x={250} y={30} width={70} height={80} fill="#DCE3E8" />
      <Rect x={14} y={56} width={18} height={16} fill="#A8D3E6" />
      <Rect x={268} y={50} width={18} height={16} fill="#A8D3E6" />
      {/* AR arrow painted on the road */}
      {turn === 'left' ? (
        <Path d="M170 210 L170 150 Q170 130 150 130 L120 130 L120 118 L96 138 L120 158 L120 146 L150 146 Q154 146 154 150 L154 210 Z" fill="#139E98" opacity={0.85} />
      ) : turn === 'right' ? (
        <Path d="M150 210 L150 150 Q150 130 170 130 L200 130 L200 118 L224 138 L200 158 L200 146 L170 146 Q166 146 166 150 L166 210 Z" fill="#139E98" opacity={0.85} />
      ) : (
        <Path d="M152 210 L152 140 L138 140 L160 112 L182 140 L168 140 L168 210 Z" fill="#139E98" opacity={0.85} />
      )}
    </Svg>
  );
}

export function EarpieceView({ compact }: { compact?: boolean }) {
  const p = usePalette();
  const ear = useStore((s) => s.devices.find((d) => d.id === 'earpiece')!);
  const { u, speaking } = useSpeaking();
  const bars = [0.4, 0.8, 0.55, 1, 0.65, 0.9, 0.45, 0.75, 0.5];
  const anim = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (!speaking) return;
    const l = Animated.loop(Animated.timing(anim, { toValue: 1, duration: 600, useNativeDriver: Platform.OS !== 'web' }));
    anim.setValue(0);
    l.start();
    return () => l.stop();
  }, [speaking, anim]);
  return (
    <View style={{ gap: 8 }}>
      <Row gap={10}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: speaking ? p.accent : p.surface2, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={ear.connected ? 'ear' : 'volume'} size={20} color={speaking ? '#fff' : p.textMuted} />
        </View>
        <Row gap={3} style={{ height: 28 }}>
          {bars.map((b, i) => (
            <Animated.View
              key={i}
              style={{
                width: 4,
                borderRadius: 2,
                backgroundColor: speaking ? p.accent : p.border,
                height: speaking ? anim.interpolate({ inputRange: [0, 0.5, 1], outputRange: [6 + b * 18, 6 + (1 - b) * 18 + 4, 6 + b * 18] }) : 6,
              }}
            />
          ))}
        </Row>
        <View style={{ flex: 1 }} />
        <Txt size={10.5} weight="semibold" muted scale={false}>
          {ear.connected ? 'Earpiece' : 'Phone speaker'}
        </Txt>
      </Row>
      <Txt size={compact ? 13 : 14.5} weight="medium" lines={compact ? 3 : 5}>
        {u ? `“${u.text}”` : 'Waiting for something to say…'}
      </Txt>
    </View>
  );
}

export function BraceletView({ size = 170 }: { size?: number }) {
  const p = usePalette();
  const b = useStore((s) => s.devices.find((d) => d.id === 'bracelet')!);
  const hr = useStore((s) => s.hr[s.hr.length - 1]);
  const bp = useStore((s) => s.bp[s.bp.length - 1]);
  const emergency = useStore((s) => s.emergency.active);
  const triggerSOS = useStore((s) => s.triggerSOS);
  const now = useNow(1000);
  const stale = hr && now - hr.t > 60 * 60_000;
  return (
    <View style={{ alignItems: 'center' }}>
      <View style={{ width: size * 0.42, height: size * 0.16, backgroundColor: '#2E3B41', borderTopLeftRadius: 10, borderTopRightRadius: 10 }} />
      <View style={{ flexDirection: 'row', alignItems: 'center' }}>
        <View style={{ width: size, height: size * 0.92, borderRadius: size * 0.26, backgroundColor: '#101A1E', borderWidth: 4, borderColor: '#3A4A50', padding: size * 0.08, justifyContent: 'space-between' }}>
          {emergency ? (
            <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: 4 }}>
              <Icon name="sos" size={size * 0.2} color="#F2675D" />
              <Txt size={size * 0.085} weight="extrabold" color="#F2675D" center scale={false}>
                SOS SENT
              </Txt>
            </View>
          ) : (
            <>
              <Row between>
                <Txt size={size * 0.075} weight="bold" color="#E6F0F2" scale={false}>
                  {fmtTime(now)}
                </Txt>
                <Row gap={3}>
                  <Icon name={b.connected && b.gps ? 'satellite' : 'wifiOff'} size={size * 0.07} color={b.connected && b.gps ? '#7FE0D6' : '#F0AE4E'} />
                  <Txt size={size * 0.065} color="#9DB3BA" scale={false}>
                    {b.battery}%
                  </Txt>
                </Row>
              </Row>
              <View style={{ alignItems: 'center' }}>
                <Row gap={4}>
                  <Icon name="heartPulse" size={size * 0.1} color="#F2675D" />
                  <Txt size={size * 0.17} weight="extrabold" color={b.connected ? '#FFFFFF' : '#6A838B'} scale={false}>
                    {b.connected && b.hrSensor && hr ? hr.v : '--'}
                  </Txt>
                  <Txt size={size * 0.065} color="#9DB3BA" scale={false}>
                    BPM
                  </Txt>
                </Row>
                <Txt size={size * 0.07} color="#9DB3BA" scale={false}>
                  {b.connected && bp ? `${bp.sys}/${bp.dia} mmHg` : 'BP unavailable'}
                  {stale ? ' · old' : ''}
                </Txt>
              </View>
              <Txt size={size * 0.055} color="#6A838B" center scale={false}>
                {b.connected ? 'SIMULATED SENSOR' : 'DISCONNECTED'}
              </Txt>
            </>
          )}
        </View>
        <Pressable accessibilityRole="button" accessibilityLabel="Bracelet SOS button" onPress={() => triggerSOS('bracelet')} style={({ pressed }) => ({ width: 14, height: size * 0.3, borderTopRightRadius: 6, borderBottomRightRadius: 6, backgroundColor: pressed ? '#F2675D' : '#C8382F', marginLeft: -2 })} />
      </View>
      <View style={{ width: size * 0.42, height: size * 0.16, backgroundColor: '#2E3B41', borderBottomLeftRadius: 10, borderBottomRightRadius: 10 }} />
      <Txt size={10.5} muted style={{ marginTop: 6 }} scale={false}>
        Red side button = physical SOS
      </Txt>
      {void p}
      {void patient}
    </View>
  );
}
