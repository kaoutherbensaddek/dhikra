import { useState } from 'react';
import { View } from 'react-native';
import { BarChart, LineChart } from '@/components/Charts';
import { Icon, iconForReminder } from '@/components/Icon';
import { Badge, Banner, Button, Card, Chip, Divider, Field, ListRow, Row, SectionTitle, Segmented, SimBadge, Stat, Stepper, TimeInput, Toggle, Txt } from '@/components/ui';
import { DAY, MIN } from '@/data/seed';
import { Screen, useNav, useOverlay, type ScreenProps } from '@/nav/Phone';
import { isToday, uid, useStore } from '@/store/useStore';
import type { Medication, Reminder, ReminderType } from '@/store/types';
import { usePalette, useNow } from '@/theme';
import { ago, fmtHHMM, fmtShortDate, fmtTime, SHORT_DAYS, sameDay } from '@/utils/time';
import { statusStyle } from '../patient/Daily';
import { Gate } from './common';

export function CgHealth() {
  const p = usePalette();
  const now = useNow(2000);
  const hr = useStore((s) => s.hr);
  const bp = useStore((s) => s.bp);
  const th = useStore((s) => s.thresholds);
  const setTh = useStore((s) => s.setThresholds);
  const bracelet = useStore((s) => s.devices.find((d) => d.id === 'bracelet')!);
  const alertsAll = useStore((s) => s.alerts);
  const alerts = alertsAll.filter((a) => ['hr_high', 'hr_low', 'bp_high', 'bp_low', 'reading_outdated'].includes(a.type));
  const [range, setRange] = useState<'day' | 'week'>('day');
  const from = range === 'day' ? now - 14 * 60 * MIN : now - 7 * DAY;
  const hrPts = hr.filter((x) => x.t >= from).map((x) => ({ t: x.t, v: x.v }));
  const hrSeries = range === 'week' ? dailyAvg(hrPts) : hrPts;
  const bpPts = bp.filter((x) => x.t >= (range === 'day' ? now - 3 * DAY : now - 7 * DAY));
  const lastHr = hr[hr.length - 1];
  const lastBp = bp[bp.length - 1];
  const fresh = (t?: number) => (!bracelet.connected ? 'Unavailable — bracelet disconnected' : !bracelet.hrSensor ? 'Sensor not reporting' : t && now - t > 60 * MIN ? `Outdated · ${ago(t, now)}` : t ? `Current · ${ago(t, now)}` : 'No reading');
  return (
    <Screen title="Health" subtitle="Simulated bracelet readings — trends only, never a diagnosis">
      <Gate perm="health">
        <Banner tone="sim" icon="flask" title="Simulated sensor data" body="Real blood-pressure monitoring would need a validated sensor; ordinary optical wrist sensors are not clinically accurate for BP. DHIKRA shows trends and caregiver-set limits only." />
        <Row gap={10}>
          <Card style={{ flex: 1 }}>
            <Stat label="Heart rate" value={bracelet.connected && lastHr ? String(lastHr.v) : '--'} unit="BPM" sub={fresh(lastHr?.t)} />
          </Card>
          <Card style={{ flex: 1 }}>
            <Stat label="Blood pressure" value={bracelet.connected && lastBp ? `${lastBp.sys}/${lastBp.dia}` : '--'} unit="mmHg" sub={fresh(lastBp?.t)} />
          </Card>
        </Row>
        <Segmented value={range} onChange={setRange} options={[{ value: 'day', label: 'Today' }, { value: 'week', label: '7 days' }]} />
        <Card style={{ gap: 6 }}>
          <Txt size={15} weight="bold">
            Heart rate {range === 'week' ? '(daily average)' : ''}
          </Txt>
          <LineChart series={[{ name: 'Heart rate', points: hrSeries }]} unit="BPM" limits={[{ v: th.hrHigh, label: `Upper limit ${th.hrHigh}` }, { v: th.hrLow, label: `Lower limit ${th.hrLow}` }]} fmtX={(t) => (range === 'day' ? fmtTime(t) : fmtShortDate(t))} />
        </Card>
        <Card style={{ gap: 6 }}>
          <Txt size={15} weight="bold">
            Blood pressure (spot readings)
          </Txt>
          <LineChart
            series={[
              { name: 'Systolic', points: bpPts.map((x) => ({ t: x.t, v: x.sys })) },
              { name: 'Diastolic', points: bpPts.map((x) => ({ t: x.t, v: x.dia })) },
            ]}
            unit="mmHg"
            limits={[{ v: th.sysHigh, label: `Systolic limit ${th.sysHigh}` }]}
            fmtX={(t) => fmtShortDate(t)}
            yMin={50}
            yMax={170}
          />
        </Card>
        <SectionTitle title="Alert limits (set with clinician)" />
        <Card style={{ gap: 8 }}>
          <Row between>
            <Txt size={14}>HR upper</Txt>
            <Stepper value={th.hrHigh} min={80} max={160} step={5} onChange={(v) => setTh({ hrHigh: v })} />
          </Row>
          <Row between>
            <Txt size={14}>HR lower</Txt>
            <Stepper value={th.hrLow} min={35} max={70} step={5} onChange={(v) => setTh({ hrLow: v })} />
          </Row>
          <Row between>
            <Txt size={14}>Systolic upper</Txt>
            <Stepper value={th.sysHigh} min={110} max={190} step={5} onChange={(v) => setTh({ sysHigh: v })} />
          </Row>
          <Row between>
            <Txt size={14}>Diastolic upper</Txt>
            <Stepper value={th.diaHigh} min={70} max={120} step={5} onChange={(v) => setTh({ diaHigh: v })} />
          </Row>
        </Card>
        <SectionTitle title="Sensor availability" />
        <Row wrap gap={6}>
          <Badge label={`HR sensor: ${bracelet.connected && bracelet.hrSensor ? 'available' : 'unavailable'}`} fg={p.textMuted} bg={p.surface2} icon="heartPulse" />
          <Badge label={`BP sensor: ${bracelet.connected && bracelet.bpSensor ? 'available (proposed)' : 'unavailable'}`} fg={p.textMuted} bg={p.surface2} icon="gauge" />
        </Row>
        <SectionTitle title="Health alert history" />
        {alerts.length === 0 ? (
          <Txt size={13} muted>
            No health alerts yet.
          </Txt>
        ) : (
          [...alerts].reverse().map((a) => (
            <Card key={a.id}>
              <ListRow icon="heartPulse" iconColor={p.danger} iconBg={p.dangerSoft} title={a.title} subtitle={`${fmtTime(a.t)} · ${a.status}`} />
            </Card>
          ))
        )}
      </Gate>
    </Screen>
  );
}

function dailyAvg(pts: { t: number; v: number }[]) {
  const m = new Map<number, number[]>();
  for (const q of pts) {
    const d = Math.floor(q.t / DAY) * DAY + DAY / 2;
    m.set(d, [...(m.get(d) ?? []), q.v]);
  }
  return [...m.entries()].sort((a, b) => a[0] - b[0]).map(([t, vs]) => ({ t, v: Math.round(vs.reduce((a, b) => a + b, 0) / vs.length) }));
}

export function CgMeds() {
  const p = usePalette();
  const nav = useNav();
  const now = useNow(2000);
  const meds = useStore((s) => s.meds);
  const reminders = useStore((s) => s.reminders);
  const status = useStore((s) => s.reminderStatus);
  const logs = useStore((s) => s.reminderLog);
  useStore((s) => s.dueReminder);
  const medLogs = logs.filter((l) => l.type === 'medication' && l.action !== 'due').sort((a, b) => b.t - a.t);
  return (
    <Screen title="Medication" right={<Button label="Add" icon="plus" size="sm" onPress={() => nav.push('cg_medEdit', {})} />}>
      <Gate perm="reminders">
        <Banner tone="info" icon="info" title="Confirmations are self-reported" body="“I have done it” means Ahmed pressed the button. It is never treated as proof that medication was taken." />
        {meds.map((m) => (
          <Card key={m.id} onPress={() => nav.push('cg_medEdit', { id: m.id })} style={{ gap: 8 }}>
            <Row gap={12}>
              <View style={{ width: 42, height: 42, borderRadius: 12, backgroundColor: p.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name="pill" size={22} color={p.primary} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={16} weight="bold">
                  {m.name} · {m.dose}
                </Txt>
                <Txt size={12.5} muted>
                  {m.purpose} · {m.notes}
                </Txt>
              </View>
              {!m.active && <Badge label="Paused" fg={p.textMuted} bg={p.surface2} />}
            </Row>
            <Row wrap gap={6}>
              {reminders
                .filter((r) => r.medicationId === m.id && isToday(r, now))
                .map((r) => {
                  const ss = statusStyle(p, status(r));
                  return <Badge key={r.id} label={`${fmtHHMM(r.time)} · ${ss.label}`} fg={ss.fg} bg={ss.bg} icon={ss.icon} />;
                })}
            </Row>
          </Card>
        ))}
        <SectionTitle title="Confirmation history" />
        <Card style={{ gap: 0 }}>
          {medLogs.length === 0 ? (
            <Txt size={13} muted>
              No history yet.
            </Txt>
          ) : (
            medLogs.slice(0, 12).map((l, i) => (
              <View key={l.id}>
                {i > 0 && <Divider />}
                <ListRow
                  icon={l.action === 'confirmed' ? 'checkCircle' : l.action === 'snoozed' ? 'timer' : 'alert'}
                  iconColor={l.action === 'confirmed' ? p.success : l.action === 'snoozed' ? p.info : p.danger}
                  iconBg={l.action === 'confirmed' ? p.successSoft : l.action === 'snoozed' ? p.infoSoft : p.dangerSoft}
                  title={`${l.title} — ${l.action === 'confirmed' ? 'confirmed (self-reported)' : l.action === 'missed' ? 'not confirmed' : l.action}`}
                  subtitle={`${sameDay(l.t, now) ? 'Today' : fmtShortDate(l.t)} · ${fmtTime(l.t)} · by ${l.by}`}
                />
              </View>
            ))
          )}
        </Card>
      </Gate>
    </Screen>
  );
}

export function CgMedEdit({ params }: ScreenProps) {
  const nav = useNav();
  const overlay = useOverlay();
  const existing = useStore((s) => s.meds.find((m) => m.id === params.id));
  const upsert = useStore((s) => s.upsertMed);
  const del = useStore((s) => s.deleteMed);
  const [m, setM] = useState<Medication>(existing ?? { id: uid('med'), name: '', dose: '', purpose: '', times: ['09:00'], notes: '', active: true });
  const [err, setErr] = useState<string | undefined>();
  return (
    <Screen title={existing ? 'Edit medication' : 'Add medication'}>
      <Field label="Medication name" value={m.name} onChange={(v) => { setM({ ...m, name: v }); setErr(undefined); }} error={err} placeholder="e.g. Vitamin B12" />
      <Field label="Dose" value={m.dose} onChange={(v) => setM({ ...m, dose: v })} placeholder="e.g. 1 tablet, 10 mg" />
      <Field label="Purpose (as prescribed)" value={m.purpose} onChange={(v) => setM({ ...m, purpose: v })} />
      <Field label="Notes" value={m.notes} onChange={(v) => setM({ ...m, notes: v })} placeholder="With food…" />
      <Txt size={13} weight="bold" muted>
        Reminder times ({m.times.length} per day)
      </Txt>
      {m.times.map((t, i) => (
        <Row key={i} between>
          <TimeInput value={t} onChange={(v) => setM({ ...m, times: m.times.map((x, j) => (j === i ? v : x)) })} />
          {m.times.length > 1 && <Button label="Remove" kind="ghost" size="sm" onPress={() => setM({ ...m, times: m.times.filter((_, j) => j !== i) })} />}
        </Row>
      ))}
      <Button label="Add a time" icon="plus" kind="secondary" size="sm" onPress={() => setM({ ...m, times: [...m.times, '12:00'] })} />
      <Toggle label="Active" value={m.active} onChange={(v) => setM({ ...m, active: v })} />
      <Button
        label="Save medication"
        icon="check"
        onPress={() => {
          if (!m.name.trim()) return setErr('Name is required');
          upsert({ ...m, name: m.name.trim(), dose: m.dose || '1 dose' });
          overlay.toast('Medication saved — reminders updated');
          nav.back();
        }}
      />
      {existing && <Button label="Delete medication" kind="ghost" icon="trash" onPress={() => { del(m.id); nav.back(); }} />}
      <Txt size={11.5} faint>
        DHIKRA does not recommend medication or doses. Enter only what a clinician prescribed.
      </Txt>
    </Screen>
  );
}

const TYPES: ReminderType[] = ['medication', 'meal', 'water', 'hygiene', 'appointment', 'exercise', 'call', 'sleep', 'custom'];

export function CgReminders() {
  const p = usePalette();
  const nav = useNav();
  const now = useNow(2000);
  const reminders = useStore((s) => s.reminders);
  const status = useStore((s) => s.reminderStatus);
  const logs = useStore((s) => s.reminderLog);
  const trigger = useStore((s) => s.triggerReminder);
  const overlay = useOverlay();
  useStore((s) => s.dueReminder);
  const [tab, setTab] = useState<'today' | 'all' | 'history'>('today');
  const list = [...reminders].filter((r) => (tab === 'today' ? isToday(r, now) : true)).sort((a, b) => a.time.localeCompare(b.time));
  return (
    <Screen title="Reminders & routines" right={<Button label="Add" icon="plus" size="sm" onPress={() => nav.push('cg_reminderEdit', {})} />}>
      <Gate perm="reminders">
        <Segmented value={tab} onChange={setTab} options={[{ value: 'today', label: 'Today' }, { value: 'all', label: 'All' }, { value: 'history', label: 'History' }]} />
        {tab !== 'history' &&
          list.map((r) => {
            const ss = statusStyle(p, status(r));
            return (
              <Card key={r.id} onPress={() => nav.push('cg_reminderEdit', { id: r.id })} style={{ gap: 6 }}>
                <Row gap={10}>
                  <Icon name={iconForReminder(r.type)} size={20} color={p.primary} />
                  <Txt size={15} weight="bold" style={{ flex: 1 }}>
                    {fmtHHMM(r.time)} · {r.title}
                  </Txt>
                  {tab === 'today' ? <Badge label={ss.label} fg={ss.fg} bg={ss.bg} /> : <Badge label={r.active ? 'active' : 'paused'} fg={p.textMuted} bg={p.surface2} />}
                </Row>
                <Txt size={12} muted>
                  {r.days.length === 7 ? 'Every day' : r.days.length === 0 ? 'Once' : r.days.map((d) => SHORT_DAYS[d]).join(', ')} · “{r.prompt}”
                </Txt>
                {tab === 'today' && status(r) === 'upcoming' && (
                  <Button
                    size="sm"
                    kind="soft"
                    label="Send now (demo)"
                    onPress={() => {
                      trigger(r.id);
                      overlay.toast('Reminder sent to Ahmed’s phone & earpiece', 'info');
                    }}
                    style={{ alignSelf: 'flex-start' }}
                  />
                )}
              </Card>
            );
          })}
        {tab === 'history' && (
          <Card style={{ gap: 0 }}>
            {[...logs]
              .filter((l) => l.action !== 'due')
              .sort((a, b) => b.t - a.t)
              .slice(0, 25)
              .map((l, i) => (
                <View key={l.id}>
                  {i > 0 && <Divider />}
                  <ListRow icon={iconForReminder(l.type)} title={`${l.title} · ${l.action}`} subtitle={`${fmtShortDate(l.t)} ${fmtTime(l.t)} · scheduled ${fmtTime(l.scheduled)} · by ${l.by}`} />
                </View>
              ))}
          </Card>
        )}
      </Gate>
    </Screen>
  );
}

export function CgReminderEdit({ params }: ScreenProps) {
  const p = usePalette();
  const nav = useNav();
  const overlay = useOverlay();
  const existing = useStore((s) => s.reminders.find((r) => r.id === params.id));
  const upsert = useStore((s) => s.upsertReminder);
  const del = useStore((s) => s.deleteReminder);
  const [r, setR] = useState<Reminder>(existing ?? { id: uid('r'), type: 'custom', title: '', time: '15:00', days: [0, 1, 2, 3, 4, 5, 6], prompt: '', active: true });
  const [err, setErr] = useState<string | undefined>();
  return (
    <Screen title={existing ? 'Edit reminder' : 'New reminder'}>
      <Txt size={13} weight="bold" muted>
        Type
      </Txt>
      <Row wrap gap={6}>
        {TYPES.map((t) => (
          <Chip key={t} label={t} icon={iconForReminder(t)} active={r.type === t} onPress={() => setR({ ...r, type: t })} />
        ))}
      </Row>
      <Field label="Title" value={r.title} onChange={(v) => { setR({ ...r, title: v }); setErr(undefined); }} error={err} placeholder="e.g. Drink tea with Youssef" />
      <Txt size={13} weight="bold" muted>
        Time
      </Txt>
      <TimeInput value={r.time} onChange={(v) => setR({ ...r, time: v })} />
      <Txt size={13} weight="bold" muted>
        Repeat
      </Txt>
      <Row wrap gap={6}>
        {SHORT_DAYS.map((d, i) => (
          <Chip key={d} label={d} active={r.days.includes(i)} onPress={() => setR({ ...r, days: r.days.includes(i) ? r.days.filter((x) => x !== i) : [...r.days, i].sort() })} />
        ))}
      </Row>
      <Txt size={11.5} muted>
        {r.days.length === 0 ? 'No days selected: reminder will occur once, today.' : ''}
      </Txt>
      <Field label="Spoken prompt (earpiece)" value={r.prompt} onChange={(v) => setR({ ...r, prompt: v })} multiline placeholder="Gentle words Ahmed will hear" />
      <Toggle label="Active" value={r.active} onChange={(v) => setR({ ...r, active: v })} />
      <Button
        label="Save reminder"
        icon="check"
        onPress={() => {
          if (!r.title.trim()) return setErr('Title is required');
          upsert({ ...r, title: r.title.trim(), prompt: r.prompt || `It is time: ${r.title}.` });
          overlay.toast('Reminder saved and synced to Ahmed’s phone');
          nav.back();
        }}
      />
      {existing && <Button label="Delete reminder" kind="ghost" icon="trash" onPress={() => { del(r.id); nav.back(); }} />}
      {void p}
    </Screen>
  );
}

export function CgTimeline() {
  const p = usePalette();
  const timeline = useStore((s) => s.timeline);
  const now = useNow(5000);
  const list = [...timeline].sort((a, b) => b.t - a.t);
  return (
    <Screen title="Activity timeline" subtitle="Synthetic events + everything triggered in this demo">
      {list.map((e, i) => (
        <Row key={e.id} gap={12} align="flex-start">
          <View style={{ alignItems: 'center', width: 52 }}>
            <Txt size={12} weight="bold" muted>
              {fmtTime(e.t)}
            </Txt>
            {!sameDay(e.t, now) && (
              <Txt size={10} faint>
                {fmtShortDate(e.t)}
              </Txt>
            )}
          </View>
          <View style={{ alignItems: 'center' }}>
            <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={e.icon} size={15} color={p.primary} />
            </View>
            {i < list.length - 1 && <View style={{ width: 2, flex: 1, minHeight: 18, backgroundColor: p.border }} />}
          </View>
          <View style={{ flex: 1, paddingBottom: 10 }}>
            <Txt size={14.5} weight="semibold">
              {e.title}
            </Txt>
            {e.detail ? (
              <Txt size={12} muted>
                {e.detail}
              </Txt>
            ) : null}
          </View>
        </Row>
      ))}
    </Screen>
  );
}

export function CgAnalytics() {
  const p = usePalette();
  const now = useNow(5000);
  const week = useStore((s) => s.week);
  const reminders = useStore((s) => s.reminders);
  const status = useStore((s) => s.reminderStatus);
  const hr = useStore((s) => s.hr);
  const bp = useStore((s) => s.bp);
  const alerts = useStore((s) => s.alerts);
  const devices = useStore((s) => s.devices);
  useStore((s) => s.reminderLog.length);
  const todays = reminders.filter((r) => isToday(r, now));
  const dueSoFar = todays.filter((r) => status(r) !== 'upcoming');
  const medsToday = todays.filter((r) => r.type === 'medication' && status(r) !== 'upcoming');
  const today = {
    day: now,
    medsConfirmed: medsToday.filter((r) => status(r) === 'confirmed').length,
    medsTotal: medsToday.length || 1,
    tasksDone: dueSoFar.filter((r) => status(r) === 'confirmed').length,
    tasksTotal: dueSoFar.length || 1,
    activeMin: 64,
    outsideMin: 42,
    hrAvg: Math.round(hr.filter((x) => sameDay(x.t, now)).reduce((a, b, _, arr) => a + b.v / arr.length, 0)),
    sysAvg: Math.round(bp.filter((x) => sameDay(x.t, now)).reduce((a, b, _, arr) => a + b.sys / arr.length, 0)) || 118,
    connectivity: Math.round((devices.filter((d) => d.connected).length / 3) * 100),
    emergencies: alerts.filter((a) => a.type === 'sos' && sameDay(a.t, now)).length,
    geofenceExits: alerts.filter((a) => a.type === 'geofence' && sameDay(a.t, now)).length,
  };
  const all = [...week, today];
  const lbl = (t: number) => SHORT_DAYS[new Date(t).getUTCDay()];
  const medPct = Math.round((all.reduce((a, d) => a + d.medsConfirmed, 0) / all.reduce((a, d) => a + d.medsTotal, 0)) * 100);
  const taskPct = Math.round((all.reduce((a, d) => a + d.tasksDone, 0) / all.reduce((a, d) => a + d.tasksTotal, 0)) * 100);
  return (
    <Screen title="Weekly analytics" subtitle="Last 7 days · synthetic history + today’s live data">
      <Row gap={10}>
        <Card style={{ flex: 1 }}>
          <Stat label="Medication confirmed" value={`${medPct}%`} sub="self-reported" />
        </Card>
        <Card style={{ flex: 1 }}>
          <Stat label="Tasks completed" value={`${taskPct}%`} />
        </Card>
      </Row>
      <Row gap={10}>
        <Card style={{ flex: 1 }}>
          <Stat label="Emergencies" value={String(all.reduce((a, d) => a + d.emergencies, 0))} sub="this week" tone={all.some((d) => d.emergencies) ? p.danger : undefined} />
        </Card>
        <Card style={{ flex: 1 }}>
          <Stat label="Safe-zone exits" value={String(all.reduce((a, d) => a + d.geofenceExits, 0))} sub="this week" />
        </Card>
      </Row>
      <ChartCard title="Medication confirmations per day" sub="Doses confirmed out of doses due">
        <BarChart data={all.map((d) => ({ label: lbl(d.day), v: d.medsConfirmed }))} max={3} />
      </ChartCard>
      <ChartCard title="Active minutes per day" sub="Movement detected by bracelet (simulated)">
        <BarChart data={all.map((d) => ({ label: lbl(d.day), v: d.activeMin }))} unit=" min" />
      </ChartCard>
      <ChartCard title="Time outside home" sub="Minutes per day">
        <BarChart data={all.map((d) => ({ label: lbl(d.day), v: d.outsideMin }))} unit=" min" />
      </ChartCard>
      <ChartCard title="Average heart rate" sub="Daily mean of spot readings (BPM)">
        <LineChart series={[{ name: 'Avg HR', points: all.map((d) => ({ t: d.day, v: d.hrAvg })) }]} unit="BPM" fmtX={(t) => lbl(t)} yMin={50} yMax={100} />
      </ChartCard>
      <ChartCard title="Device connectivity" sub="% of the day all wearables were connected">
        <BarChart data={all.map((d) => ({ label: lbl(d.day), v: d.connectivity }))} max={100} unit="%" />
      </ChartCard>
      <Row style={{ justifyContent: 'center' }}>
        <SimBadge label="Synthetic data for demonstration" />
      </Row>
    </Screen>
  );
}

function ChartCard({ title, sub, children }: { title: string; sub: string; children: React.ReactNode }) {
  return (
    <Card style={{ gap: 6 }}>
      <Txt size={15} weight="bold">
        {title}
      </Txt>
      <Txt size={12} muted>
        {sub}
      </Txt>
      {children}
    </Card>
  );
}
