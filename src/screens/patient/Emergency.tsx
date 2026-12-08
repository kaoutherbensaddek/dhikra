import { useEffect, useState } from 'react';
import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { MapView } from '@/components/MapView';
import { Banner, Button, Card, Row, Txt } from '@/components/ui';
import { Screen, useNav } from '@/nav/Phone';
import { fmtLatLng } from '@/sim/geo';
import { useStore } from '@/store/useStore';
import { usePalette, useLang, useT } from '@/theme';
import { fmtTime } from '@/utils/time';

export function SosConfirm({ onDone, source = 'app' }: { onDone: () => void; source?: 'app' | 'assistant' }) {
  const p = usePalette();
  const t = useT();
  const trigger = useStore((s) => s.triggerSOS);
  const [n, setN] = useState(10);
  useEffect(() => {
    const id = setInterval(() => setN((x) => x - 1), 1000);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (n <= 0) {
      trigger(source);
      onDone();
    }
  }, [n, trigger, onDone, source]);
  return (
    <View style={{ gap: 14, alignItems: 'stretch' }}>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: p.dangerSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="sos" size={36} color={p.danger} />
        </View>
        <Txt size={22} weight="extrabold" center>
          {t('sendHelpQ')}
        </Txt>
        <Txt size={14} muted center>
          Sends automatically in {n} s
        </Txt>
      </View>
      <Button
        testID="sos-yes"
        label={t('yesHelp')}
        kind="danger"
        size="xl"
        onPress={() => {
          trigger(source);
          onDone();
        }}
      />
      <Button label={t('cancel')} kind="secondary" size="lg" onPress={onDone} />
    </View>
  );
}

export function EmergencyScreen() {
  const p = usePalette();
  const t = useT();
  const lang = useLang();
  const nav = useNav();
  const e = useStore((s) => s.emergency);
  const cancel = useStore((s) => s.patientCancelSOS);
  const startCall = useStore((s) => s.startCall);
  const people = useStore((s) => s.people);
  const supervisors = useStore((s) => s.supervisors);
  const alert = useStore((s) => s.alerts.find((a) => a.id === s.emergency.id));
  if (!e.active) {
    return (
      <Screen title={t('help')} big>
        <Banner tone="success" icon="checkCircle" title="No active emergency" body="If you need help, press the red SOS button or the button on your bracelet." />
        <Button label={t('home')} icon="home" size="lg" onPress={() => nav.reset('home')} />
      </Screen>
    );
  }
  const responder = e.responder ? people.find((x) => e.responder?.startsWith(x.name)) : undefined;
  return (
    <Screen title=" " big headerTone={p.dangerSoft} style={{ backgroundColor: p.dangerSoft }} noBack>
      <View style={{ alignItems: 'center', gap: 8 }}>
        <View style={{ width: 84, height: 84, borderRadius: 42, backgroundColor: p.danger, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="sos" size={42} color="#fff" />
        </View>
        <Txt size={30} weight="extrabold" color={p.danger} center>
          {t('helpOnWay')}
        </Txt>
        <Txt size={18} center>
          {t('stayCalm')}
        </Txt>
        <Txt size={13} muted center>
          Sent at {fmtTime(e.t ?? 0, lang)} · {e.source === 'bracelet' ? 'bracelet button' : 'phone'}
        </Txt>
      </View>
      {responder ? (
        <Card style={{ borderColor: p.success, borderWidth: 2, gap: 8 }}>
          <Row gap={12}>
            <Avatar spec={responder.avatar} size={60} />
            <View style={{ flex: 1 }}>
              <Txt size={20} weight="extrabold">
                {responder.name} is coming
              </Txt>
              <Txt size={14} muted>
                She has seen your message
              </Txt>
            </View>
          </Row>
          <Button label={`${t('call')} ${responder.name}`} icon="call" kind="success" size="lg" onPress={() => startCall(responder.id)} />
        </Card>
      ) : (
        <Card style={{ gap: 6 }}>
          <Txt size={15} weight="bold">
            Notified
          </Txt>
          {(alert?.notified ?? []).map((id) => {
            const sv = supervisors.find((x) => x.id === id);
            return sv ? (
              <Row key={id} gap={8}>
                <Icon name="check" size={16} color={p.success} />
                <Txt size={15}>{sv.name}</Txt>
              </Row>
            ) : null;
          })}
        </Card>
      )}
      <MapView mode="patient" showZones={false} zoom={{ cx: e.pos?.x ?? 300, cy: e.pos?.y ?? 650, w: 500 }} />
      <Txt size={12} muted center>
        Location shared: {e.pos ? fmtLatLng(e.pos) : '—'} (simulated)
      </Txt>
      <Button label={t('callAmina')} icon="call" size="lg" kind="secondary" onPress={() => startCall('amina')} />
      <Button label={t('imOk')} kind="ghost" onPress={cancel} />
    </Screen>
  );
}
