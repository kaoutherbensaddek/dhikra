import { useState } from 'react';
import { Platform, Pressable, ScrollView, useWindowDimensions, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { Button, Field, Row, SimBadge, Txt } from '@/components/ui';
import { ModeCtx, type AppMode } from '@/nav/mode';
import { useStore } from '@/store/useStore';
import { radius, usePalette } from '@/theme';
import { CaregiverPhone, PatientPhone } from './Phones';
import { DeviceFrame, Stage } from './Stage';

type View_ = 'welcome' | AppMode | 'stage';

/** Chooses the presentation stage (wide web) or a single phone (mobile / narrow). */
export function Root({ force }: { force?: View_ }) {
  const { width } = useWindowDimensions();
  const wide = Platform.OS === 'web' && width >= 1100;
  const [view, setView] = useState<View_>(force ?? (wide ? 'stage' : 'welcome'));
  if (view === 'stage') return <Stage />;
  if (view === 'welcome') return <Welcome onPick={setView} wide={wide} />;
  return (
    <ModeCtx.Provider value={{ stage: false, setMode: (m) => setView(m) }}>
      <DeviceFrame>{view === 'patient' ? <PatientPhone key="p" /> : <CaregiverPhone key="c" />}</DeviceFrame>
    </ModeCtx.Provider>
  );
}

function Welcome({ onPick, wide }: { onPick: (v: View_) => void; wide: boolean }) {
  const p = usePalette();
  const pin = useStore((s) => s.caregiverPin);
  const [askPin, setAskPin] = useState(false);
  const [v, setV] = useState('');
  const [err, setErr] = useState<string | undefined>();
  return (
    <ScrollView style={{ flex: 1, backgroundColor: p.bg }} contentContainerStyle={{ flexGrow: 1, padding: 24, justifyContent: 'center', gap: 18, maxWidth: 520, width: '100%', alignSelf: 'center' }}>
      <View style={{ alignItems: 'center', gap: 6, marginBottom: 10 }}>
        <Logo size={56} />
        <Txt size={16} muted center>
          Remember more. Live independently.
        </Txt>
      </View>
      <Choice icon="user" title="Patient mode" sub="Ahmed’s simple, voice-first phone" onPress={() => onPick('patient')} tone={p.primary} />
      {askPin ? (
        <View style={{ gap: 10, backgroundColor: p.surface, borderRadius: radius.lg, padding: 16, borderWidth: 1, borderColor: p.border }}>
          <Field label="Caregiver PIN (demo: 1234)" value={v} onChange={(x) => { setV(x); setErr(undefined); }} keyboard="numeric" error={err} />
          <Button label="Open caregiver mode" onPress={() => (v === pin ? onPick('caregiver') : setErr('Incorrect PIN'))} />
        </View>
      ) : (
        <Choice icon="users" title="Caregiver mode" sub="Amina’s monitoring dashboard (PIN)" onPress={() => setAskPin(true)} tone={p.accent} />
      )}
      {Platform.OS === 'web' && <Choice icon="presentation" title="Presentation stage" sub={wide ? 'Both phones, wearables and demo controls side by side' : 'Best on a wide screen (laptop / projector)'} onPress={() => onPick('stage')} tone={p.sim} />}
      <Row style={{ justifyContent: 'center' }}>
        <SimBadge label="Proof of concept · AI, GPS, sensors & wearables simulated" />
      </Row>
    </ScrollView>
  );
}

function Choice({ icon, title, sub, onPress, tone }: { icon: string; title: string; sub: string; onPress: () => void; tone: string }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" accessibilityLabel={title} onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: p.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: p.border, padding: 16, opacity: pressed ? 0.85 : 1 })}>
      <View style={{ width: 52, height: 52, borderRadius: 16, backgroundColor: tone, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={26} color="#fff" />
      </View>
      <View style={{ flex: 1 }}>
        <Txt size={18} weight="extrabold">
          {title}
        </Txt>
        <Txt size={13.5} muted>
          {sub}
        </Txt>
      </View>
      <Icon name="right" size={22} color={p.textFaint} />
    </Pressable>
  );
}
