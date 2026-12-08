import { useMemo } from 'react';
import { Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { MapView } from '@/components/MapView';
import { Scene } from '@/components/Scene';
import { Banner, Button, Card, Progress, Row, SimBadge, Txt } from '@/components/ui';
import { EarpieceView, GlassesView } from '@/components/Wearables';
import { Screen, useNav, useOverlay, type ScreenProps } from '@/nav/Phone';
import { computeRoute, dist, fmtDistance, pathLength, walkMinutes } from '@/sim/geo';
import { useStore } from '@/store/useStore';
import { radius, usePalette, useT } from '@/theme';

export function PlacesScreen() {
  const p = usePalette();
  const t = useT();
  const nav = useNav();
  const places = useStore((s) => s.places);
  const pos = useStore((s) => s.pos);
  const approved = places.filter((x) => x.approved);
  return (
    <Screen title={t('places')} big>
      <Button label={t('takeMeHome')} icon="home" size="xl" onPress={() => nav.push('placeDetail', { id: 'home' })} />
      {approved
        .filter((x) => x.id !== 'home')
        .map((pl) => {
          const d = pathLength(computeRoute(pos, pl));
          return (
            <Pressable key={pl.id} accessibilityRole="button" accessibilityLabel={pl.name} onPress={() => nav.push('placeDetail', { id: pl.id })} style={({ pressed }) => ({ flexDirection: 'row', gap: 12, alignItems: 'center', backgroundColor: p.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: p.border, padding: 10, opacity: pressed ? 0.85 : 1 })}>
              <Scene kind={pl.scene} height={74} style={{ width: 96, borderRadius: 12 }} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt size={18} weight="bold">
                  {pl.name}
                </Txt>
                <Txt size={14} muted>
                  {dist(pos, pl) < 30 ? 'You are here' : `${walkMinutes(d)} ${t('min')} ${t('walking')} · ${fmtDistance(d)}`}
                </Txt>
              </View>
              <Icon name="right" size={22} color={p.textFaint} />
            </Pressable>
          );
        })}
      <Txt size={12} faint center>
        Only places approved by your family are shown.
      </Txt>
    </Screen>
  );
}

export function PlaceDetail({ params }: ScreenProps) {
  const p = usePalette();
  const t = useT();
  const nav = useNav();
  const overlay = useOverlay();
  const place = useStore((s) => s.places.find((x) => x.id === params.id));
  const pos = useStore((s) => s.pos);
  const startNav = useStore((s) => s.startNav);
  const navState = useStore((s) => s.nav);
  const route = useMemo(() => (place ? computeRoute(pos, place) : []), [place, pos]);
  if (!place) return <Screen title="Place">{null}</Screen>;
  const d = pathLength(route);
  const here = dist(pos, place) < 30;
  return (
    <Screen title={place.name} big>
      <Scene kind={place.scene} height={150} />
      <Txt size={17}>{place.description}</Txt>
      <MapView mode="patient" routePath={route} focusPlace={place.id} showZones={false} />
      <Row gap={10}>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Txt size={24} weight="extrabold">
            {walkMinutes(d)} {t('min')}
          </Txt>
          <Txt size={13} muted>
            {t('walking')}
          </Txt>
        </Card>
        <Card style={{ flex: 1, alignItems: 'center' }}>
          <Txt size={24} weight="extrabold">
            {fmtDistance(d)}
          </Txt>
          <Txt size={13} muted>
            {place.address}
          </Txt>
        </Card>
      </Row>
      {here ? (
        <Banner tone="success" icon="pin" title={`You are at ${place.name}`} />
      ) : (
        <Button
          label={navState.active && navState.destId === place.id ? 'Continue guidance' : `${t('start')} · ${place.name}`}
          icon="navigation"
          size="xl"
          testID="start-nav"
          onPress={() => {
            if (navState.active && navState.destId === place.id) return nav.push('navigate');
            const r = startNav(place.id);
            if (r.ok) nav.replace('navigate');
            else overlay.toast(r.reason ?? 'Cannot start', 'warning');
          }}
        />
      )}
      <Row style={{ justifyContent: 'center' }}>
        <SimBadge label="Route is calculated on a simulated map — not real-world GPS guidance" />
      </Row>
    </Screen>
  );
}

export function NavigateScreen() {
  const p = usePalette();
  const t = useT();
  const nav = useNav();
  const s = useStore((x) => x.nav);
  const stop = useStore((x) => x.stopNav);
  const startCall = useStore((x) => x.startCall);
  const prompt = useStore((x) => x.patientPrompt);
  const places = useStore((x) => x.places);
  const bracelet = useStore((x) => x.devices.find((d) => d.id === 'bracelet')!);
  const setPrompt = useStore((x) => x.setPatientPrompt);
  const triggerSOS = useStore((x) => x.triggerSOS);
  const dest = places.find((x) => x.id === s.destId);
  const arrivedPlace = prompt?.kind === 'arrived' ? places.find((x) => x.id === prompt.placeId) : undefined;

  if (!s.active || s.mode !== 'guided') {
    return (
      <Screen title={arrivedPlace ? t('arrived') : 'Guidance'} big>
        {arrivedPlace ? (
          <>
            <Scene kind={arrivedPlace.scene} height={180} />
            <Card style={{ alignItems: 'center', gap: 6, borderColor: p.success, borderWidth: 2 }}>
              <Icon name="checkCircle" size={44} color={p.success} />
              <Txt size={24} weight="extrabold" center>
                {t('arrived')}
              </Txt>
              <Txt size={18} center>
                {arrivedPlace.name}
              </Txt>
            </Card>
            <Button
              label={t('home')}
              icon="home"
              size="lg"
              onPress={() => {
                setPrompt(null);
                nav.reset('home');
              }}
            />
          </>
        ) : (
          <Banner tone="info" icon="navigation" title="No active guidance" body="Choose a place to start walking guidance." />
        )}
        {!arrivedPlace && <Button label={t('places')} onPress={() => nav.replace('places')} />}
      </Screen>
    );
  }
  const next = s.steps.find((st, i) => i > 0 && st.at >= s.progress - 1);
  const remaining = Math.max(0, s.total - s.progress);
  return (
    <Screen title={`→ ${dest?.name}`} subtitle={`${fmtDistance(remaining)} · ${walkMinutes(remaining)} ${t('min')}`} big>
      {!bracelet.gps || !bracelet.connected ? <Banner tone="warning" icon="satellite" title="GPS signal lost" body="Stay where you are. Guidance will continue when the signal returns." /> : null}
      {s.status === 'offroute' && <Banner tone="warning" icon="route" title="Different street" body="You went a different way. Please wait — I am finding a new route." />}
      <Card style={{ backgroundColor: p.primary, borderColor: p.primary, gap: 10 }}>
        <Row gap={14}>
          <View style={{ width: 70, height: 70, borderRadius: 35, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={next?.kind === 'left' ? 'turnLeft' : next?.kind === 'right' ? 'turnRight' : next?.kind === 'arrive' ? 'pin' : 'up'} size={40} color={p.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt size={30} weight="extrabold" color="#FFFFFF">
              {next ? fmtDistance(Math.max(0, next.at - s.progress)) : ''}
            </Txt>
            <Txt size={17} weight="semibold" color="#DDF2F4">
              {next?.text ?? ''}
            </Txt>
          </View>
        </Row>
        <Progress value={s.progress / Math.max(1, s.total)} color="#7FE0D6" />
      </Card>
      <MapView mode="patient" focusPlace={s.destId} showZones={false} zoom={{ cx: useStore.getState().pos.x, cy: useStore.getState().pos.y, w: 560 }} />
      <Row gap={10} align="flex-start">
        <Card style={{ flex: 1, gap: 6 }} padded>
          <Row gap={6}>
            <Icon name="glasses" size={15} color={p.textMuted} />
            <Txt size={12} weight="bold" muted>
              Glasses view
            </Txt>
          </Row>
          <GlassesView height={120} rounded={12} />
        </Card>
        <Card style={{ flex: 1 }} padded>
          <EarpieceView compact />
        </Card>
      </Row>
      <Row gap={10}>
        <Button label={t('callAmina')} icon="call" kind="secondary" size="lg" onPress={() => startCall('amina')} style={{ flex: 1 }} />
        <Button label={t('help')} icon="sos" kind="danger" size="lg" onPress={() => triggerSOS('app')} style={{ flex: 1 }} />
      </Row>
      <Button
        label={t('stop')}
        kind="ghost"
        onPress={() => {
          stop('Stopped by Ahmed');
          nav.reset('home');
        }}
      />
      <Row style={{ justifyContent: 'center' }}>
        <SimBadge label="Simulated GPS movement · demo walking speed" />
      </Row>
    </Screen>
  );
}
