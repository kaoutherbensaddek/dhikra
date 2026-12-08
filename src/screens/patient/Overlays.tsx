import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon, iconForReminder } from '@/components/Icon';
import { Button, Row, Txt } from '@/components/ui';
import { useSpeaking } from '@/components/Wearables';
import { useNav, useOverlay } from '@/nav/Phone';
import { useMode } from '@/nav/mode';
import { useStore } from '@/store/useStore';
import { radius, usePalette, useLang, useNow, useT } from '@/theme';
import { fmtHHMM } from '@/utils/time';
import { SosConfirm } from './Emergency';

export function PatientTabs() {
  const p = usePalette();
  const t = useT();
  const nav = useNav();
  const overlay = useOverlay();
  const emergency = useStore((s) => s.emergency.active);
  const cur = nav.current.name;
  return (
    <Row between style={{ position: 'absolute', left: 0, right: 0, bottom: 0, paddingHorizontal: 18, paddingTop: 8, paddingBottom: 14, backgroundColor: p.surface, borderTopWidth: 1, borderTopColor: p.border }}>
      <Pressable accessibilityRole="button" accessibilityLabel={t('home')} onPress={() => nav.reset('home')} style={{ alignItems: 'center', width: 84, gap: 2 }}>
        <Icon name="home" size={28} color={cur === 'home' ? p.primary : p.textMuted} />
        <Txt size={13} weight="bold" color={cur === 'home' ? p.primary : p.textMuted} center scale={false}>
          {t('home')}
        </Txt>
      </Pressable>
      <Pressable accessibilityRole="button" accessibilityLabel={t('askDhikra')} onPress={() => nav.push('assistant')} style={{ marginTop: -30, alignItems: 'center' }}>
        <View style={{ width: 72, height: 72, borderRadius: 36, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center', borderWidth: 5, borderColor: p.surface }}>
          <Icon name="mic" size={32} color="#fff" />
        </View>
      </Pressable>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="SOS"
        testID="sos-tab"
        onPress={() => (emergency ? nav.push('emergency') : overlay.sheet(<SosConfirm onDone={() => overlay.sheet(null)} />))}
        style={{ alignItems: 'center', width: 84 }}
      >
        <View style={{ backgroundColor: p.danger, borderRadius: 999, paddingHorizontal: 18, paddingVertical: 9 }}>
          <Txt size={16} weight="extrabold" color="#fff" center scale={false}>
            {t('sos')}
          </Txt>
        </View>
      </Pressable>
    </Row>
  );
}

export function PatientOverlays() {
  return (
    <>
      <EarBubble />
      <ReminderDueOverlay />
      <PromptOverlay />
      <CallOverlay />
      <ModeSwitchWatcher />
    </>
  );
}

function ModeSwitchWatcher() {
  const nav = useNav();
  const { stage, setMode } = useMode();
  const overlay = useOverlay();
  useEffect(() => {
    if (nav.current.name === 'switchToCaregiver') {
      nav.back();
      if (stage) overlay.toast('On the presentation stage, the caregiver phone is shown on the right', 'info');
      else setMode('caregiver');
    }
  }, [nav, stage, setMode, overlay]);
  return null;
}

function EarBubble() {
  const p = usePalette();
  const { u, speaking } = useSpeaking();
  const nav = useNav();
  if (!u || !speaking || nav.current.name === 'assistant') return null;
  return (
    <View pointerEvents="none" style={{ position: 'absolute', top: 8, left: 10, right: 10, backgroundColor: p.text, borderRadius: radius.lg, padding: 10, flexDirection: 'row', gap: 10, alignItems: 'center', opacity: 0.94 }}>
      <View style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={u.channel === 'earpiece' ? 'ear' : 'volume'} size={16} color="#fff" />
      </View>
      <Txt size={13.5} weight="medium" color={p.bg} style={{ flex: 1 }} lines={3}>
        {u.text}
      </Txt>
    </View>
  );
}

function ReminderDueOverlay() {
  const p = usePalette();
  const t = useT();
  const lang = useLang();
  const due = useStore((s) => s.reminders.find((r) => r.id === s.dueReminder));
  const confirm = useStore((s) => s.confirmReminder);
  const snooze = useStore((s) => s.snoozeReminder);
  const help = useStore((s) => s.reminderHelp);
  const emergency = useStore((s) => s.emergency.active);
  const slide = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    if (due) {
      slide.setValue(0);
      Animated.spring(slide, { toValue: 1, useNativeDriver: Platform.OS !== 'web', friction: 8 }).start();
    }
  }, [due, slide]);
  if (!due || emergency) return null;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: p.overlay, justifyContent: 'flex-end' }}>
      <Animated.View style={{ backgroundColor: p.surface, borderTopLeftRadius: 28, borderTopRightRadius: 28, padding: 20, gap: 12, transform: [{ translateY: slide.interpolate({ inputRange: [0, 1], outputRange: [400, 0] }) }] }}>
        <Row gap={14}>
          <View style={{ width: 64, height: 64, borderRadius: 20, backgroundColor: p.warningSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={iconForReminder(due.type)} size={34} color={p.warning} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt size={15} weight="bold" color={p.warning}>
              {fmtHHMM(due.time, lang)} · {due.type === 'medication' ? t('meds') : t('nextReminder')}
            </Txt>
            <Txt size={24} weight="extrabold">
              {due.title}
            </Txt>
          </View>
        </Row>
        <Txt size={18}>{due.prompt}</Txt>
        <Button testID="rem-done" label={t('done')} icon="check" kind="success" size="xl" onPress={() => confirm(due.id)} />
        <Button testID="rem-later" label={t('later')} icon="timer" kind="secondary" size="lg" onPress={() => snooze(due.id)} />
        <Button testID="rem-help" label={t('needHelp')} icon="hand" kind="secondary" size="lg" onPress={() => help(due.id)} />
        {due.type === 'medication' ? (
          <Txt size={11.5} faint center>
            Your answer is shared with Amina as a self-report, not as proof the medicine was taken.
          </Txt>
        ) : null}
      </Animated.View>
    </View>
  );
}

function PromptOverlay() {
  const p = usePalette();
  const t = useT();
  const nav = useNav();
  const prompt = useStore((s) => s.patientPrompt);
  const setPrompt = useStore((s) => s.setPatientPrompt);
  const startNav = useStore((s) => s.startNav);
  const startCall = useStore((s) => s.startCall);
  const people = useStore((s) => s.people);
  const due = useStore((s) => s.dueReminder);
  const emergency = useStore((s) => s.emergency.active);
  if (!prompt || due) return null;
  if (emergency && prompt.kind !== 'caregiverComing') return null;
  if (prompt.kind === 'caregiverComing' && nav.current.name === 'emergency') return null;
  if (prompt.kind === 'arrived' || prompt.kind === 'offroute') return null; // shown inline on navigation screen
  if (prompt.kind === 'geofence') {
    return (
      <Card2>
        <Row gap={12}>
          <View style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: p.warningSoft, alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="compass" size={28} color={p.warning} />
          </View>
          <Txt size={20} weight="extrabold" style={{ flex: 1 }}>
            You are outside your usual area
          </Txt>
        </Row>
        <Txt size={16}>Would you like me to take you home? Amina knows where you are.</Txt>
        <Button
          label={t('takeMeHome')}
          icon="home"
          size="xl"
          onPress={() => {
            const r = startNav('home');
            setPrompt(null);
            if (r.ok) nav.push('navigate');
          }}
        />
        <Row gap={10}>
          <Button label={t('callAmina')} icon="call" kind="secondary" onPress={() => { setPrompt(null); startCall('amina'); }} style={{ flex: 1 }} />
          <Button label={t('imOk')} kind="secondary" onPress={() => setPrompt(null)} style={{ flex: 1 }} />
        </Row>
      </Card2>
    );
  }
  if (prompt.kind === 'caregiverComing') {
    const person = people.find((x) => prompt.by.startsWith(x.name));
    return (
      <Card2>
        <Row gap={12}>
          {person ? <Avatar spec={person.avatar} size={60} /> : null}
          <View style={{ flex: 1 }}>
            <Txt size={21} weight="extrabold">
              {person?.name ?? prompt.by} is coming
            </Txt>
            <Txt size={15} muted>
              Stay where you are. You are not alone.
            </Txt>
          </View>
        </Row>
        <Button label="OK" size="lg" onPress={() => setPrompt(null)} />
      </Card2>
    );
  }
  return null;
}

function Card2({ children }: { children: React.ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: p.overlay, justifyContent: 'center', padding: 16 }}>
      <View style={{ backgroundColor: p.surface, borderRadius: 26, padding: 18, gap: 12 }}>{children}</View>
    </View>
  );
}

function CallOverlay() {
  const p = usePalette();
  const call = useStore((s) => s.call);
  const people = useStore((s) => s.people);
  const answer = useStore((s) => s.answerCall);
  const end = useStore((s) => s.endCall);
  const now = useNow(1000);
  const [, force] = useState(0);
  void force;
  const person = people.find((x) => x.id === call.personId);
  if (!person || (!call.active && call.direction !== 'in')) return null;
  const incoming = !call.active && call.direction === 'in';
  const secs = call.startedAt ? Math.max(0, Math.floor((now - call.startedAt) / 1000)) : 0;
  return (
    <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: call.video ? '#0B1A1F' : p.primary, alignItems: 'center', justifyContent: 'space-between', paddingVertical: 50 }}>
      <View style={{ alignItems: 'center', gap: 10 }}>
        <Txt size={14} weight="semibold" color="#CFEFF0">
          {incoming ? 'Incoming call' : call.video ? 'Video call · simulated' : 'Calling · simulated'}
        </Txt>
        <Avatar spec={person.avatar} photoUri={person.photoUri} size={call.video ? 190 : 140} ring="#FFFFFF" />
        <Txt size={30} weight="extrabold" color="#FFFFFF">
          {person.name}
        </Txt>
        <Txt size={17} color="#CFEFF0">
          {incoming ? `Your ${person.relationship}` : secs < 3 ? 'Ringing…' : `${Math.floor((secs - 3) / 60)}:${String((secs - 3) % 60).padStart(2, '0')}`}
        </Txt>
      </View>
      <Row gap={40}>
        {incoming && (
          <Pressable accessibilityRole="button" accessibilityLabel="Answer" onPress={answer} style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: '#21875A', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name="call" size={34} color="#fff" />
          </Pressable>
        )}
        <Pressable accessibilityRole="button" accessibilityLabel="End call" onPress={end} style={{ width: 76, height: 76, borderRadius: 38, backgroundColor: '#D6453D', alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="phoneOff" size={34} color="#fff" />
        </Pressable>
      </Row>
    </View>
  );
}
