import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Sparkline } from '@/components/Charts';
import { Icon, iconForReminder } from '@/components/Icon';
import { MapView } from '@/components/MapView';
import { Badge, Banner, Button, Card, Chip, Divider, ListRow, Row, SectionTitle, SimBadge, Txt } from '@/components/ui';
import { patient } from '@/data/seed';
import { Screen, useNav, useOverlay, type ScreenProps } from '@/nav/Phone';
import { useMode } from '@/nav/mode';
import { dist, fmtLatLng } from '@/sim/geo';
import { isToday, useStore } from '@/store/useStore';
import type { Alert } from '@/store/types';
import { radius, severityColor, usePalette, useNow } from '@/theme';
import { ago, fmtHHMM, fmtTime } from '@/utils/time';
import { statusStyle } from '../patient/Daily';
import { DEVICE_META } from '../patient/Settings';
import { Gate, useCan, useSupervisor } from './common';

export function usePatientStatus() {
  const p = usePalette();
  const e = useStore((s) => s.emergency);
  const nav = useStore((s) => s.nav);
  const outside = useStore((s) => s.outsideZone);
  const pos = useStore((s) => s.sharedPos);
  const places = useStore((s) => s.places);
  const sharing = useStore((s) => s.locationSharing);
  if (e.active) return { label: 'EMERGENCY — SOS active', fg: '#fff', bg: p.danger, icon: 'sos' };
  if (nav.active && nav.mode === 'guided') return { label: `Walking to ${places.find((x) => x.id === nav.destId)?.name} (guided)`, fg: p.info, bg: p.infoSoft, icon: 'navigation' };
  if (outside) return { label: 'Outside safe zone', fg: p.danger, bg: p.dangerSoft, icon: 'alert' };
  if (!sharing) return { label: 'Location sharing paused', fg: p.textMuted, bg: p.surface2, icon: 'lock' };
  const at = places.find((x) => dist(x, pos) < 35);
  return { label: at ? `At ${at.name} · in safe zone` : 'In safe zone', fg: p.success, bg: p.successSoft, icon: 'shieldCheck' };
}

export function CgDashboard() {
  const p = usePalette();
  const nav = useNav();
  const now = useNow(1000);
  const sv = useSupervisor();
  const status = usePatientStatus();
  const e = useStore((s) => s.emergency);
  const sharedT = useStore((s) => s.sharedT);
  const sharedPos = useStore((s) => s.sharedPos);
  const hr = useStore((s) => s.hr);
  const bp = useStore((s) => s.bp);
  const devices = useStore((s) => s.devices);
  const reminders = useStore((s) => s.reminders);
  const statusOf = useStore((s) => s.reminderStatus);
  const logs = useStore((s) => s.reminderLog);
  const alerts = useStore((s) => s.alerts);
  const timeline = useStore((s) => s.timeline);
  const respond = useStore((s) => s.respondSOS);
  const startCall = useStore((s) => s.startCall);
  const canLoc = useCan('location');
  const canHealth = useCan('health');
  useStore((s) => s.dueReminder);
  const bracelet = devices.find((d) => d.id === 'bracelet')!;
  const lastHr = hr[hr.length - 1];
  const lastBp = bp[bp.length - 1];
  const meds = reminders.filter((r) => r.type === 'medication' && isToday(r, now)).sort((a, b) => a.time.localeCompare(b.time));
  const open = alerts.filter((a) => a.status !== 'resolved').sort((a, b) => b.t - a.t);
  const stale = (t: number) => now - t > 60 * 60_000;

  return (
    <Screen>
      <Row between>
        <View>
          <Txt size={13} muted>
            Signed in as {sv?.name} · {sv?.role}
          </Txt>
          <Txt size={22} weight="extrabold">
            Caring for Ahmed
          </Txt>
        </View>
        <Badge label={`${fmtTime(now)}`} fg={p.textMuted} bg={p.surface2} icon="clock" />
      </Row>

      {e.active && (
        <Card style={{ backgroundColor: p.danger, borderColor: p.danger, gap: 10 }}>
          <Row gap={10}>
            <Icon name="sos" size={26} color="#fff" />
            <View style={{ flex: 1 }}>
              <Txt size={18} weight="extrabold" color="#fff">
                SOS from Ahmed
              </Txt>
              <Txt size={13} color="#FFE3E0">
                {fmtTime(e.t ?? now)} · {ago(e.t ?? now, now)} · via {e.source}
              </Txt>
            </View>
          </Row>
          <Txt size={13} color="#FFE3E0">
            Last location {e.pos ? fmtLatLng(e.pos) : ''}
          </Txt>
          <Row gap={8}>
            {!e.responder ? <Button label="I'm responding" kind="secondary" size="sm" onPress={() => respond(sv?.name ?? 'Caregiver')} style={{ flex: 1 }} /> : <Badge label={`${e.responder} responding`} fg={p.danger} bg="#fff" />}
            <Button label="Call Ahmed" icon="call" kind="secondary" size="sm" onPress={() => startCall(sv?.personId ?? 'amina', false, 'in')} style={{ flex: 1 }} />
          </Row>
          <Button label="Open emergency" kind="ghost" size="sm" onPress={() => nav.push('cg_alert', { id: e.id })} style={{ backgroundColor: 'rgba(255,255,255,0.15)' }} />
        </Card>
      )}

      <Card style={{ gap: 12 }}>
        <Row gap={12}>
          <Avatar spec={patient.avatar} size={58} />
          <View style={{ flex: 1, gap: 4 }}>
            <Txt size={18} weight="extrabold">
              {patient.name}, {patient.age}
            </Txt>
            <Badge label={status.label} fg={status.fg} bg={status.bg} icon={status.icon} />
          </View>
        </Row>
        <Row gap={8}>
          {devices.map((d) => (
            <View key={d.id} style={{ flex: 1, backgroundColor: d.connected ? p.surface2 : p.dangerSoft, borderRadius: radius.md, padding: 8, gap: 3 }}>
              <Row gap={5}>
                <Icon name={DEVICE_META[d.id].icon} size={15} color={d.connected ? p.textMuted : p.danger} />
                <Txt size={11.5} weight="bold" color={d.connected ? p.text : p.danger} scale={false}>
                  {d.connected ? `${d.battery}%` : 'Offline'}
                </Txt>
              </Row>
              <Txt size={10.5} muted scale={false}>
                {d.id === 'glasses' ? 'Glasses' : d.id === 'earpiece' ? 'Earpiece' : 'Bracelet'}
              </Txt>
            </View>
          ))}
        </Row>
      </Card>

      <SectionTitle title="Location" action="Open map" onAction={() => nav.reset('cg_map')} />
      <Gate perm="location">
        <Card padded={false} style={{ overflow: 'hidden' }} onPress={() => nav.reset('cg_map')}>
          <MapView mode="caregiver" showLabels={false} showTrail />
          <Row between style={{ padding: 12 }}>
            <Txt size={12.5} muted>
              {bracelet.connected && bracelet.gps ? `Updated ${ago(sharedT, now)}` : `Last known · ${ago(sharedT, now)}`}
            </Txt>
            <Txt size={11.5} faint>
              {fmtLatLng(sharedPos)}
            </Txt>
          </Row>
        </Card>
      </Gate>

      <SectionTitle title="Health (simulated bracelet)" action="Details" onAction={() => nav.reset('cg_health')} />
      <Gate perm="health">
        <Row gap={10}>
          <Card style={{ flex: 1, gap: 4 }} onPress={() => nav.reset('cg_health')}>
            <Row gap={6}>
              <Icon name="heartPulse" size={16} color={p.danger} />
              <Txt size={12} weight="bold" muted>
                Heart rate
              </Txt>
            </Row>
            <Txt size={26} weight="extrabold">
              {bracelet.connected && lastHr ? lastHr.v : '--'}
              <Txt size={12} muted>
                {' '}
                BPM
              </Txt>
            </Txt>
            <Sparkline points={hr.slice(-16).map((x) => x.v)} width={120} />
            <Txt size={11} faint>
              {!bracelet.connected ? 'Unavailable' : lastHr ? `${stale(lastHr.t) ? 'Outdated · ' : ''}${ago(lastHr.t, now)}` : ''}
            </Txt>
          </Card>
          <Card style={{ flex: 1, gap: 4 }} onPress={() => nav.reset('cg_health')}>
            <Row gap={6}>
              <Icon name="gauge" size={16} color={p.info} />
              <Txt size={12} weight="bold" muted>
                Blood pressure
              </Txt>
            </Row>
            <Txt size={26} weight="extrabold">
              {bracelet.connected && lastBp ? `${lastBp.sys}/${lastBp.dia}` : '--'}
            </Txt>
            <Txt size={12} muted>
              mmHg
            </Txt>
            <Txt size={11} faint>
              {!bracelet.connected ? 'Unavailable' : lastBp ? `${stale(lastBp.t) ? 'Outdated · ' : ''}${ago(lastBp.t, now)}` : ''}
            </Txt>
          </Card>
        </Row>
      </Gate>

      <SectionTitle title="Medication today" action="Manage" onAction={() => nav.push('cg_meds')} />
      <Gate perm="reminders">
        <Card style={{ gap: 2 }}>
          {meds.map((r, i) => {
            const st = statusOf(r);
            const ss = statusStyle(p, st);
            const conf = logs.filter((l) => l.reminderId === r.id && l.action === 'confirmed').pop();
            return (
              <View key={r.id}>
                {i > 0 && <Divider />}
                <ListRow
                  icon="pill"
                  iconColor={ss.fg}
                  iconBg={ss.bg}
                  title={`${fmtHHMM(r.time)} · ${r.title}`}
                  subtitle={st === 'confirmed' && conf ? `Confirmed by Ahmed at ${fmtTime(conf.t)} (self-reported)` : st === 'due' ? 'Reminder showing now — awaiting confirmation' : st === 'missed' ? 'Not confirmed' : st === 'snoozed' ? 'Snoozed by Ahmed' : st === 'help' ? 'Ahmed asked for help' : 'Upcoming'}
                  right={<Badge label={ss.label} fg={ss.fg} bg={ss.bg} />}
                />
              </View>
            );
          })}
        </Card>
      </Gate>

      <SectionTitle title="Open alerts" action="All alerts" onAction={() => nav.reset('cg_alerts')} />
      {open.length === 0 ? (
        <Card>
          <Row gap={10}>
            <Icon name="checkCircle" size={20} color={p.success} />
            <Txt size={14} weight="semibold">
              All clear — no open alerts
            </Txt>
          </Row>
        </Card>
      ) : (
        open.slice(0, 3).map((a) => <AlertRow key={a.id} a={a} />)
      )}

      <SectionTitle title="Recent activity" action="Timeline" onAction={() => nav.push('cg_timeline')} />
      <Card style={{ gap: 0 }}>
        {[...timeline]
          .sort((a, b) => b.t - a.t)
          .slice(0, 4)
          .map((ev, i) => (
            <View key={ev.id}>
              {i > 0 && <Divider />}
              <ListRow icon={ev.icon} title={ev.title} subtitle={`${fmtTime(ev.t)}${ev.detail ? ` · ${ev.detail}` : ''}`} />
            </View>
          ))}
      </Card>
      {void canLoc}
      {void canHealth}
    </Screen>
  );
}

export function AlertRow({ a }: { a: Alert }) {
  const p = usePalette();
  const nav = useNav();
  const now = useNow(10000);
  const c = severityColor(p, a.severity);
  return (
    <Card onPress={() => nav.push('cg_alert', { id: a.id })} style={{ gap: 6, borderLeftWidth: 5, borderLeftColor: a.status === 'resolved' ? p.border : c.fg, opacity: a.status === 'resolved' ? 0.7 : 1 }}>
      <Row between align="flex-start">
        <Txt size={15} weight="bold" style={{ flex: 1, paddingRight: 8 }}>
          {a.title}
        </Txt>
        <Badge label={a.status === 'open' ? a.severity : a.status} fg={a.status === 'open' ? c.fg : p.textMuted} bg={a.status === 'open' ? c.bg : p.surface2} size="xs" />
      </Row>
      <Txt size={12.5} muted lines={2}>
        {a.description}
      </Txt>
      <Txt size={11.5} faint>
        {fmtTime(a.t)} · {ago(a.t, now)}
      </Txt>
    </Card>
  );
}

export function CgAlerts() {
  const alerts = useStore((s) => s.alerts);
  const markSeen = useStore((s) => s.markAlertsSeen);
  const [f, setF] = useState<'open' | 'all' | 'resolved'>('open');
  useEffect(() => {
    markSeen();
  }, [markSeen, alerts.length]);
  const list = [...alerts].sort((a, b) => b.t - a.t).filter((a) => (f === 'all' ? true : f === 'open' ? a.status !== 'resolved' : a.status === 'resolved'));
  return (
    <Screen title="Notifications" subtitle="Every alert is timestamped and kept on this device">
      <Row gap={8}>
        <Chip label="Open" active={f === 'open'} onPress={() => setF('open')} />
        <Chip label="Resolved" active={f === 'resolved'} onPress={() => setF('resolved')} />
        <Chip label="All" active={f === 'all'} onPress={() => setF('all')} />
      </Row>
      {list.length === 0 ? <Banner tone="success" icon="checkCircle" title="Nothing here" body="No alerts in this view." /> : list.map((a) => <AlertRow key={a.id} a={a} />)}
    </Screen>
  );
}

export function CgAlertDetail({ params }: ScreenProps) {
  const p = usePalette();
  const nav = useNav();
  const overlay = useOverlay();
  const now = useNow(5000);
  const a = useStore((s) => s.alerts.find((x) => x.id === params.id));
  const ack = useStore((s) => s.ackAlert);
  const resolve = useStore((s) => s.resolveAlert);
  const respond = useStore((s) => s.respondSOS);
  const startCall = useStore((s) => s.startCall);
  const emergency = useStore((s) => s.emergency);
  const supervisors = useStore((s) => s.supervisors);
  const sv = useSupervisor();
  if (!a) return <Screen title="Alert">{null}</Screen>;
  const c = severityColor(p, a.severity);
  return (
    <Screen title="Alert" subtitle={a.type.replace('_', ' ')}>
      <Card style={{ gap: 8, borderLeftWidth: 5, borderLeftColor: c.fg }}>
        <Row gap={8}>
          <Badge label={a.severity.toUpperCase()} fg={c.fg} bg={c.bg} />
          <Badge label={a.status} fg={p.textMuted} bg={p.surface2} />
        </Row>
        <Txt size={19} weight="extrabold">
          {a.title}
        </Txt>
        <Txt size={14}>{a.description}</Txt>
        <Txt size={12.5} muted>
          {fmtTime(a.t)} · {ago(a.t, now)}
        </Txt>
        {a.ackBy ? (
          <Txt size={12.5} muted>
            {a.status === 'resolved' ? 'Resolved' : 'Acknowledged'} by {a.ackBy}
            {a.ackAt ? ` at ${fmtTime(a.ackAt)}` : ''}
          </Txt>
        ) : null}
        <Txt size={12.5} muted>
          Notified: {a.notified.map((id) => supervisors.find((x) => x.id === id)?.name.split(' ')[0]).filter(Boolean).join(', ') || '—'}
        </Txt>
      </Card>
      {a.pos ? (
        <Gate perm="location">
          <MapView mode="caregiver" zoom={{ cx: a.pos.x, cy: a.pos.y, w: 600 }} showLabels={false} />
          <Txt size={12} muted center>
            Position at alert time: {fmtLatLng(a.pos)} (simulated)
          </Txt>
        </Gate>
      ) : null}
      {a.type === 'sos' && emergency.active && emergency.id === a.id && !emergency.responder && <Button label="I'm responding — tell Ahmed" icon="send" kind="danger" size="lg" onPress={() => respond(sv?.name ?? 'Caregiver')} />}
      <Row gap={8}>
        <Button label="Call Ahmed" icon="call" kind="secondary" onPress={() => { startCall(sv?.personId ?? 'amina', false, 'in'); overlay.toast('Calling Ahmed (simulated)…', 'info'); }} style={{ flex: 1 }} />
        {a.pos ? <Button label="View on map" icon="map" kind="secondary" onPress={() => nav.reset('cg_map')} style={{ flex: 1 }} /> : null}
      </Row>
      {a.status === 'open' && <Button label="Acknowledge" kind="soft" onPress={() => ack(a.id)} />}
      {a.status !== 'resolved' && (
        <Button
          label="Mark resolved"
          icon="check"
          kind="success"
          onPress={() => {
            resolve(a.id);
            overlay.toast('Alert resolved');
          }}
        />
      )}
    </Screen>
  );
}

export function CgMore() {
  const p = usePalette();
  const nav = useNav();
  const { stage, setMode } = useMode();
  const supervisors = useStore((s) => s.supervisors);
  const active = useStore((s) => s.activeSupervisorId);
  const setActive = useStore((s) => s.setActiveSupervisor);
  const settings = useStore((s) => s.settings);
  const set = useStore((s) => s.setSettings);
  const items: [string, string, string, string][] = [
    ['cg_meds', 'pill', 'Medication', 'Doses, times, confirmations'],
    ['cg_reminders', 'calendarClock', 'Reminders & routines', 'Schedule, repeat, history'],
    ['cg_timeline', 'activity', 'Activity timeline', 'Everything that happened today'],
    ['cg_analytics', 'chartBar', 'Weekly analytics', 'Trends over 7 days'],
    ['cg_people', 'users', 'Familiar people', 'Faces, relationships, voice messages'],
    ['cg_memories', 'book', 'Memory Book', 'Photos, stories, life events'],
    ['cg_objects', 'key', 'Important objects', 'Usual and last-seen locations'],
    ['cg_places', 'pin', 'Places & safe zones', 'Destinations and geofences'],
    ['cg_devices', 'watch', 'Devices', 'Glasses, earpiece, bracelet'],
    ['cg_supervisors', 'shield', 'Supervisors & permissions', 'Who can see what'],
    ['cg_emergencyProfile', 'qr', 'Emergency QR / NFC profile', 'What responders can see'],
    ['privacy', 'lock', 'Privacy Center', 'Local-first data controls'],
    ['demo', 'flask', 'Demo control center', 'Trigger simulated scenarios'],
  ];
  return (
    <Screen title="More">
      <Card style={{ gap: 8 }}>
        <Txt size={13} weight="bold" muted>
          Viewing as (simulated paired caregivers on one device)
        </Txt>
        <Row wrap gap={8}>
          {supervisors.map((s) => (
            <Chip key={s.id} label={s.name.split(' ')[0]} active={s.id === active} onPress={() => setActive(s.id)} />
          ))}
        </Row>
      </Card>
      <Card style={{ gap: 0 }}>
        {items.map(([to, icon, title, sub], i) => (
          <View key={to}>
            {i > 0 && <Divider />}
            <ListRow icon={icon} iconColor={to === 'demo' ? p.sim : undefined} iconBg={to === 'demo' ? p.simSoft : undefined} title={title} subtitle={sub} onPress={() => nav.push(to)} />
          </View>
        ))}
      </Card>
      <Card style={{ gap: 10 }}>
        <Row between>
          <Txt size={14} weight="semibold">
            Dark theme
          </Txt>
          <Chip label={settings.theme === 'dark' ? 'On' : 'Off'} active={settings.theme === 'dark'} onPress={() => set({ theme: settings.theme === 'dark' ? 'light' : 'dark' })} />
        </Row>
        <Row between>
          <Txt size={14} weight="semibold">
            Language
          </Txt>
          <Row gap={6}>
            {(['en', 'fr', 'ar'] as const).map((l) => (
              <Chip key={l} label={l.toUpperCase()} active={settings.lang === l} onPress={() => set({ lang: l })} />
            ))}
          </Row>
        </Row>
      </Card>
      {!stage && <Button label="Switch to Patient mode" icon="user" kind="secondary" onPress={() => setMode('patient')} />}
      <Row style={{ justifyContent: 'center' }}>
        <SimBadge label="DHIKRA POC · simulated AI & hardware" />
      </Row>
    </Screen>
  );
}

/** Slide-in banner when a new alert arrives on the caregiver phone. */
export function CaregiverOverlays() {
  const p = usePalette();
  const nav = useNav();
  const alerts = useStore((s) => s.alerts);
  const [shown, setShown] = useState<Alert | null>(null);
  const seen = useRef(alerts.length);
  const y = useRef(new Animated.Value(-140)).current;
  useEffect(() => {
    if (alerts.length > seen.current) {
      const a = alerts[alerts.length - 1];
      seen.current = alerts.length;
      setShown(a);
      y.setValue(-140);
      Animated.spring(y, { toValue: 0, useNativeDriver: Platform.OS !== 'web', friction: 8 }).start();
      const id = setTimeout(() => Animated.timing(y, { toValue: -160, duration: 300, useNativeDriver: Platform.OS !== 'web' }).start(() => setShown(null)), a.severity === 'critical' ? 9000 : 5500);
      return () => clearTimeout(id);
    }
    seen.current = alerts.length;
  }, [alerts, y]);
  if (!shown) return null;
  const c = severityColor(p, shown.severity);
  return (
    <Animated.View style={{ position: 'absolute', top: 8, left: 10, right: 10, transform: [{ translateY: y }] }}>
      <Pressable accessibilityRole="button" onPress={() => { nav.push('cg_alert', { id: shown.id }); setShown(null); }} style={{ backgroundColor: shown.severity === 'critical' ? p.danger : p.surface, borderRadius: radius.lg, padding: 12, borderWidth: 1, borderColor: shown.severity === 'critical' ? p.danger : p.border, flexDirection: 'row', gap: 10, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.18, shadowRadius: 14, shadowOffset: { width: 0, height: 6 }, elevation: 8 }}>
        <View style={{ width: 38, height: 38, borderRadius: 19, backgroundColor: shown.severity === 'critical' ? 'rgba(255,255,255,0.2)' : c.bg, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={shown.type === 'sos' ? 'sos' : 'bellRing'} size={20} color={shown.severity === 'critical' ? '#fff' : c.fg} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt size={11} weight="bold" color={shown.severity === 'critical' ? '#FFE3E0' : p.textMuted} scale={false}>
            DHIKRA · {fmtTime(shown.t)}
          </Txt>
          <Txt size={14.5} weight="bold" color={shown.severity === 'critical' ? '#fff' : p.text} lines={2}>
            {shown.title}
          </Txt>
        </View>
      </Pressable>
    </Animated.View>
  );
}

export { iconForReminder };
