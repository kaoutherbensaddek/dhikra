import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { Scene } from '@/components/Scene';
import { Button, Card, IconButton, Row, SimBadge, Txt } from '@/components/ui';
import { Screen, useNav, type ScreenProps } from '@/nav/Phone';
import { dist } from '@/sim/geo';
import { useStore } from '@/store/useStore';
import { radius, usePalette, useLang, useNow, useT } from '@/theme';
import { fmtDate, fmtTime } from '@/utils/time';

export function ContactsScreen() {
  const p = usePalette();
  const t = useT();
  const people = useStore((s) => s.people);
  const startCall = useStore((s) => s.startCall);
  const fav = useStore((s) => s.toggleFavorite);
  const sorted = [...people].sort((a, b) => Number(b.favorite) - Number(a.favorite));
  return (
    <Screen title={t('family')} big>
      {sorted.map((x) => (
        <Card key={x.id} style={{ gap: 12 }}>
          <Row gap={14}>
            <Avatar spec={x.avatar} photoUri={x.photoUri} size={72} />
            <View style={{ flex: 1 }}>
              <Txt size={22} weight="extrabold">
                {x.name}
              </Txt>
              <Txt size={16} muted>
                {x.relationship}
              </Txt>
            </View>
            <IconButton icon="star" label="Favorite" color={x.favorite ? '#E0A100' : p.textFaint} onPress={() => fav(x.id)} />
          </Row>
          <Row gap={10}>
            <Button label={t('call')} icon="call" size="lg" onPress={() => startCall(x.id)} style={{ flex: 1 }} />
            <Button label={t('videoCall')} icon="video" kind="soft" size="lg" onPress={() => startCall(x.id, true)} style={{ flex: 1 }} />
          </Row>
        </Card>
      ))}
      <Txt size={12} faint center>
        Calls are simulated in this prototype. Numbers are fictional.
      </Txt>
    </Screen>
  );
}

export function MemoriesScreen() {
  const p = usePalette();
  const t = useT();
  const memories = useStore((s) => s.memories);
  const people = useStore((s) => s.people);
  const say = useStore((s) => s.say);
  const [i, setI] = useState(0);
  const m = memories[Math.min(i, memories.length - 1)];
  const upcoming = people.filter((x) => x.birthday).sort((a, b) => (a.birthday! < b.birthday! ? -1 : 1));
  if (!m) return <Screen title={t('memories')}>{null}</Screen>;
  return (
    <Screen title={t('memories')} subtitle={`${i + 1} / ${memories.length}`} big>
      <Card padded={false} style={{ overflow: 'hidden' }}>
        {m.photoUri ? <View style={{ height: 220, backgroundColor: p.surface2 }} /> : <Scene kind={m.scene} height={220} style={{ borderRadius: 0 }} />}
        <View style={{ padding: 16, gap: 8 }}>
          <Txt size={13} weight="bold" color={p.accent}>
            {m.date}
          </Txt>
          <Txt size={24} weight="extrabold">
            {m.title}
          </Txt>
          <Txt size={18}>{m.story}</Txt>
          {m.personIds.length > 0 && (
            <Row gap={8} wrap>
              {m.personIds.map((pid) => {
                const pp = people.find((x) => x.id === pid);
                return pp ? (
                  <Row key={pid} gap={6} style={{ backgroundColor: p.surface2, borderRadius: 999, paddingRight: 10 }}>
                    <Avatar spec={pp.avatar} size={30} />
                    <Txt size={14} weight="semibold">
                      {pp.name}
                    </Txt>
                  </Row>
                ) : null;
              })}
            </Row>
          )}
          <Button label={m.voice ? t('playMessage') : 'Read aloud'} icon="play" kind="soft" onPress={() => say(m.voice ?? `${m.title}. ${m.story}`)} />
          {m.voice ? <SimBadge label="Family voice recording simulated with text-to-speech" /> : null}
        </View>
      </Card>
      <Row gap={10}>
        <Button label="Previous" icon="left" kind="secondary" size="lg" onPress={() => setI((x) => (x - 1 + memories.length) % memories.length)} style={{ flex: 1 }} />
        <Button label="Next" icon="right" kind="primary" size="lg" onPress={() => setI((x) => (x + 1) % memories.length)} style={{ flex: 1 }} />
      </Row>
      <Card style={{ gap: 8 }}>
        <Txt size={15} weight="bold">
          Birthdays
        </Txt>
        {upcoming.map((x) => (
          <Row key={x.id} gap={10}>
            <Avatar spec={x.avatar} size={34} />
            <Txt size={15} style={{ flex: 1 }}>
              {x.name}
            </Txt>
            <Txt size={14} muted>
              {new Date(Date.UTC(2026, Number(x.birthday!.slice(0, 2)) - 1, Number(x.birthday!.slice(3)))).toUTCString().slice(5, 11)}
            </Txt>
          </Row>
        ))}
      </Card>
    </Screen>
  );
}

export function ComfortScreen({ params }: ScreenProps) {
  const p = usePalette();
  const t = useT();
  const lang = useLang();
  const nav = useNav();
  const now = useNow(1000);
  const openComfort = useStore((s) => s.openComfort);
  const people = useStore((s) => s.people);
  const memories = useStore((s) => s.memories);
  const say = useStore((s) => s.say);
  const startCall = useStore((s) => s.startCall);
  const pos = useStore((s) => s.pos);
  const home = useStore((s) => s.places.find((x) => x.id === 'home')!);
  const startNav = useStore((s) => s.startNav);
  const atHome = dist(pos, home) < 40;
  const breath = useRef(new Animated.Value(0)).current;
  const [photo, setPhoto] = useState(0);
  const amina = people.find((x) => x.id === 'amina');

  useEffect(() => {
    if (!params.fromAssistant) openComfort();
    const l = Animated.loop(Animated.sequence([Animated.timing(breath, { toValue: 1, duration: 4000, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(breath, { toValue: 0, duration: 4000, useNativeDriver: Platform.OS !== 'web' })]));
    l.start();
    const id = setInterval(() => setPhoto((x) => x + 1), 5000);
    return () => {
      l.stop();
      clearInterval(id);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const mem = memories[photo % Math.max(1, memories.length)];

  return (
    <Screen title=" " big headerTone={p.accentSoft} style={{ backgroundColor: p.accentSoft }}>
      <View style={{ alignItems: 'center', gap: 6 }}>
        <Txt size={30} weight="extrabold" center color={p.primary}>
          {t('youAreSafe')}, Ahmed
        </Txt>
        <Txt size={18} center>
          {atHome ? t('youAreAtHome') : t('youAreOut')} · {fmtTime(now, lang)}
        </Txt>
        <Txt size={16} muted center>
          {fmtDate(now, lang)}
        </Txt>
      </View>
      <View style={{ alignItems: 'center', justifyContent: 'center', height: 170 }}>
        <Animated.View style={{ position: 'absolute', width: 150, height: 150, borderRadius: 75, backgroundColor: p.accent, opacity: breath.interpolate({ inputRange: [0, 1], outputRange: [0.15, 0.32] }), transform: [{ scale: breath.interpolate({ inputRange: [0, 1], outputRange: [0.7, 1.08] }) }] }} />
        <View style={{ width: 92, height: 92, borderRadius: 46, backgroundColor: p.surface, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="comfort" size={40} color={p.accent} />
        </View>
      </View>
      <Txt size={16} center muted>
        {t('breathe')}
      </Txt>
      {mem && (
        <Card padded={false} style={{ overflow: 'hidden' }}>
          <Scene kind={mem.scene} height={140} style={{ borderRadius: 0 }} />
          <View style={{ padding: 12 }}>
            <Txt size={17} weight="bold">
              {mem.title}
            </Txt>
            <Txt size={14} muted lines={2}>
              {mem.story}
            </Txt>
          </View>
        </Card>
      )}
      {amina && (
        <Pressable accessibilityRole="button" onPress={() => say(amina.voiceMessage ?? '')} style={{ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: p.surface, borderRadius: radius.lg, padding: 12 }}>
          <Avatar spec={amina.avatar} size={52} />
          <View style={{ flex: 1 }}>
            <Txt size={16} weight="bold">
              Message from Amina
            </Txt>
            <Txt size={13} muted>
              “I will come and see you today at five.”
            </Txt>
          </View>
          <Icon name="play" size={24} color={p.accent} />
        </Pressable>
      )}
      <Button label={t('callAmina')} icon="call" size="xl" onPress={() => startCall('amina')} />
      {!atHome && (
        <Button
          label={t('takeMeHome')}
          icon="home"
          kind="secondary"
          size="lg"
          onPress={() => {
            const r = startNav('home');
            if (r.ok) nav.replace('navigate');
          }}
        />
      )}
      <Txt size={12} center faint>
        Your family has been gently informed that you opened this page.
      </Txt>
    </Screen>
  );
}
