import { useState } from 'react';
import { View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Badge, Banner, Button, Card, Divider, Field, ListRow, Progress, Row, Segmented, SimBadge, Toggle, Txt } from '@/components/ui';
import { BraceletView, EarpieceView, GlassesView } from '@/components/Wearables';
import { LANG_LABEL } from '@/i18n/strings';
import { Screen, useNav, useOverlay } from '@/nav/Phone';
import { useStore } from '@/store/useStore';
import type { Device, Lang } from '@/store/types';
import { usePalette, useNow, useT } from '@/theme';
import { ago } from '@/utils/time';

export function SettingsScreen() {
  const p = usePalette();
  const t = useT();
  const nav = useNav();
  const overlay = useOverlay();
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.setSettings);
  const pin = useStore((s) => s.caregiverPin);
  return (
    <Screen title={t('settings')} big>
      <Card style={{ gap: 12 }}>
        <Txt size={15} weight="bold">
          {t('language')}
        </Txt>
        <Segmented<Lang> value={settings.lang} onChange={(l) => set({ lang: l })} options={(['en', 'fr', 'ar'] as Lang[]).map((l) => ({ value: l, label: LANG_LABEL[l] }))} />
        <Txt size={15} weight="bold">
          {t('textSize')}
        </Txt>
        <Segmented value={String(settings.textScale)} onChange={(v) => set({ textScale: Number(v) })} options={[{ value: '1', label: 'A' }, { value: '1.12', label: 'A+' }, { value: '1.25', label: 'A++' }]} />
        <Txt size={15} weight="bold">
          {t('theme')}
        </Txt>
        <Segmented value={settings.theme} onChange={(v) => set({ theme: v as 'light' | 'dark' })} options={[{ value: 'light', label: '☀ Light' }, { value: 'dark', label: '☾ Dark' }]} />
        <Toggle label={t('voice')} sub="Spoken replies through the earpiece (text-to-speech where available)" value={settings.voice} onChange={(v) => set({ voice: v })} />
      </Card>
      <Card padded style={{ gap: 0 }}>
        <ListRow icon="watch" title={t('devices')} subtitle="Glasses · earpiece · bracelet" onPress={() => nav.push('devices')} />
        <Divider />
        <ListRow icon="shieldCheck" title={t('privacy')} subtitle="What is stored and who can see it" onPress={() => nav.push('privacy')} />
        <Divider />
        <ListRow
          icon="users"
          title={t('caregiverMode')}
          subtitle="For family members — PIN required"
          onPress={() =>
            overlay.sheet(
              <PinSheet
                expected={pin}
                onOk={() => {
                  overlay.sheet(null);
                  nav.push('switchToCaregiver');
                }}
              />,
            )
          }
        />
        <Divider />
        <ListRow icon="flask" iconColor={p.sim} iconBg={p.simSoft} title={t('demoMode')} subtitle="Trigger simulated events for presentations" onPress={() => nav.push('demo')} />
      </Card>
    </Screen>
  );
}

function PinSheet({ expected, onOk }: { expected: string; onOk: () => void }) {
  const [v, setV] = useState('');
  const [err, setErr] = useState<string | undefined>();
  return (
    <View style={{ gap: 12 }}>
      <Txt size={20} weight="extrabold">
        Caregiver PIN
      </Txt>
      <Field label="Enter PIN (demo PIN: 1234)" value={v} onChange={(x) => { setV(x); setErr(undefined); }} keyboard="numeric" error={err} />
      <Button label="Unlock caregiver mode" onPress={() => (v === expected ? onOk() : setErr('Incorrect PIN'))} />
      <Txt size={11.5} muted>
        Prototype note: the PIN is a local demo gate, not production-grade authentication.
      </Txt>
    </View>
  );
}

export function DevicesScreen() {
  const p = usePalette();
  const devices = useStore((s) => s.devices);
  return (
    <Screen title="My devices" big>
      {devices.map((d) => (
        <DeviceCard key={d.id} d={d} />
      ))}
      <Card style={{ gap: 10 }}>
        <Txt size={15} weight="bold">
          Live view
        </Txt>
        <GlassesView height={150} />
        <EarpieceView compact />
        <BraceletView size={130} />
      </Card>
      {void p}
    </Screen>
  );
}

export const DEVICE_META: Record<string, { name: string; icon: string; role: string }> = {
  glasses: { name: 'Smart glasses', icon: 'glasses', role: 'The eyes — camera for recognition and visual cues' },
  earpiece: { name: 'Smart earpiece', icon: 'ear', role: 'The ears — spoken guidance and reassurance' },
  bracelet: { name: 'Smart bracelet', icon: 'watch', role: 'Health & safety — GPS, heart rate, BP, SOS' },
};

export function DeviceCard({ d, controls }: { d: Device; controls?: boolean }) {
  const p = usePalette();
  const now = useNow(5000);
  const setConnected = useStore((s) => s.setConnected);
  const setDevice = useStore((s) => s.setDevice);
  const meta = DEVICE_META[d.id];
  const caps: [string, boolean | undefined, string][] =
    d.id === 'glasses'
      ? [['Camera / recognition', d.camera, 'camera']]
      : d.id === 'earpiece'
        ? [['Audio output', true, 'volume']]
        : [
            ['GPS', d.gps, 'satellite'],
            ['Heart-rate sensor', d.hrSensor, 'heartPulse'],
            ['BP sensor (proposed)', d.bpSensor, 'gauge'],
          ];
  return (
    <Card style={{ gap: 10 }}>
      <Row gap={12}>
        <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: d.connected ? p.accentSoft : p.dangerSoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={meta.icon} size={24} color={d.connected ? p.accent : p.danger} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt size={16} weight="bold">
            {meta.name}
          </Txt>
          <Txt size={12} muted>
            {meta.role}
          </Txt>
        </View>
        <Badge label={d.connected ? 'Connected' : 'Disconnected'} fg={d.connected ? p.success : p.danger} bg={d.connected ? p.successSoft : p.dangerSoft} />
      </Row>
      <Row gap={10}>
        <Icon name={d.battery <= 20 ? 'batteryLow' : 'battery'} size={18} color={d.battery <= 20 ? p.danger : p.textMuted} />
        <View style={{ flex: 1 }}>
          <Progress value={d.battery / 100} color={d.battery <= 20 ? p.danger : p.success} />
        </View>
        <Txt size={13} weight="bold">
          {d.battery}%
        </Txt>
      </Row>
      <Row wrap gap={6}>
        {caps.map(([label, on, icon]) => (
          <Badge key={label} label={`${label}: ${d.connected && on ? 'OK' : 'unavailable'}`} icon={icon} fg={d.connected && on ? p.textMuted : p.warning} bg={d.connected && on ? p.surface2 : p.warningSoft} />
        ))}
        {d.id === 'earpiece' && <Badge label={`Volume ${d.volume}%`} icon="volume" fg={p.textMuted} bg={p.surface2} />}
      </Row>
      <Row between>
        <Txt size={12} muted>
          Last sync {d.connected ? 'just now' : ago(d.lastSync, now)}
        </Txt>
        <SimBadge label="Simulated device" />
      </Row>
      {controls && (
        <Row gap={8} wrap>
          <Button size="sm" kind={d.connected ? 'secondary' : 'primary'} label={d.connected ? 'Disconnect' : 'Reconnect'} onPress={() => setConnected(d.id, !d.connected)} />
          {d.id === 'earpiece' && (
            <>
              <Button size="sm" kind="secondary" label="Vol −" onPress={() => setDevice('earpiece', { volume: Math.max(0, (d.volume ?? 70) - 10) })} />
              <Button size="sm" kind="secondary" label="Vol +" onPress={() => setDevice('earpiece', { volume: Math.min(100, (d.volume ?? 70) + 10) })} />
            </>
          )}
        </Row>
      )}
      {!d.connected && d.id === 'bracelet' && <Banner tone="warning" icon="wifiOff" title="Showing last known data" body="Location, heart rate and blood pressure are not updating." />}
    </Card>
  );
}
