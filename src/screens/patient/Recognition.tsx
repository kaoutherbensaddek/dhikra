import { useEffect, useRef, useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Rect, Text as SvgText } from 'react-native-svg';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { Banner, Button, Card, Chip, Row, SimBadge, Txt } from '@/components/ui';
import { GlassesView } from '@/components/Wearables';
import { ROOMS } from '@/data/seed';
import { Screen, useNav, type ScreenProps } from '@/nav/Phone';
import { useStore } from '@/store/useStore';
import type { RecognitionLog } from '@/store/types';
import { radius, usePalette, useNow, useT } from '@/theme';
import { ago } from '@/utils/time';

export function FaceScreen({ params }: ScreenProps) {
  const p = usePalette();
  const t = useT();
  const nav = useNav();
  const scanFace = useStore((s) => s.scanFace);
  const people = useStore((s) => s.people);
  const inView = useStore((s) => s.inView);
  const setInView = useStore((s) => s.setInView);
  const glasses = useStore((s) => s.devices.find((d) => d.id === 'glasses')!);
  const startCall = useStore((s) => s.startCall);
  const say = useStore((s) => s.say);
  const [scanning, setScanning] = useState(false);
  const [result, setResult] = useState<RecognitionLog | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const run = () => {
    if (!glasses.connected) return;
    setResult(null);
    setScanning(true);
    timer.current = setTimeout(() => {
      const r = scanFace();
      setScanning(false);
      if ('error' in r) return;
      setResult(r);
    }, 1900);
  };
  useEffect(() => {
    if (params.autoScan) run();
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.autoScan, params.nonce]);

  const person = result?.result === 'match' ? people.find((x) => x.id === result.targetId) : undefined;

  return (
    <Screen title={t('whoIsThis')} big>
      <GlassesView height={250} scanning={scanning} />
      {!glasses.connected ? (
        <Banner tone="warning" icon="glasses" title={t('notConnected')} body={t('reconnectHint')} />
      ) : (
        <Button label={scanning ? t('scanning') : t('scan')} icon="face" size="xl" onPress={run} disabled={scanning} testID="scan-face" />
      )}

      {person && result && (
        <Card style={{ gap: 12, borderColor: p.accent, borderWidth: 2 }}>
          <Row gap={14}>
            <Avatar spec={person.avatar} photoUri={person.photoUri} size={84} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt size={28} weight="extrabold">
                {person.name}
              </Txt>
              <Txt size={18} weight="semibold" color={p.accent}>
                Your {person.relationship}
              </Txt>
              <SimBadge label={`${Math.round(result.confidence * 100)}% match · simulated`} />
            </View>
          </Row>
          <Txt size={17}>{person.context}</Txt>
          {person.memories.slice(0, 2).map((m) => (
            <Row key={m} gap={8} align="flex-start">
              <Icon name="heart" size={16} color={p.accent} />
              <Txt size={15} muted style={{ flex: 1 }}>
                {m}
              </Txt>
            </Row>
          ))}
          <Row gap={10}>
            <Button label={t('call')} icon="call" kind="soft" onPress={() => startCall(person.id)} style={{ flex: 1 }} />
            {person.voiceMessage ? <Button label={t('playMessage')} icon="play" kind="soft" onPress={() => say(person.voiceMessage!)} style={{ flex: 1 }} /> : null}
          </Row>
        </Card>
      )}
      {result && result.result !== 'match' && (
        <Card style={{ gap: 10, borderColor: p.warning, borderWidth: 2 }}>
          <Row gap={12}>
            <Avatar size={64} />
            <View style={{ flex: 1 }}>
              <Txt size={21} weight="extrabold">
                {t('notSure')}
              </Txt>
              <SimBadge label={`Best match ${Math.round(result.confidence * 100)}% — below 80%, no name given`} />
            </View>
          </Row>
          <Txt size={16}>{t('notSureBody')}</Txt>
          <Button label={t('callAmina')} icon="call" kind="soft" onPress={() => startCall('amina')} />
        </Card>
      )}

      <Card style={{ gap: 8 }} tone={p.simSoft}>
        <Row gap={6}>
          <Icon name="flask" size={16} color={p.sim} />
          <Txt size={13} weight="bold" color={p.sim}>
            Demo: who is in front of the glasses?
          </Txt>
        </Row>
        <Row wrap gap={8}>
          {people
            .filter((x) => x.recognizable)
            .slice(0, 4)
            .map((x) => (
              <Chip key={x.id} label={x.name} active={inView.kind === 'person' && inView.id === x.id} onPress={() => setInView({ kind: 'person', id: x.id })} />
            ))}
          <Chip label="Unknown person" active={inView.kind === 'unknown'} onPress={() => setInView({ kind: 'unknown' })} />
        </Row>
      </Card>
      <Button label="Recognition history" kind="ghost" icon="clock" onPress={() => nav.push('recHistory')} />
    </Screen>
  );
}

export function ObjectsScreen({ params }: ScreenProps) {
  const p = usePalette();
  const t = useT();
  const objects = useStore((s) => s.objects);
  const findObject = useStore((s) => s.findObject);
  const identify = useStore((s) => s.identifyObject);
  const glasses = useStore((s) => s.devices.find((d) => d.id === 'glasses')!);
  const inView = useStore((s) => s.inView);
  const setInView = useStore((s) => s.setInView);
  const now = useNow(5000);
  const [focus, setFocus] = useState<string>((params.focus as string) ?? 'keys');
  const [scanning, setScanning] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const sel = objects.find((o) => o.id === focus) ?? objects[0];

  useEffect(() => {
    if (params.focus) {
      setFocus(params.focus as string);
      setMsg(findObject(params.focus as string));
    }
    if (params.autoIdentify) {
      setScanning(true);
      const id = setTimeout(() => {
        setScanning(false);
        const r = identify();
        if (!('error' in r) && r.targetId) {
          setFocus(r.targetId);
          setMsg(null);
        }
      }, 1700);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.focus, params.autoIdentify, params.nonce]);

  return (
    <Screen title={t('findMyThings')} big>
      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 10 }}>
        {objects.map((o) => (
          <Pressable
            key={o.id}
            accessibilityRole="button"
            accessibilityLabel={o.name}
            onPress={() => {
              setFocus(o.id);
              setMsg(findObject(o.id));
            }}
            style={{ width: '31%', alignItems: 'center', gap: 6, paddingVertical: 12, borderRadius: radius.lg, borderWidth: 2, borderColor: focus === o.id ? p.accent : p.border, backgroundColor: focus === o.id ? p.accentSoft : p.surface }}
          >
            <Icon name={o.icon} size={28} color={focus === o.id ? p.accent : p.textMuted} />
            <Txt size={13} weight="bold" center lines={1}>
              {o.name}
            </Txt>
          </Pressable>
        ))}
      </View>

      {sel && (
        <Card style={{ gap: 10 }}>
          <Txt size={13} weight="bold" muted>
            {t('where')}
          </Txt>
          <Txt size={21} weight="extrabold">
            {sel.room}
          </Txt>
          <Txt size={17}>{sel.spot}</Txt>
          <FloorPlan room={sel.room} />
          <Row between>
            <Txt size={13} muted>
              {t('lastSeen')}: {ago(sel.lastSeen, now)}
            </Txt>
            <SimBadge label="Seen by glasses" />
          </Row>
          {msg ? <Banner tone="info" icon="ear" title="Spoken in your earpiece" body={msg} /> : null}
        </Card>
      )}

      <Card style={{ gap: 10 }}>
        <Txt size={17} weight="bold">
          {t('whatIsThis')}
        </Txt>
        {glasses.connected ? (
          <>
            <GlassesView height={170} scanning={scanning} />
            <Button
              label={scanning ? t('scanning') : t('scan')}
              icon="scan"
              size="lg"
              disabled={scanning}
              onPress={() => {
                setScanning(true);
                setTimeout(() => {
                  setScanning(false);
                  const r = identify();
                  if (!('error' in r) && r.targetId) setFocus(r.targetId);
                  setMsg(null);
                }, 1600);
              }}
            />
            <Row wrap gap={6}>
              <Txt size={12} weight="bold" color={p.sim}>
                Demo · object in view:
              </Txt>
              {objects.slice(0, 5).map((o) => (
                <Chip key={o.id} label={o.name} active={inView.kind === 'object' && inView.id === o.id} onPress={() => setInView({ kind: 'object', id: o.id, room: ROOMS[(objects.indexOf(o) + 1) % ROOMS.length], spot: 'on the counter' })} />
              ))}
            </Row>
          </>
        ) : (
          <Banner tone="warning" icon="glasses" title={t('notConnected')} body={t('reconnectHint')} />
        )}
      </Card>
    </Screen>
  );
}

const PLAN: Record<string, { x: number; y: number; w: number; h: number }> = {
  'Living room': { x: 6, y: 6, w: 150, h: 92 },
  Kitchen: { x: 160, y: 6, w: 94, h: 92 },
  Bedroom: { x: 6, y: 102, w: 110, h: 72 },
  Bathroom: { x: 120, y: 102, w: 60, h: 72 },
  Entrance: { x: 184, y: 102, w: 70, h: 72 },
};

export function FloorPlan({ room }: { room: string }) {
  const p = usePalette();
  return (
    <View style={{ aspectRatio: 260 / 180, width: '100%' }}>
      <Svg width="100%" height="100%" viewBox="0 0 260 180">
        {Object.entries(PLAN).map(([name, r]) => (
          <Rect key={name} x={r.x} y={r.y} width={r.w} height={r.h} rx={8} fill={name === room ? p.accentSoft : p.surface2} stroke={name === room ? p.accent : p.border} strokeWidth={name === room ? 3 : 1.5} />
        ))}
        {Object.entries(PLAN).map(([name, r]) => (
          <SvgText fontFamily="PlusJakartaSans_600SemiBold" key={`t${name}`} x={r.x + r.w / 2} y={r.y + r.h / 2 + 4} fontSize={11} fontWeight={name === room ? '700' : '500'} fill={name === room ? p.accent : p.textMuted} textAnchor="middle">
            {name}
          </SvgText>
        ))}
      </Svg>
    </View>
  );
}

export function RecognitionHistory() {
  const p = usePalette();
  const rec = useStore((s) => s.recognition);
  const now = useNow(10000);
  return (
    <Screen title="Recognition history" subtitle="Stored only on this phone">
      {[...rec].reverse().map((r) => (
        <Card key={r.id} style={{ gap: 4 }}>
          <Row between>
            <Row gap={8}>
              <Icon name={r.kind === 'face' ? 'face' : 'key'} size={18} color={r.result === 'match' ? p.accent : p.warning} />
              <Txt size={15} weight="bold">
                {r.label}
              </Txt>
            </Row>
            <Txt size={12} muted>
              {ago(r.t, now)}
            </Txt>
          </Row>
          <Txt size={12.5} muted>
            {r.result === 'match' ? 'Matched' : r.result === 'uncertain' ? 'Uncertain — no identity given' : 'Not recognized'} · {Math.round(r.confidence * 100)}% simulated confidence
          </Txt>
        </Card>
      ))}
    </Screen>
  );
}
