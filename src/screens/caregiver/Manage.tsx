import * as ImagePicker from 'expo-image-picker';
import { useState } from 'react';
import { Linking, Platform, Pressable, View } from 'react-native';
import QRCode from 'react-native-qrcode-svg';
import { Avatar } from '@/components/Avatar';
import { Icon } from '@/components/Icon';
import { Scene } from '@/components/Scene';
import { Badge, Banner, Button, Card, Chip, Divider, Field, ListRow, Row, SectionTitle, SimBadge, Toggle, Txt } from '@/components/ui';
import { patient, ROOMS } from '@/data/seed';
import { Screen, useNav, useOverlay, type ScreenProps } from '@/nav/Phone';
import { uid, useStore } from '@/store/useStore';
import type { AlertType, AvatarSpec, MemoryEntry, ObjectItem, Permission, Person, Supervisor } from '@/store/types';
import { usePalette, useNow } from '@/theme';
import { ago, fmtTime } from '@/utils/time';
import { DeviceCard } from '../patient/Settings';
import { Gate, PERM_LABEL, useSupervisor } from './common';

async function pickImage(): Promise<string | undefined> {
  const r = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], quality: 0.5, allowsEditing: true, aspect: [1, 1], base64: Platform.OS === 'web' });
  if (r.canceled || !r.assets?.[0]) return undefined;
  const a = r.assets[0];
  return a.base64 ? `data:${a.mimeType ?? 'image/jpeg'};base64,${a.base64}` : a.uri;
}

const AVATAR_PRESETS: AvatarSpec[] = [
  { skin: '#D4A37F', hair: '#2E2420', style: 'hijab', shirt: '#2F7FB5' },
  { skin: '#C99368', hair: '#1F1A17', style: 'short', shirt: '#5E8C61', beard: true },
  { skin: '#E0B48F', hair: '#5A3A28', style: 'long', shirt: '#B8613E' },
  { skin: '#B98760', hair: '#8D8A86', style: 'bald-beard', shirt: '#6B5BB5', glasses: true },
  { skin: '#BF8B66', hair: '#3A3330', style: 'cap', shirt: '#E0A100' },
];

export function CgPeople() {
  const p = usePalette();
  const nav = useNav();
  const people = useStore((s) => s.people);
  const recAll = useStore((s) => s.recognition);
  const rec = recAll.filter((r) => r.kind === 'face');
  const now = useNow(10000);
  return (
    <Screen title="Familiar people" right={<Button label="Add" icon="userPlus" size="sm" onPress={() => nav.push('cg_personEdit', {})} />}>
      <Gate perm="people">
        {people.map((x) => (
          <Card key={x.id} onPress={() => nav.push('cg_personEdit', { id: x.id })}>
            <ListRow avatar={<Avatar spec={x.avatar} photoUri={x.photoUri} size={46} />} title={`${x.name} · ${x.relationship}`} subtitle={x.context} right={x.recognizable ? <Badge label="In face gallery" fg={p.accent} bg={p.accentSoft} size="xs" /> : undefined} />
          </Card>
        ))}
        <SectionTitle title="Recognition history" />
        <Card style={{ gap: 0 }}>
          {[...rec].reverse().slice(0, 8).map((r, i) => (
            <View key={r.id}>
              {i > 0 && <Divider />}
              <ListRow icon="face" iconColor={r.result === 'match' ? p.accent : p.warning} iconBg={r.result === 'match' ? p.accentSoft : p.warningSoft} title={r.label} subtitle={`${fmtTime(r.t)} · ${ago(r.t, now)} · ${Math.round(r.confidence * 100)}% (simulated)`} />
            </View>
          ))}
        </Card>
      </Gate>
    </Screen>
  );
}

export function CgPersonEdit({ params }: ScreenProps) {
  const nav = useNav();
  const overlay = useOverlay();
  const existing = useStore((s) => s.people.find((x) => x.id === params.id));
  const upsert = useStore((s) => s.upsertPerson);
  const del = useStore((s) => s.deletePerson);
  const say = useStore((s) => s.say);
  const [x, setX] = useState<Person>(
    existing ?? { id: uid('person'), name: '', relationship: '', avatar: AVATAR_PRESETS[0], phone: '+1 555 0199', context: '', memories: [], voiceMessage: '', favorite: false, recognizable: true, confidence: 0.9 },
  );
  const [mem, setMem] = useState('');
  const [err, setErr] = useState<string | undefined>();
  return (
    <Screen title={existing ? `Edit ${existing.name}` : 'Add a person'}>
      <Row gap={14}>
        <Avatar spec={x.avatar} photoUri={x.photoUri} size={84} />
        <View style={{ flex: 1, gap: 8 }}>
          <Button
            label={x.photoUri ? 'Change photo' : 'Upload photo'}
            icon="imagePlus"
            kind="secondary"
            size="sm"
            onPress={async () => {
              const uri = await pickImage();
              if (uri) setX({ ...x, photoUri: uri });
            }}
          />
          {x.photoUri ? <Button label="Use illustration instead" kind="ghost" size="sm" onPress={() => setX({ ...x, photoUri: undefined })} /> : null}
        </View>
      </Row>
      <Row gap={8} wrap>
        {AVATAR_PRESETS.map((a, i) => (
          <Pressable key={i} accessibilityRole="button" accessibilityLabel={`Illustration ${i + 1}`} onPress={() => setX({ ...x, avatar: a, photoUri: undefined })}>
            <Avatar spec={a} size={44} ring={x.avatar === a ? '#139E98' : undefined} />
          </Pressable>
        ))}
      </Row>
      <Txt size={11.5} faint>
        Photos stay on this phone. In the demo we use illustrations — never real people.
      </Txt>
      <Field label="Name" value={x.name} onChange={(v) => { setX({ ...x, name: v }); setErr(undefined); }} error={err} />
      <Field label="Relationship to Ahmed" value={x.relationship} onChange={(v) => setX({ ...x, relationship: v })} placeholder="e.g. grandson, neighbour" />
      <Field label="Context Ahmed hears when recognized" value={x.context} onChange={(v) => setX({ ...x, context: v })} multiline placeholder="He visited you on Friday…" />
      <Field label="Phone (fictional in demo)" value={x.phone} onChange={(v) => setX({ ...x, phone: v })} keyboard="phone-pad" />
      <Txt size={13} weight="bold" muted>
        Memorable events
      </Txt>
      {x.memories.map((m, i) => (
        <Row key={i} gap={8}>
          <Icon name="heart" size={14} color="#139E98" />
          <Txt size={14} style={{ flex: 1 }}>
            {m}
          </Txt>
          <Button label="✕" kind="ghost" size="sm" onPress={() => setX({ ...x, memories: x.memories.filter((_, j) => j !== i) })} />
        </Row>
      ))}
      <Row gap={8}>
        <View style={{ flex: 1 }}>
          <Field label="Add a memory" value={mem} onChange={setMem} />
        </View>
        <Button label="Add" size="sm" onPress={() => { if (mem.trim()) { setX({ ...x, memories: [...x.memories, mem.trim()] }); setMem(''); } }} style={{ marginTop: 20 }} />
      </Row>
      <Field label="Voice message (played via text-to-speech in the demo)" value={x.voiceMessage ?? ''} onChange={(v) => setX({ ...x, voiceMessage: v })} multiline />
      {x.voiceMessage ? <Button label="Preview voice message" icon="play" kind="soft" size="sm" onPress={() => say(x.voiceMessage!)} /> : null}
      <Toggle label="Include in face recognition gallery" sub="Glasses may name this person when confidence ≥ 80% (simulated)" value={x.recognizable} onChange={(v) => setX({ ...x, recognizable: v })} />
      <Button
        label="Save person"
        icon="check"
        onPress={() => {
          if (!x.name.trim()) return setErr('Name is required');
          upsert({ ...x, name: x.name.trim(), relationship: x.relationship || 'friend', context: x.context || `This is ${x.name.trim()}.` });
          overlay.toast(`${x.name} saved to Ahmed’s phone`);
          nav.back();
        }}
      />
      {existing && <Button label="Remove person" kind="ghost" icon="trash" onPress={() => { del(x.id); nav.back(); }} />}
    </Screen>
  );
}

export function CgMemories() {
  const nav = useNav();
  const memories = useStore((s) => s.memories);
  return (
    <Screen title="Memory Book" right={<Button label="Add" icon="plus" size="sm" onPress={() => nav.push('cg_memoryEdit', {})} />}>
      <Gate perm="people">
        {memories.map((m) => (
          <Card key={m.id} padded={false} style={{ overflow: 'hidden' }} onPress={() => nav.push('cg_memoryEdit', { id: m.id })}>
            <Scene kind={m.scene} height={90} style={{ borderRadius: 0 }} />
            <View style={{ padding: 12 }}>
              <Txt size={15} weight="bold">
                {m.title}
              </Txt>
              <Txt size={12} muted>
                {m.date} · {m.kind}
                {m.voice ? ' · voice message' : ''}
              </Txt>
            </View>
          </Card>
        ))}
      </Gate>
    </Screen>
  );
}

const SCENES = ['wedding', 'sea', 'beach', 'park', 'train', 'dinner', 'home', 'mosque'];

export function CgMemoryEdit({ params }: ScreenProps) {
  const nav = useNav();
  const overlay = useOverlay();
  const existing = useStore((s) => s.memories.find((m) => m.id === params.id));
  const people = useStore((s) => s.people);
  const upsert = useStore((s) => s.upsertMemory);
  const del = useStore((s) => s.deleteMemory);
  const [m, setM] = useState<MemoryEntry>(existing ?? { id: uid('mem'), kind: 'event', title: '', date: '', story: '', scene: 'dinner', personIds: [] });
  const [err, setErr] = useState<string | undefined>();
  return (
    <Screen title={existing ? 'Edit memory' : 'New memory'}>
      <Scene kind={m.scene} height={120} />
      <Row wrap gap={6}>
        {SCENES.map((s) => (
          <Chip key={s} label={s} active={m.scene === s} onPress={() => setM({ ...m, scene: s })} />
        ))}
      </Row>
      <Row wrap gap={6}>
        {(['event', 'person', 'place', 'story', 'childhood'] as const).map((k) => (
          <Chip key={k} label={k} active={m.kind === k} onPress={() => setM({ ...m, kind: k })} />
        ))}
      </Row>
      <Field label="Title" value={m.title} onChange={(v) => { setM({ ...m, title: v }); setErr(undefined); }} error={err} />
      <Field label="When" value={m.date} onChange={(v) => setM({ ...m, date: v })} placeholder="Summer 1990" />
      <Field label="Story" value={m.story} onChange={(v) => setM({ ...m, story: v })} multiline />
      <Txt size={13} weight="bold" muted>
        People in this memory
      </Txt>
      <Row wrap gap={6}>
        {people.map((pp) => (
          <Chip key={pp.id} label={pp.name} active={m.personIds.includes(pp.id)} onPress={() => setM({ ...m, personIds: m.personIds.includes(pp.id) ? m.personIds.filter((x) => x !== pp.id) : [...m.personIds, pp.id] })} />
        ))}
      </Row>
      <Field label="Family voice note (text-to-speech in demo)" value={m.voice ?? ''} onChange={(v) => setM({ ...m, voice: v })} multiline />
      <Button
        label="Save memory"
        icon="check"
        onPress={() => {
          if (!m.title.trim()) return setErr('Title is required');
          upsert({ ...m, voice: m.voice || undefined });
          overlay.toast('Memory added to Ahmed’s Memory Book');
          nav.back();
        }}
      />
      {existing && <Button label="Delete memory" kind="ghost" icon="trash" onPress={() => { del(m.id); nav.back(); }} />}
    </Screen>
  );
}

export function CgObjects() {
  const nav = useNav();
  const objects = useStore((s) => s.objects);
  const now = useNow(10000);
  return (
    <Screen title="Important objects" right={<Button label="Add" icon="plus" size="sm" onPress={() => nav.push('cg_objectEdit', {})} />}>
      {objects.map((o) => (
        <Card key={o.id} onPress={() => nav.push('cg_objectEdit', { id: o.id })}>
          <ListRow icon={o.icon} title={o.name} subtitle={`Last seen: ${o.room}, ${o.spot} · ${ago(o.lastSeen, now)}\nUsually: ${o.usualRoom}, ${o.usualSpot}`} />
        </Card>
      ))}
    </Screen>
  );
}

const OBJ_ICONS = ['key', 'phone', 'wallet', 'pill', 'water', 'glasses', 'book', 'watch'];

export function CgObjectEdit({ params }: ScreenProps) {
  const nav = useNav();
  const overlay = useOverlay();
  const now = useStore((s) => s.now);
  const existing = useStore((s) => s.objects.find((o) => o.id === params.id));
  const upsert = useStore((s) => s.upsertObject);
  const del = useStore((s) => s.deleteObject);
  const [o, setO] = useState<ObjectItem>(existing ?? { id: uid('obj'), name: '', icon: 'key', room: 'Entrance', spot: '', lastSeen: now(), usualRoom: 'Entrance', usualSpot: '', confidence: 0.9 });
  const [err, setErr] = useState<string | undefined>();
  return (
    <Screen title={existing ? `Edit ${existing.name}` : 'New object'}>
      <Field label="Object name" value={o.name} onChange={(v) => { setO({ ...o, name: v }); setErr(undefined); }} error={err} />
      <Row wrap gap={6}>
        {OBJ_ICONS.map((i) => (
          <Chip key={i} label={i} icon={i} active={o.icon === i} onPress={() => setO({ ...o, icon: i })} />
        ))}
      </Row>
      <Txt size={13} weight="bold" muted>
        Usual room
      </Txt>
      <Row wrap gap={6}>
        {ROOMS.map((r) => (
          <Chip key={r} label={r} active={o.usualRoom === r} onPress={() => setO({ ...o, usualRoom: r, room: existing ? o.room : r })} />
        ))}
      </Row>
      <Field label="Usual spot" value={o.usualSpot} onChange={(v) => setO({ ...o, usualSpot: v, spot: existing ? o.spot : v })} placeholder="on the hook by the door" />
      {existing && (
        <Card>
          <Txt size={13} muted>
            Last seen by glasses: {o.room}, {o.spot}
          </Txt>
          <Button label="Reset last-seen to usual place" kind="ghost" size="sm" onPress={() => setO({ ...o, room: o.usualRoom, spot: o.usualSpot, lastSeen: now() })} />
        </Card>
      )}
      <Button
        label="Save object"
        icon="check"
        onPress={() => {
          if (!o.name.trim()) return setErr('Name is required');
          upsert({ ...o, spot: o.spot || o.usualSpot || 'in its usual place' });
          overlay.toast('Object saved');
          nav.back();
        }}
      />
      {existing && <Button label="Delete object" kind="ghost" icon="trash" onPress={() => { del(o.id); nav.back(); }} />}
    </Screen>
  );
}

export function CgDevices() {
  const devices = useStore((s) => s.devices);
  return (
    <Screen title="Devices" subtitle="Connected wearables (simulated)">
      <Gate perm="devices">
        {devices.map((d) => (
          <DeviceCard key={d.id} d={d} controls />
        ))}
      </Gate>
    </Screen>
  );
}

const ALL_PERMS: Permission[] = ['location', 'health', 'reminders', 'emergency', 'people', 'devices'];
const NOTIFY_TYPES: [AlertType, string][] = [
  ['sos', 'SOS'],
  ['geofence', 'Safe-zone exit'],
  ['offroute', 'Off route'],
  ['med_unconfirmed', 'Unconfirmed medication'],
  ['help_request', 'Help request'],
  ['hr_high', 'Heart-rate limits'],
  ['bp_high', 'BP limits'],
  ['device_disconnected', 'Device disconnected'],
  ['battery_low', 'Low battery'],
  ['inactivity', 'Inactivity'],
];

export function CgSupervisors() {
  const p = usePalette();
  const nav = useNav();
  const supervisors = useStore((s) => s.supervisors);
  return (
    <Screen title="Supervisors" right={<Button label="Invite" icon="userPlus" size="sm" onPress={() => nav.push('cg_supervisorEdit', {})} />}>
      <Banner tone="info" icon="shield" title="Explicit, revocable access" body="Each caregiver sees only what Ahmed (or his primary caregiver) has shared. Pairing is simulated locally on this device." />
      {supervisors.map((s) => (
        <Card key={s.id} onPress={() => nav.push('cg_supervisorEdit', { id: s.id })} style={{ gap: 8 }}>
          <Row gap={10}>
            <Avatar spec={useStore.getState().people.find((x) => x.id === s.personId)?.avatar} size={42} />
            <View style={{ flex: 1 }}>
              <Txt size={15} weight="bold">
                {s.name}
              </Txt>
              <Txt size={12} muted>
                {s.relationship} · {s.role === 'primary' ? 'Primary · full access' : s.role === 'secondary' ? 'Secondary' : 'Viewer'}
              </Txt>
            </View>
            {s.status === 'invited' ? <Badge label="Invited" fg={p.warning} bg={p.warningSoft} /> : <Badge label="Active" fg={p.success} bg={p.successSoft} />}
          </Row>
          <Row wrap gap={5}>
            {(s.role === 'primary' ? ALL_PERMS : s.permissions).map((perm) => (
              <Badge key={perm} label={PERM_LABEL[perm]} fg={p.textMuted} bg={p.surface2} size="xs" />
            ))}
          </Row>
        </Card>
      ))}
    </Screen>
  );
}

export function CgSupervisorEdit({ params }: ScreenProps) {
  const p = usePalette();
  const nav = useNav();
  const overlay = useOverlay();
  const me = useSupervisor();
  const existing = useStore((s) => s.supervisors.find((x) => x.id === params.id));
  const upsert = useStore((s) => s.upsertSupervisor);
  const remove = useStore((s) => s.removeSupervisor);
  const [s, setS] = useState<Supervisor>(existing ?? { id: uid('sup'), name: '', relationship: '', role: 'viewer', permissions: ['emergency'], notify: ['sos'], status: 'invited', phone: '' });
  const [err, setErr] = useState<string | undefined>();
  const canEdit = me?.role === 'primary';
  const notify = s.notify === 'all' ? NOTIFY_TYPES.map((x) => x[0]) : s.notify;
  return (
    <Screen title={existing ? s.name : 'Invite a caregiver'}>
      {!canEdit && <Banner tone="info" icon="lock" title="Read only" body="Only the primary caregiver can change roles and permissions." />}
      <Field label="Name" value={s.name} onChange={(v) => { setS({ ...s, name: v }); setErr(undefined); }} error={err} />
      <Field label="Relationship" value={s.relationship} onChange={(v) => setS({ ...s, relationship: v })} />
      <Field label="Phone (fictional)" value={s.phone} onChange={(v) => setS({ ...s, phone: v })} keyboard="phone-pad" />
      <Txt size={13} weight="bold" muted>
        Role
      </Txt>
      <Row gap={6}>
        {(['primary', 'secondary', 'viewer'] as const).map((r) => (
          <Chip key={r} label={r} active={s.role === r} onPress={() => canEdit && setS({ ...s, role: r })} />
        ))}
      </Row>
      <SectionTitle title="Can see" />
      <Card style={{ gap: 0 }}>
        {ALL_PERMS.map((perm) => (
          <Toggle key={perm} label={PERM_LABEL[perm]} value={s.role === 'primary' || s.permissions.includes(perm)} onChange={(v) => canEdit && s.role !== 'primary' && setS({ ...s, permissions: v ? [...s.permissions, perm] : s.permissions.filter((x) => x !== perm) })} />
        ))}
      </Card>
      <SectionTitle title="Notify about" />
      <Row wrap gap={6}>
        {NOTIFY_TYPES.map(([t, label]) => (
          <Chip key={t} label={label} active={notify.includes(t)} onPress={() => canEdit && setS({ ...s, notify: notify.includes(t) ? notify.filter((x) => x !== t) : [...notify, t] })} />
        ))}
      </Row>
      <Txt size={11.5} faint>
        Alerts are only delivered for types the caregiver also has permission to see. The primary caregiver always receives every alert.
      </Txt>
      {canEdit && (
        <Button
          label={existing ? 'Save changes' : 'Create invitation'}
          icon="check"
          onPress={() => {
            if (!s.name.trim()) return setErr('Name is required');
            upsert({ ...s, name: s.name.trim(), relationship: s.relationship || 'Family', status: existing ? s.status : 'active' });
            overlay.toast(existing ? 'Permissions updated' : `${s.name} added (pairing simulated locally)`);
            nav.back();
          }}
        />
      )}
      {canEdit && existing && existing.role !== 'primary' && (
        <Button
          label="Revoke access"
          kind="ghost"
          icon="trash"
          onPress={() => {
            remove(existing.id);
            overlay.toast(`Access revoked for ${existing.name}`, 'warning');
            nav.back();
          }}
        />
      )}
      {void p}
    </Screen>
  );
}

export function CgEmergencyProfile() {
  const p = usePalette();
  const ep = useStore((s) => s.emergencyProfile);
  const set = useStore((s) => s.setEmergencyProfile);
  const medsAll = useStore((s) => s.meds);
  const meds = medsAll.filter((m) => m.active);
  const contact = useStore((s) => s.people.find((x) => x.id === s.emergencyProfile.contactId));
  const overlay = useOverlay();
  const lines = [
    'DHIKRA EMERGENCY PROFILE (DEMO)',
    `Name: ${patient.name}, ${patient.age}`,
    ep.showCondition ? `Note: ${ep.conditionNote}` : '',
    ep.showMeds ? `Medication: ${meds.map((m) => `${m.name} ${m.dose}`).join('; ')}` : '',
    ep.showAllergies ? `Allergies: ${ep.allergies}` : '',
    ep.showAddress ? `Address: ${patient.homeAddress}` : '',
    `Emergency contact: ${contact?.name} (${contact?.relationship}) ${contact?.phone}`,
  ].filter(Boolean);
  return (
    <Screen title="Emergency profile" subtitle="QR / NFC card for first responders">
      <Banner tone="sim" icon="flask" title="Prototype only" body="This QR encodes plain text for demonstration. It is not production-grade secure access — a real version would use a signed, expiring link with access logging." />
      <Card style={{ alignItems: 'center', gap: 12 }}>
        <View style={{ padding: 12, backgroundColor: '#fff', borderRadius: 16 }}>
          <QRCode value={lines.join('\n')} size={170} color="#0E2530" backgroundColor="#FFFFFF" />
        </View>
        <Txt size={12} muted center>
          Scan with any phone camera to read the card below
        </Txt>
      </Card>
      <Card style={{ gap: 6 }}>
        <Txt size={13} weight="bold" color={p.danger}>
          WHAT A RESPONDER SEES
        </Txt>
        {lines.slice(1).map((l) => (
          <Txt key={l} size={14}>
            {l}
          </Txt>
        ))}
        {contact && <Button label={`Call ${contact.name}`} icon="call" kind="danger" size="sm" onPress={() => Linking.openURL(`tel:${contact.phone.replace(/\s/g, '')}`).catch(() => overlay.toast('Calling is simulated here', 'info'))} />}
      </Card>
      <SectionTitle title="Shared fields" />
      <Card style={{ gap: 0 }}>
        <Toggle label="Condition note" value={ep.showCondition} onChange={(v) => set({ showCondition: v })} />
        <Toggle label="Essential medication" value={ep.showMeds} onChange={(v) => set({ showMeds: v })} />
        <Toggle label="Allergies" value={ep.showAllergies} onChange={(v) => set({ showAllergies: v })} />
        <Toggle label="Home address" sub="Off by default to protect privacy" value={ep.showAddress} onChange={(v) => set({ showAddress: v })} />
      </Card>
      <Field label="Allergies" value={ep.allergies} onChange={(v) => set({ allergies: v })} />
      <Button label="Write to NFC tag (simulated)" icon="nfc" kind="secondary" onPress={() => overlay.toast('NFC write simulated — tag would hold the same card', 'info')} />
      <Row style={{ justifyContent: 'center' }}>
        <SimBadge label="Fictional data" />
      </Row>
    </Screen>
  );
}
