import { Pressable, View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon, iconForReminder } from '@/components/Icon';
import { Card, Row, SimBadge, Txt } from '@/components/ui';
import { patient } from '@/data/seed';
import { Screen, useNav } from '@/nav/Phone';
import { dist } from '@/sim/geo';
import { isToday, useStore } from '@/store/useStore';
import { radius, usePalette, useLang, useNow, useT } from '@/theme';
import { fmtDate, fmtHHMM, fmtTime, hourOf } from '@/utils/time';

export function PatientHome() {
  const p = usePalette();
  const t = useT();
  const lang = useLang();
  const nav = useNav();
  const now = useNow(1000);
  const reminders = useStore((s) => s.reminders);
  const status = useStore((s) => s.reminderStatus);
  const pos = useStore((s) => s.pos);
  const home = useStore((s) => s.places.find((x) => x.id === 'home')!);
  const devices = useStore((s) => s.devices);
  const navState = useStore((s) => s.nav);
  useStore((s) => s.reminderLog.length);
  useStore((s) => s.dueReminder);

  const h = hourOf(now);
  const greet = h < 12 ? t('goodMorning') : h < 18 ? t('goodAfternoon') : t('goodEvening');
  const atHome = dist(pos, home) < 40;
  const today = reminders.filter((r) => isToday(r, now)).sort((a, b) => a.time.localeCompare(b.time));
  const next = today.find((r) => ['due', 'upcoming', 'snoozed'].includes(status(r)));
  const doneCount = today.filter((r) => status(r) === 'confirmed').length;

  const tiles: { key: string; label: string; icon: string; color: string; bg: string; to: string; params?: Record<string, unknown> }[] = [
    { key: 'who', label: t('whoIsThis'), icon: 'face', color: p.primary, bg: p.primarySoft, to: 'face' },
    { key: 'find', label: t('findMyThings'), icon: 'key', color: p.accent, bg: p.accentSoft, to: 'objects' },
    { key: 'day', label: t('myDay'), icon: 'calendarClock', color: p.info, bg: p.infoSoft, to: 'reminders' },
    { key: 'go', label: t('places'), icon: 'navigation', color: p.success, bg: p.successSoft, to: 'places' },
    { key: 'family', label: t('family'), icon: 'users', color: '#8A5BB8', bg: '#EFE6F8', to: 'contacts' },
    { key: 'mem', label: t('memories'), icon: 'book', color: '#B8613E', bg: '#FAE7DD', to: 'memories' },
  ];

  return (
    <Screen padded>
      <Row between>
        <Row gap={12} style={{ flex: 1 }}>
          <Avatar spec={patient.avatar} size={52} />
          <View style={{ flex: 1 }}>
            <Txt size={22} weight="extrabold">
              {greet}, {patient.firstName}
            </Txt>
            <Txt size={14} muted>
              {fmtDate(now, lang)}
            </Txt>
          </View>
        </Row>
        <Pressable accessibilityRole="button" accessibilityLabel={t('settings')} onPress={() => nav.push('settings')} style={{ width: 44, height: 44, borderRadius: 22, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="settings" size={22} color={p.textMuted} />
        </Pressable>
      </Row>

      <Card style={{ backgroundColor: p.primary, borderColor: p.primary, padding: 18 }}>
        <Row between align="flex-start">
          <View style={{ gap: 2 }}>
            <Txt size={44} weight="extrabold" color="#FFFFFF" scale={false}>
              {fmtTime(now, lang)}
            </Txt>
            <Row gap={6}>
              <Icon name={atHome ? 'home' : 'pin'} size={16} color="#CFEFF0" />
              <Txt size={16} weight="semibold" color="#CFEFF0">
                {navState.active && navState.mode === 'guided' ? `→ ${useStore.getState().places.find((x) => x.id === navState.destId)?.name}` : atHome ? t('youAreAtHome') : t('youAreOut')}
              </Txt>
            </Row>
          </View>
          <Row gap={6}>
            {devices.map((d) => (
              <View key={d.id} accessibilityLabel={`${d.id} ${d.connected ? 'connected' : 'disconnected'}`} style={{ width: 32, height: 32, borderRadius: 16, backgroundColor: d.connected ? 'rgba(255,255,255,0.18)' : 'rgba(242,103,93,0.85)', alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={d.id === 'glasses' ? 'glasses' : d.id === 'earpiece' ? 'ear' : 'watch'} size={16} color="#FFFFFF" />
              </View>
            ))}
          </Row>
        </Row>
        <Pressable accessibilityRole="button" onPress={() => nav.push('reminders')} style={{ marginTop: 14, backgroundColor: 'rgba(255,255,255,0.14)', borderRadius: radius.md, padding: 12, flexDirection: 'row', gap: 12, alignItems: 'center' }}>
          <View style={{ width: 40, height: 40, borderRadius: 20, backgroundColor: '#FFFFFF', alignItems: 'center', justifyContent: 'center' }}>
            <Icon name={next ? iconForReminder(next.type) : 'checkCircle'} size={20} color={p.primary} />
          </View>
          <View style={{ flex: 1 }}>
            <Txt size={12.5} weight="semibold" color="#CFEFF0">
              {next ? `${t('nextReminder')} · ${fmtHHMM(next.time, lang)}` : t('allDone')}
            </Txt>
            <Txt size={17} weight="bold" color="#FFFFFF" lines={1}>
              {next ? next.title : `${doneCount}/${today.length}`}
            </Txt>
          </View>
          <Icon name="right" size={20} color="#CFEFF0" />
        </Pressable>
      </Card>

      <Pressable accessibilityRole="button" accessibilityLabel={t('askDhikra')} onPress={() => nav.push('assistant')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 14, backgroundColor: p.surface, borderRadius: radius.xl, borderWidth: 2, borderColor: p.accent, padding: 14, opacity: pressed ? 0.85 : 1 })}>
        <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: p.accent, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name="mic" size={28} color="#FFFFFF" />
        </View>
        <View style={{ flex: 1 }}>
          <Txt size={19} weight="extrabold">
            {t('askDhikra')}
          </Txt>
          <Txt size={14} muted>
            “{t('whoIsThis')}” · “{t('takeMeHome')}”
          </Txt>
        </View>
      </Pressable>

      <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: 12 }}>
        {tiles.map((x) => (
          <Pressable
            key={x.key}
            accessibilityRole="button"
            accessibilityLabel={x.label}
            onPress={() => nav.push(x.to, x.params)}
            style={({ pressed }) => ({ width: '47.5%', minHeight: 112, backgroundColor: p.surface, borderRadius: radius.lg, borderWidth: 1, borderColor: p.border, padding: 14, justifyContent: 'space-between', opacity: pressed ? 0.85 : 1 })}
          >
            <View style={{ width: 46, height: 46, borderRadius: 14, backgroundColor: x.bg, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name={x.icon} size={24} color={x.color} />
            </View>
            <Txt size={17} weight="bold">
              {x.label}
            </Txt>
          </Pressable>
        ))}
      </View>

      <Pressable accessibilityRole="button" onPress={() => nav.push('comfort')} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: p.accentSoft, borderRadius: radius.lg, padding: 16, opacity: pressed ? 0.85 : 1 })}>
        <Icon name="comfort" size={26} color={p.accent} />
        <Txt size={17} weight="bold" color={p.accent} style={{ flex: 1 }}>
          {t('calmDown')}
        </Txt>
        <Icon name="right" size={20} color={p.accent} />
      </Pressable>

      <Row gap={8} style={{ justifyContent: 'center' }}>
        <SimBadge label="Recognition, GPS & sensors are simulated" />
      </Row>
    </Screen>
  );
}
