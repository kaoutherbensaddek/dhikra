import { useEffect, useState, type ReactNode } from 'react';
import { Platform, Pressable, ScrollView, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Button, Card, Row, Segmented, Txt } from '@/components/ui';
import { Screen } from '@/nav/Phone';
import { guidedScript, scenarios } from '@/sim/scenarios';
import { useStore } from '@/store/useStore';
import { radius, usePalette, useNow } from '@/theme';
import { fmtTime } from '@/utils/time';

function Btn({ label, onPress, tone }: { label: string; onPress: () => void; tone?: 'danger' | 'warning' | 'ok' }) {
  const p = usePalette();
  const c = tone === 'danger' ? [p.danger, p.dangerSoft] : tone === 'warning' ? [p.warning, p.warningSoft] : tone === 'ok' ? [p.success, p.successSoft] : [p.primary, p.primarySoft];
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={label} onPress={onPress} style={({ pressed }) => ({ backgroundColor: c[1], borderRadius: radius.sm, paddingHorizontal: 10, paddingVertical: 7, opacity: pressed ? 0.7 : 1 })}>
      <Txt size={12.5} weight="semibold" color={c[0]} scale={false}>
        {label}
      </Txt>
    </Pressable>
  );
}

function Group({ title, icon, children }: { title: string; icon: string; children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ gap: 7 }}>
      <Row gap={6}>
        <Icon name={icon} size={15} color={p.textMuted} />
        <Txt size={12} weight="bold" muted scale={false} style={{ textTransform: 'uppercase', letterSpacing: 0.5 }}>
          {title}
        </Txt>
      </Row>
      <Row wrap gap={6}>
        {children}
      </Row>
    </View>
  );
}

export function DemoPanelBody({ compact, listen }: { compact?: boolean; listen?: boolean }) {
  const p = usePalette();
  const now = useNow(1000);
  const [tab, setTab] = useState<'script' | 'events' | 'log'>('script');
  const [step, setStep] = useState(0);
  const log = useStore((s) => s.demoLog);
  const devices = useStore((s) => s.devices);
  const nav = useStore((s) => s.nav);
  const due = useStore((s) => s.dueReminder);
  const s = useStore.getState();
  const dev = (id: 'glasses' | 'earpiece' | 'bracelet') => devices.find((d) => d.id === id)!;

  // Presenter remote / recording hook: window.dispatchEvent(new CustomEvent('dhikra-step', { detail: n }))
  useEffect(() => {
    if (!listen || Platform.OS !== 'web') return;
    const h = (e: Event) => {
      const n = Number((e as CustomEvent).detail);
      const g = guidedScript[n - 1];
      if (!g) return;
      g.run();
      setStep(n);
    };
    window.addEventListener('dhikra-step', h);
    return () => window.removeEventListener('dhikra-step', h);
  }, [listen]);

  return (
    <View style={{ gap: 12 }}>
      <Row between>
        <View>
          <Txt size={11} weight="bold" color={p.sim} scale={false}>
            SIMULATED CLOCK
          </Txt>
          <Txt size={20} weight="extrabold" scale={false}>
            {fmtTime(now)}
          </Txt>
        </View>
        <Row gap={6}>
          <Btn label="13:59" onPress={() => s.setTimeOfDay(13, 59)} />
          <Btn label="+10 min" onPress={() => s.jumpTime(10)} />
          <Btn label="+1 h" onPress={() => s.jumpTime(60)} />
        </Row>
      </Row>
      <Segmented value={tab} onChange={setTab} options={[{ value: 'script', label: 'Guided demo' }, { value: 'events', label: 'All events' }, { value: 'log', label: `Event log (${log.length})` }]} />

      {tab === 'script' && (
        <View style={{ gap: 6 }}>
          {guidedScript.map((g, i) => (
            <Pressable
              key={g.title}
              accessibilityRole="button"
              accessibilityLabel={`Step ${i + 1}: ${g.title}`}
              testID={`step-${i + 1}`}
              onPress={() => {
                g.run();
                setStep(i + 1);
              }}
              style={({ pressed }) => ({ flexDirection: 'row', gap: 10, alignItems: 'center', padding: 9, borderRadius: radius.md, backgroundColor: i === step ? p.primarySoft : i < step ? p.surface2 : p.surface, borderWidth: 1, borderColor: i === step ? p.primary : p.border, opacity: pressed ? 0.7 : 1 })}
            >
              <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: i < step ? p.success : i === step ? p.primary : p.surface2, alignItems: 'center', justifyContent: 'center' }}>
                {i < step ? <Icon name="check" size={14} color="#fff" /> : <Txt size={12} weight="bold" color={i === step ? '#fff' : p.textMuted} scale={false}>{i + 1}</Txt>}
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={13.5} weight="bold" scale={false}>
                  {g.title}
                </Txt>
                <Txt size={11.5} muted scale={false}>
                  {g.detail}
                </Txt>
              </View>
              <Icon name="play" size={15} color={p.primary} />
            </Pressable>
          ))}
        </View>
      )}

      {tab === 'events' && (
        <View style={{ gap: 14 }}>
          <Group title="Recognition" icon="face">
            <Btn label="Amina" onPress={() => scenarios.recognize('amina')} />
            <Btn label="Karim" onPress={() => scenarios.recognize('karim')} />
            <Btn label="Fatima" onPress={() => scenarios.recognize('fatima')} />
            <Btn label="Unknown face" tone="warning" onPress={() => scenarios.recognize('unknown')} />
            <Btn label="See keys (kitchen)" onPress={() => scenarios.identifyObject('keys', 'Kitchen', 'on the counter next to the kettle')} />
            <Btn label="See medication box" onPress={() => scenarios.identifyObject('meds', 'Kitchen', 'on the shelf above the kettle')} />
            <Btn label="Ask: where are my keys?" onPress={() => scenarios.ask('Where are my keys?')} />
          </Group>
          <Group title="Reminders" icon="bell">
            <Btn label="2 PM meds now" onPress={() => scenarios.reminderNow('r_med14')} />
            <Btn label="Walk reminder now" onPress={() => scenarios.reminderNow('r_walk')} />
            <Btn label="Confirm" tone="ok" onPress={scenarios.confirmDue} />
            <Btn label="Snooze 10 min" onPress={scenarios.snoozeDue} />
            <Btn label="I need help" tone="warning" onPress={scenarios.helpDue} />
            <Btn label="Leave 2 PM unconfirmed" tone="danger" onPress={() => scenarios.missed('r_med14')} />
            {due ? (
              <Txt size={11} muted scale={false}>
                Due now: {s.reminders.find((r) => r.id === due)?.title}
              </Txt>
            ) : null}
          </Group>
          <Group title="Navigation" icon="navigation">
            <Btn label="Take me home" onPress={() => scenarios.navigate('home')} />
            <Btn label="Go to park" onPress={() => scenarios.navigate('park')} />
            <Btn label="Go to Amina’s" onPress={() => scenarios.navigate('amina_house')} />
            <Btn label="Go off route" tone="warning" onPress={scenarios.offRoute} />
            {nav.active ? <Btn label="Stop guidance" onPress={() => s.stopNav('Demo')} /> : null}
          </Group>
          <Group title="Comfort & SOS" icon="sos">
            <Btn label="Comfort mode" onPress={scenarios.comfort} />
            <Btn label="SOS (phone)" tone="danger" onPress={() => scenarios.sos('app')} />
            <Btn label="SOS (bracelet button)" tone="danger" onPress={() => scenarios.sos('bracelet')} />
            <Btn label="Caregiver responds" tone="ok" onPress={scenarios.respond} />
            <Btn label="Resolve all alerts" tone="ok" onPress={scenarios.resolveAll} />
          </Group>
          <Group title="Bracelet · location" icon="pin">
            <Btn label="At home" onPress={() => scenarios.goTo('home')} />
            <Btn label="At park" onPress={() => scenarios.goTo('park')} />
            <Btn label="At mosque" onPress={() => scenarios.goTo('mosque')} />
            <Btn label="Wander outside zone" tone="danger" onPress={scenarios.wanderOut} />
            <Btn label="Back inside zone" tone="ok" onPress={scenarios.returnHome} />
            <Btn label={dev('bracelet').gps ? 'Lose GPS' : 'Restore GPS'} tone={dev('bracelet').gps ? 'warning' : 'ok'} onPress={() => scenarios.gps(!dev('bracelet').gps)} />
            <Btn label="No movement 3 h" tone="warning" onPress={scenarios.inactivity} />
          </Group>
          <Group title="Bracelet · health (simulated)" icon="heartPulse">
            <Btn label="HR 76" tone="ok" onPress={() => scenarios.hr(76)} />
            <Btn label="HR 124 (high)" tone="danger" onPress={() => scenarios.hr(124)} />
            <Btn label="HR 44 (low)" tone="danger" onPress={() => scenarios.hr(44)} />
            <Btn label="BP 118/76" tone="ok" onPress={() => scenarios.bp(118, 76)} />
            <Btn label="BP 152/96 (high)" tone="danger" onPress={() => scenarios.bp(152, 96)} />
          </Group>
          <Group title="Devices" icon="watch">
            {(['glasses', 'earpiece', 'bracelet'] as const).map((id) => (
              <Btn key={id} label={`${dev(id).connected ? 'Disconnect' : 'Reconnect'} ${id}`} tone={dev(id).connected ? 'warning' : 'ok'} onPress={() => scenarios.device(id, !dev(id).connected)} />
            ))}
            <Btn label="Bracelet 15%" tone="warning" onPress={() => scenarios.battery('bracelet', 15)} />
            <Btn label="Glasses 8%" tone="warning" onPress={() => scenarios.battery('glasses', 8)} />
            <Btn label="Charge all" tone="ok" onPress={() => (['glasses', 'earpiece', 'bracelet'] as const).forEach((id) => s.setDevice(id, { battery: 100 }))} />
          </Group>
          <Group title="Caregiver actions" icon="users">
            <Btn label="Add supervisor Youssef" onPress={scenarios.addSupervisor} />
            <Btn label="Add person Nadia" onPress={scenarios.addPerson} />
            <Btn label="Add Vitamin B12 18:00" onPress={scenarios.addMedication} />
            <Btn label="Add Bakery destination" onPress={scenarios.addDestination} />
            <Btn label="Add zone at Amina’s" onPress={scenarios.addZone} />
          </Group>
        </View>
      )}

      {tab === 'log' && (
        <Card style={{ gap: 6 }}>
          {log.length === 0 ? (
            <Txt size={13} muted>
              Nothing yet — trigger an event.
            </Txt>
          ) : (
            log.map((e) => (
              <Row key={e.id} gap={8} align="flex-start">
                <Txt size={11.5} weight="bold" muted scale={false} style={{ width: 62 }}>
                  {fmtTime(e.t)}
                </Txt>
                <Txt size={12.5} scale={false} style={{ flex: 1 }}>
                  {e.text}
                </Txt>
              </Row>
            ))
          )}
        </Card>
      )}

      <Button
        label="Reset demo"
        icon="reset"
        kind="secondary"
        size={compact ? 'sm' : 'md'}
        onPress={() => {
          s.reset();
          setStep(0);
          s.requestPatientNav('home');
          s.requestCaregiverNav('cg_dashboard');
        }}
      />
    </View>
  );
}

export function DemoScreen() {
  return (
    <Screen title="Demo control" subtitle="Every button changes real app state">
      <DemoPanelBody />
    </Screen>
  );
}

export function DemoPanelScroll() {
  return (
    <ScrollView contentContainerStyle={{ padding: 16, paddingBottom: 30 }} showsVerticalScrollIndicator={false}>
      <DemoPanelBody compact listen />
    </ScrollView>
  );
}
