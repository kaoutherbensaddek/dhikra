import { View } from 'react-native';
import { Icon, iconForReminder } from '@/components/Icon';
import { Badge, Button, Card, Row, Txt } from '@/components/ui';
import { Screen } from '@/nav/Phone';
import { isToday, useStore } from '@/store/useStore';
import type { Reminder, ReminderStatus } from '@/store/types';
import { usePalette, useLang, useNow, useT, type Palette } from '@/theme';
import { fmtHHMM, fmtTime } from '@/utils/time';

export const statusStyle = (p: Palette, s: ReminderStatus) =>
  ({
    upcoming: { fg: p.textMuted, bg: p.surface2, label: 'upcoming', icon: 'clock' },
    due: { fg: p.warning, bg: p.warningSoft, label: 'now', icon: 'bellRing' },
    confirmed: { fg: p.success, bg: p.successSoft, label: 'completed', icon: 'checkCircle' },
    snoozed: { fg: p.info, bg: p.infoSoft, label: 'snoozed', icon: 'timer' },
    help: { fg: p.danger, bg: p.dangerSoft, label: 'help asked', icon: 'hand' },
    missed: { fg: p.danger, bg: p.dangerSoft, label: 'missed', icon: 'alert' },
  })[s];

export function RemindersScreen() {
  const p = usePalette();
  const t = useT();
  const lang = useLang();
  const now = useNow(1000);
  const reminders = useStore((s) => s.reminders);
  const status = useStore((s) => s.reminderStatus);
  const confirm = useStore((s) => s.confirmReminder);
  const snooze = useStore((s) => s.snoozeReminder);
  const help = useStore((s) => s.reminderHelp);
  const logs = useStore((s) => s.reminderLog);
  const snoozes = useStore((s) => s.snoozes);
  useStore((s) => s.dueReminder);
  const today = reminders.filter((r) => isToday(r, now)).sort((a, b) => a.time.localeCompare(b.time));
  const done = today.filter((r) => status(r) === 'confirmed').length;

  return (
    <Screen title={t('myDay')} subtitle={`${done} / ${today.length} ${t('completed').toLowerCase()}`} big>
      {today.map((r: Reminder) => {
        const st = status(r);
        const ss = statusStyle(p, st);
        const active = st === 'due';
        const confirmedLog = logs.filter((l) => l.reminderId === r.id && l.action === 'confirmed').pop();
        return (
          <Card key={r.id} style={{ gap: 10, borderColor: active ? p.warning : p.border, borderWidth: active ? 2 : 1, opacity: st === 'confirmed' ? 0.78 : 1 }}>
            <Row gap={12}>
              <View style={{ width: 48, height: 48, borderRadius: 14, backgroundColor: ss.bg, alignItems: 'center', justifyContent: 'center' }}>
                <Icon name={iconForReminder(r.type)} size={24} color={ss.fg} />
              </View>
              <View style={{ flex: 1 }}>
                <Txt size={14} weight="bold" muted>
                  {fmtHHMM(r.time, lang)}
                </Txt>
                <Txt size={18} weight="bold">
                  {r.title}
                </Txt>
              </View>
              <Badge label={st === 'confirmed' ? t('completed') : st === 'missed' ? t('missed') : st === 'snoozed' ? t('snoozed') : st === 'upcoming' ? t('upcoming') : ss.label} fg={ss.fg} bg={ss.bg} icon={ss.icon} />
            </Row>
            {st === 'confirmed' && confirmedLog && (
              <Txt size={13} muted>
                ✓ {fmtTime(confirmedLog.t, lang)}
                {r.type === 'medication' ? ' · self-reported' : ''}
              </Txt>
            )}
            {st === 'snoozed' && snoozes[`${r.id}@${r.time}`] ? (
              <Txt size={13} muted>
                ⏱ {fmtTime(snoozes[`${r.id}@${r.time}`], lang)}
              </Txt>
            ) : null}
            {(st === 'due' || st === 'snoozed' || st === 'missed') && (
              <View style={{ gap: 8 }}>
                <Button label={t('done')} icon="check" kind="success" size="lg" onPress={() => confirm(r.id)} />
                <Row gap={8}>
                  <Button label={t('later')} kind="secondary" onPress={() => snooze(r.id)} style={{ flex: 1 }} />
                  <Button label={t('needHelp')} kind="secondary" onPress={() => help(r.id)} style={{ flex: 1 }} />
                </Row>
              </View>
            )}
          </Card>
        );
      })}
      <Txt size={12} faint center>
        Confirmations are self-reported by the patient. They are never treated as proof that medication was taken.
      </Txt>
    </Screen>
  );
}
