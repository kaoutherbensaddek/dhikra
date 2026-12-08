import { View } from 'react-native';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { Badge, Banner, Button, Card, Divider, ListRow, Row, SectionTitle, Toggle, Txt } from '@/components/ui';
import { Screen, useOverlay } from '@/nav/Phone';
import { useStore } from '@/store/useStore';
import { usePalette } from '@/theme';
import { PERM_LABEL } from '../caregiver/common';

export function PrivacyScreen() {
  const p = usePalette();
  const overlay = useOverlay();
  const s = useStore();
  const json = JSON.stringify({ people: s.people, memories: s.memories, reminders: s.reminders, meds: s.meds, places: s.places, objects: s.objects, hr: s.hr.length, bp: s.bp.length, trail: s.trail.length });
  const stored: [string, string, string][] = [
    ['user', 'Profile & emergency card', '1 profile'],
    ['users', 'Familiar people & photos', `${s.people.length} people · ${s.people.filter((x) => x.photoUri).length} uploaded photos`],
    ['book', 'Memory Book', `${s.memories.length} memories`],
    ['calendarClock', 'Reminders & history', `${s.reminders.length} reminders · ${s.reminderLog.length} log entries`],
    ['key', 'Objects & last-seen places', `${s.objects.length} objects`],
    ['pin', 'Places, safe zones & location history', `${s.places.length} places · ${s.zones.length} zone · ${s.trail.length} points`],
    ['heartPulse', 'Health readings (simulated)', `${s.hr.length} HR · ${s.bp.length} BP`],
    ['face', 'Recognition history', `${s.recognition.length} events · labels only, no images`],
    ['watch', 'Device information & settings', '3 devices'],
  ];
  return (
    <Screen title="Privacy Center" subtitle="Local-first by design">
      <Card style={{ backgroundColor: p.primary, borderColor: p.primary, gap: 8 }}>
        <Row gap={10}>
          <Icon name="storage" size={26} color="#fff" />
          <Txt size={19} weight="extrabold" color="#fff" style={{ flex: 1 }}>
            Ahmed’s data stays on this phone
          </Txt>
        </Row>
        <Txt size={13.5} color="#DDF2F4">
          No mandatory cloud database, no automatic cloud backup and no third-party analytics. The phone is the hub: wearables send to it, and caregivers only receive what is explicitly shared.
        </Txt>
        <Row wrap gap={6}>
          <Badge label="No cloud backup" fg={p.primary} bg="#fff" icon="cloudOff" />
          <Badge label="No analytics SDKs" fg={p.primary} bg="#fff" icon="eye" />
          <Badge label="No video stored" fg={p.primary} bg="#fff" icon="camera" />
        </Row>
      </Card>

      <SectionTitle title="Stored on this device" />
      <Card style={{ gap: 0 }}>
        {stored.map(([icon, title, sub], i) => (
          <View key={title}>
            {i > 0 && <Divider />}
            <ListRow icon={icon} title={title} subtitle={sub} />
          </View>
        ))}
      </Card>

      <SectionTitle title="Never stored or sent" />
      <Card style={{ gap: 6 }}>
        {['Camera footage from the glasses (frames are processed then discarded)', 'Face images or face templates leaving the phone', 'Recordings of conversations', 'Advertising or analytics identifiers'].map((x) => (
          <Row key={x} gap={8} align="flex-start">
            <Icon name="x" size={16} color={p.danger} />
            <Txt size={13.5} style={{ flex: 1 }}>
              {x}
            </Txt>
          </Row>
        ))}
      </Card>

      <SectionTitle title="Who can see what" />
      {s.supervisors.map((sv) => (
        <Card key={sv.id} style={{ gap: 8 }}>
          <Row gap={10}>
            <Avatar spec={s.people.find((x) => x.id === sv.personId)?.avatar} size={38} />
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="bold">
                {sv.name}
              </Txt>
              <Txt size={12} muted>
                {sv.role === 'primary' ? 'Primary caregiver · everything' : (sv.permissions.map((x) => PERM_LABEL[x]).join(' · ') || 'Nothing shared')}
              </Txt>
            </View>
          </Row>
          {sv.role !== 'primary' && (
            <Button
              label="Revoke access"
              size="sm"
              kind="secondary"
              onPress={() => {
                s.removeSupervisor(sv.id);
                overlay.toast(`${sv.name} can no longer see Ahmed’s data`, 'warning');
              }}
              style={{ alignSelf: 'flex-start' }}
            />
          )}
        </Card>
      ))}
      <Card>
        <Toggle label="Share live location with caregivers" sub="When off, caregivers see only the last shared position. During an SOS, location is always shared." value={s.locationSharing} onChange={s.setLocationSharing} />
      </Card>

      <SectionTitle title="Device permissions (simulated)" />
      <Card style={{ gap: 0 }}>
        {[
          ['camera', 'Glasses camera', 'Used for recognition only, on-device'],
          ['mic', 'Microphone', 'Only while the assistant is listening'],
          ['pin', 'Location', 'From the bracelet GPS'],
          ['bell', 'Notifications', 'Reminders and alerts'],
        ].map(([icon, t, sub], i) => (
          <View key={t}>
            {i > 0 && <Divider />}
            <ListRow icon={icon} title={t} subtitle={sub} right={<Badge label="Allowed" fg={p.success} bg={p.successSoft} size="xs" />} />
          </View>
        ))}
      </Card>

      <Banner tone="sim" icon="flask" title="What this prototype actually does" body="Data is saved with AsyncStorage (browser storage on web) on this device only; nothing is sent to a server. Encryption at rest (e.g. an encrypted SQLite database with keys in the OS keystore) and end-to-end encrypted caregiver sharing are proposed for production, not implemented here." />

      <Button
        label="Export my data (JSON)"
        icon="database"
        kind="secondary"
        onPress={() =>
          overlay.sheet(
            <View style={{ gap: 10 }}>
              <Txt size={18} weight="extrabold">
                Data export
              </Txt>
              <Txt size={12.5} muted>
                {Math.round(json.length / 1024)} KB · generated on this device
              </Txt>
              <Txt size={11} style={{ fontFamily: 'monospace' }}>
                {json.slice(0, 900)}…
              </Txt>
            </View>,
          )
        }
      />
      <Button
        label="Delete all data on this device"
        icon="trash"
        kind="ghost"
        onPress={() =>
          overlay.sheet(
            <View style={{ gap: 12 }}>
              <Txt size={19} weight="extrabold">
                Delete everything?
              </Txt>
              <Txt size={14}>This removes people, memories, history and settings from this phone. In the demo it restores the initial fictional data.</Txt>
              <Button
                label="Delete and restore demo data"
                kind="danger"
                onPress={() => {
                  s.reset();
                  overlay.sheet(null);
                  overlay.toast('Local data deleted · demo data restored', 'warning');
                }}
              />
              <Button label="Cancel" kind="secondary" onPress={() => overlay.sheet(null)} />
            </View>,
          )
        }
      />
    </Screen>
  );
}
