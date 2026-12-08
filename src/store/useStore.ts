import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import * as seed from '@/data/seed';
import { MIN } from '@/data/seed';
import { buildSteps, computeRoute, dist, nearestStreetPoint, pathLength, pointAt, walkMinutes } from '@/sim/geo';
import { fmtTime } from '@/utils/time';
import type {
  Alert,
  AlertType,
  BPReading,
  CallState,
  ChatMsg,
  Device,
  DeviceId,
  EmergencyProfile,
  EmergencyState,
  InView,
  Lang,
  MemoryEntry,
  Medication,
  NavRequest,
  NavState,
  ObjectItem,
  PatientPrompt,
  Permission,
  Person,
  Place,
  Pt,
  Reading,
  RecognitionLog,
  Reminder,
  ReminderLog,
  ReminderStatus,
  SafeZone,
  Settings,
  Severity,
  Supervisor,
  Thresholds,
  TimelineEvent,
  Utterance,
} from './types';

export const STORE_VERSION = 3;

let idc = 0;
export const uid = (p = 'id') => `${p}_${Date.now().toString(36)}_${(idc++).toString(36)}`;

export type DemoLog = { id: string; t: number; text: string };

export type State = {
  clock: { simBase: number; realAnchor: number };
  settings: Settings;
  caregiverPin: string;
  people: Person[];
  objects: ObjectItem[];
  places: Place[];
  zones: SafeZone[];
  meds: Medication[];
  reminders: Reminder[];
  reminderLog: ReminderLog[];
  snoozes: Record<string, number>;
  dueReminder: string | null;
  hr: Reading[];
  bp: BPReading[];
  lastAutoReading: number;
  thresholds: Thresholds;
  alerts: Alert[];
  timeline: TimelineEvent[];
  devices: Device[];
  supervisors: Supervisor[];
  activeSupervisorId: string;
  memories: MemoryEntry[];
  recognition: RecognitionLog[];
  utterances: Utterance[];
  chat: ChatMsg[];
  nav: NavState;
  pos: Pt;
  posT: number;
  sharedPos: Pt;
  sharedT: number;
  trail: { x: number; y: number; t: number }[];
  outsideZone: boolean;
  offRouteAt: number;
  inView: InView;
  inViewRoom: string;
  patientPrompt: PatientPrompt;
  patientNav: NavRequest;
  caregiverNav: NavRequest;
  emergency: EmergencyState;
  call: CallState;
  locationSharing: boolean;
  emergencyProfile: EmergencyProfile;
  week: ReturnType<typeof seed.seedWeek>;
  demoLog: DemoLog[];
  lastSeenAlertCount: number;
};

export type Actions = {
  now: () => number;
  reset: () => void;
  setSettings: (p: Partial<Settings>) => void;
  setLang: (l: Lang) => void;
  jumpTime: (minutes: number) => void;
  setTimeOfDay: (h: number, m: number) => void;
  log: (text: string) => void;
  say: (text: string) => void;
  timelineAdd: (kind: string, title: string, icon: string, detail?: string) => void;
  raise: (type: AlertType, severity: Severity, title: string, description: string, opts?: { pos?: Pt; dedupeMin?: number }) => Alert | null;
  ackAlert: (id: string) => void;
  resolveAlert: (id: string) => void;
  resolveAll: () => void;
  markAlertsSeen: () => void;
  // recognition
  setInView: (v: InView) => void;
  scanFace: () => RecognitionLog | { error: string };
  identifyObject: () => RecognitionLog | { error: string };
  findObject: (id: string) => string;
  // reminders
  reminderStatus: (r: Reminder) => ReminderStatus;
  triggerReminder: (id: string) => void;
  confirmReminder: (id?: string) => void;
  snoozeReminder: (id?: string) => void;
  reminderHelp: (id?: string) => void;
  markMissed: (id: string) => void;
  upsertReminder: (r: Reminder) => void;
  deleteReminder: (id: string) => void;
  // meds
  upsertMed: (m: Medication) => void;
  deleteMed: (id: string) => void;
  // location / nav
  setPos: (p: Pt, opts?: { fromNav?: boolean }) => void;
  teleport: (p: Pt, label: string) => void;
  startNav: (placeId: string) => { ok: boolean; reason?: string };
  startWander: (target: Pt) => void;
  stopNav: (reason?: string) => void;
  goOffRoute: () => void;
  reroute: () => void;
  tick: (dtMs: number) => void;
  setLocationSharing: (on: boolean) => void;
  // places & zones
  upsertPlace: (p: Place) => void;
  deletePlace: (id: string) => void;
  upsertZone: (z: SafeZone) => void;
  deleteZone: (id: string) => void;
  // health
  addHR: (v: number, label?: string) => void;
  addBP: (sys: number, dia: number) => void;
  setThresholds: (t: Partial<Thresholds>) => void;
  // devices
  setDevice: (id: DeviceId, p: Partial<Device>) => void;
  setConnected: (id: DeviceId, on: boolean) => void;
  setBattery: (id: DeviceId, pct: number) => void;
  setGps: (on: boolean) => void;
  // emergency
  triggerSOS: (source: EmergencyState['source']) => void;
  respondSOS: (by: string) => void;
  patientCancelSOS: () => void;
  resolveSOS: () => void;
  inactivity: () => void;
  // comfort & calls
  openComfort: () => void;
  startCall: (personId: string, video?: boolean, direction?: 'in' | 'out') => void;
  answerCall: () => void;
  endCall: () => void;
  // people / memories / objects
  upsertPerson: (p: Person) => void;
  deletePerson: (id: string) => void;
  toggleFavorite: (id: string) => void;
  upsertMemory: (m: MemoryEntry) => void;
  deleteMemory: (id: string) => void;
  upsertObject: (o: ObjectItem) => void;
  deleteObject: (id: string) => void;
  // supervisors
  upsertSupervisor: (s: Supervisor) => void;
  removeSupervisor: (id: string) => void;
  togglePermission: (id: string, p: Permission) => void;
  setActiveSupervisor: (id: string) => void;
  // assistant
  pushChat: (m: Omit<ChatMsg, 'id' | 't'>) => void;
  clearChat: () => void;
  // navigation requests
  requestPatientNav: (screen: string, params?: Record<string, unknown>) => void;
  requestCaregiverNav: (screen: string, params?: Record<string, unknown>) => void;
  setPatientPrompt: (p: PatientPrompt) => void;
  setEmergencyProfile: (p: Partial<EmergencyProfile>) => void;
  setPin: (pin: string) => void;
};

const navIdle: NavState = { active: false, mode: 'guided', path: [], total: 0, progress: 0, steps: [], spokenSteps: [], status: 'idle', startedAt: 0 };

export function initialState(): State {
  const h = seed.seedHealth();
  return {
    clock: { simBase: seed.SIM_BASE, realAnchor: Date.now() },
    settings: { lang: 'en', theme: 'light', textScale: 1, voice: true, voiceRate: 0.92, highContrast: false, demoSpeed: 14 },
    caregiverPin: '1234',
    people: seed.seedPeople,
    objects: seed.seedObjects,
    places: seed.seedPlaces,
    zones: seed.seedZones,
    meds: seed.seedMeds,
    reminders: seed.seedReminders,
    reminderLog: seed.seedReminderLog,
    snoozes: {},
    dueReminder: null,
    hr: h.hr,
    bp: h.bp,
    lastAutoReading: seed.SIM_BASE - 6 * MIN,
    thresholds: seed.seedThresholds,
    alerts: seed.seedAlerts,
    timeline: seed.seedTimeline,
    devices: seed.seedDevices,
    supervisors: seed.seedSupervisors,
    activeSupervisorId: 'sup_amina',
    memories: seed.seedMemories,
    recognition: seed.seedRecognition,
    utterances: [],
    chat: [],
    nav: navIdle,
    pos: seed.startPos,
    posT: seed.SIM_BASE - 1 * MIN,
    sharedPos: seed.startPos,
    sharedT: seed.SIM_BASE - 1 * MIN,
    trail: [
      { x: 300, y: 650, t: seed.at(10, 10) },
      { x: 450, y: 650, t: seed.at(10, 13) },
      { x: 450, y: 525, t: seed.at(10, 15) },
      { x: 450, y: 650, t: seed.at(10, 47) },
      { x: 300, y: 650, t: seed.at(10, 50) },
    ],
    outsideZone: false,
    offRouteAt: 0,
    inView: { kind: 'person', id: 'amina' },
    inViewRoom: 'Living room',
    patientPrompt: null,
    patientNav: null,
    caregiverNav: null,
    emergency: { active: false },
    call: { active: false },
    locationSharing: true,
    emergencyProfile: seed.seedEmergencyProfile,
    week: seed.seedWeek(),
    demoLog: [],
    lastSeenAlertCount: 0,
  };
}

const PERM_FOR: Partial<Record<AlertType, Permission>> = {
  sos: 'emergency',
  help_request: 'emergency',
  geofence: 'location',
  offroute: 'location',
  inactivity: 'location',
  gps_unavailable: 'location',
  hr_high: 'health',
  hr_low: 'health',
  bp_high: 'health',
  bp_low: 'health',
  reading_outdated: 'health',
  med_unconfirmed: 'reminders',
  device_disconnected: 'devices',
  battery_low: 'devices',
  comfort: 'emergency',
  unknown_face: 'people',
};

export const todayKey = (r: Reminder) => `${r.id}@${r.time}`;

export function scheduledAt(s: Pick<State, 'clock'>, time: string, nowMs: number) {
  const [h, m] = time.split(':').map(Number);
  const d = new Date(nowMs);
  return Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m, 0);
}

export function isToday(r: Reminder, nowMs: number) {
  const dow = new Date(nowMs).getUTCDay();
  return r.active && (r.days.length === 0 || r.days.includes(dow));
}

export const useStore = create<State & Actions>()(
  persist(
    (set, get) => {
      const now = () => {
        const c = get().clock;
        return c.simBase + (Date.now() - c.realAnchor);
      };
      const nowFrom = (c: State['clock']) => c.simBase + (Date.now() - c.realAnchor);

      const findLog = (s: State, r: Reminder, t: number) => {
        const sched = scheduledAt(s, r.time, t);
        return s.reminderLog.filter((l) => l.reminderId === r.id && l.scheduled === sched);
      };

      const statusOf = (s: State, r: Reminder): ReminderStatus => {
        const t = nowFrom(s.clock);
        const logs = findLog(s, r, t);
        if (logs.some((l) => l.action === 'confirmed')) return 'confirmed';
        if (logs.some((l) => l.action === 'help')) return 'help';
        if (logs.some((l) => l.action === 'missed')) return 'missed';
        const sz = s.snoozes[todayKey(r)];
        if (sz && sz > t) return 'snoozed';
        if (s.dueReminder === r.id) return 'due';
        const sched = scheduledAt(s, r.time, t);
        if (sched <= t) {
          if (t - sched < 30 * MIN || logs.some((l) => l.action === 'due')) return 'due';
          return 'missed';
        }
        return 'upcoming';
      };

      const addLog = (r: Reminder, action: ReminderLog['action'], by: ReminderLog['by']) => {
        const t = now();
        set((s) => ({
          reminderLog: [
            ...s.reminderLog,
            { id: uid('log'), reminderId: r.id, title: r.title, type: r.type, scheduled: scheduledAt(s, r.time, t), action, t, by },
          ],
        }));
      };

      const resolveReminderId = (id?: string) => id ?? get().dueReminder ?? undefined;

      return {
        ...initialState(),
        now,

        reset: () => {
          const fresh = initialState();
          set({ ...fresh, settings: { ...fresh.settings, lang: get().settings.lang, theme: get().settings.theme } });
          get().log('Demo reset to initial data');
        },

        setSettings: (p) => set((s) => ({ settings: { ...s.settings, ...p } })),
        setLang: (lang) => set((s) => ({ settings: { ...s.settings, lang } })),

        jumpTime: (minutes) => {
          set((s) => ({ clock: { simBase: nowFrom(s.clock) + minutes * MIN, realAnchor: Date.now() } }));
          get().log(`Simulated clock moved ${minutes > 0 ? '+' : ''}${minutes} min → ${fmtTime(now())}`);
        },
        setTimeOfDay: (h, m) => {
          const t = now();
          const d = new Date(t);
          const target = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), h, m, 0);
          set({ clock: { simBase: target, realAnchor: Date.now() } });
          get().log(`Simulated clock set to ${fmtTime(target)}`);
        },

        log: (text) => set((s) => ({ demoLog: [{ id: uid('ev'), t: now(), text }, ...s.demoLog].slice(0, 40) })),

        say: (text) => {
          const ear = get().devices.find((d) => d.id === 'earpiece');
          const channel: Utterance['channel'] = ear?.connected ? 'earpiece' : 'phone';
          set((s) => ({ utterances: [...s.utterances, { id: uid('u'), text, t: now(), channel }].slice(-25) }));
        },

        timelineAdd: (kind, title, icon, detail) =>
          set((s) => ({ timeline: [...s.timeline, { id: uid('tl'), t: now(), kind, title, icon, detail }] })),

        raise: (type, severity, title, description, opts) => {
          const s = get();
          const t = now();
          const dedupe = (opts?.dedupeMin ?? 2) * MIN;
          if (s.alerts.some((a) => a.type === type && a.status !== 'resolved' && t - a.t < dedupe)) return null;
          const perm = PERM_FOR[type];
          const notified = s.supervisors
            .filter((sv) => sv.status === 'active')
            .filter((sv) => sv.role === 'primary' || ((sv.notify === 'all' || sv.notify.includes(type)) && (!perm || sv.permissions.includes(perm))))
            .map((sv) => sv.id);
          const pos = opts?.pos ?? (s.locationSharing || type === 'sos' ? { ...s.pos } : undefined);
          const a: Alert = { id: uid('al'), type, severity, title, description, t, pos, status: 'open', notified };
          set((st) => ({ alerts: [...st.alerts, a] }));
          get().log(`Alert raised → ${title}`);
          return a;
        },
        ackAlert: (id) => {
          const sv = get().supervisors.find((x) => x.id === get().activeSupervisorId);
          set((s) => ({ alerts: s.alerts.map((a) => (a.id === id && a.status === 'open' ? { ...a, status: 'acknowledged', ackBy: sv?.name ?? 'Caregiver', ackAt: now() } : a)) }));
        },
        resolveAlert: (id) => {
          const a = get().alerts.find((x) => x.id === id);
          const sv = get().supervisors.find((x) => x.id === get().activeSupervisorId);
          set((s) => ({ alerts: s.alerts.map((x) => (x.id === id ? { ...x, status: 'resolved', resolvedAt: now(), ackBy: x.ackBy ?? sv?.name } : x)) }));
          if (a?.type === 'sos' && get().emergency.active && get().emergency.id === id) get().resolveSOS();
        },
        resolveAll: () => {
          set((s) => ({ alerts: s.alerts.map((a) => (a.status === 'resolved' ? a : { ...a, status: 'resolved', resolvedAt: now(), ackBy: a.ackBy ?? 'Amina Benali' })) }));
          if (get().emergency.active) get().resolveSOS();
          get().log('All alerts resolved');
        },
        markAlertsSeen: () => set((s) => ({ lastSeenAlertCount: s.alerts.length })),

        // ───────────── Recognition (simulated) ─────────────
        setInView: (v) => {
          set({ inView: v });
          const s = get();
          const label = v.kind === 'person' ? s.people.find((p) => p.id === v.id)?.name : v.kind === 'object' ? s.objects.find((o) => o.id === v.id)?.name : v.kind;
          get().log(`Glasses camera now sees: ${label}`);
        },
        scanFace: () => {
          const s = get();
          const g = s.devices.find((d) => d.id === 'glasses')!;
          if (!g.connected) return { error: 'glasses' };
          const v = s.inView;
          const t = now();
          let rec: RecognitionLog;
          if (v.kind === 'person') {
            const p = s.people.find((x) => x.id === v.id);
            if (p && p.recognizable && p.confidence >= 0.8) {
              rec = { id: uid('rc'), t, kind: 'face', targetId: p.id, label: `${p.name} (${p.relationship})`, confidence: p.confidence, result: 'match' };
              get().say(`This is ${p.name}, your ${p.relationship}. ${p.context}`);
              get().timelineAdd('recognition', `Recognized ${p.name} (${p.relationship})`, 'face', `Glasses · ${Math.round(p.confidence * 100)}% match (simulated)`);
            } else {
              rec = { id: uid('rc'), t, kind: 'face', label: 'Uncertain match', confidence: p?.confidence ?? 0.6, result: 'uncertain' };
              get().say('I am not sure who this is. You can kindly ask their name.');
              get().timelineAdd('recognition', 'Face not confidently recognized', 'face', 'Below 80% confidence — no name given');
            }
          } else if (v.kind === 'unknown') {
            rec = { id: uid('rc'), t, kind: 'face', label: 'Unknown person', confidence: 0.38, result: 'unknown' };
            get().say('I do not recognize this person. You can kindly ask their name. If you feel unsure, I can call Amina.');
            get().timelineAdd('recognition', 'Unknown person in view', 'face', 'No match in the family gallery (simulated)');
          } else {
            rec = { id: uid('rc'), t, kind: 'face', label: 'No face in view', confidence: 0, result: 'unknown' };
            get().say('I cannot see a face right now. Try looking at the person.');
          }
          set((st) => ({ recognition: [...st.recognition, rec] }));
          get().log(`Face scan → ${rec.label} (${Math.round(rec.confidence * 100)}%)`);
          return rec;
        },
        identifyObject: () => {
          const s = get();
          const g = s.devices.find((d) => d.id === 'glasses')!;
          if (!g.connected) return { error: 'glasses' };
          const v = s.inView;
          const t = now();
          if (v.kind !== 'object') {
            get().say('I cannot see a familiar object right now.');
            const rec: RecognitionLog = { id: uid('rc'), t, kind: 'object', label: 'Nothing recognized', confidence: 0, result: 'unknown' };
            set((st) => ({ recognition: [...st.recognition, rec] }));
            return rec;
          }
          const o = s.objects.find((x) => x.id === v.id)!;
          set((st) => ({
            objects: st.objects.map((x) => (x.id === o.id ? { ...x, room: v.room, spot: v.spot, lastSeen: t } : x)),
          }));
          const rec: RecognitionLog = { id: uid('rc'), t, kind: 'object', targetId: o.id, label: o.name, confidence: o.confidence, result: 'match' };
          set((st) => ({ recognition: [...st.recognition, rec] }));
          get().say(`These are your ${o.name.toLowerCase()}. I will remember they are in the ${v.room.toLowerCase()}, ${v.spot}.`);
          get().timelineAdd('recognition', `${o.name} seen in ${v.room.toLowerCase()}`, 'key', `${v.spot} · glasses (simulated)`);
          get().log(`Object recognized → ${o.name} saved at ${v.room}, ${v.spot}`);
          return rec;
        },
        findObject: (id) => {
          const o = get().objects.find((x) => x.id === id);
          if (!o) return 'I do not know that object yet.';
          const text = `Your ${o.name.toLowerCase()} ${o.name.endsWith('s') ? 'are' : 'is'} in the ${o.room.toLowerCase()}, ${o.spot}. I saw ${o.name.endsWith('s') ? 'them' : 'it'} there at ${fmtTime(o.lastSeen)}.`;
          get().say(text);
          return text;
        },

        // ───────────── Reminders ─────────────
        reminderStatus: (r) => statusOf(get(), r),
        triggerReminder: (id) => {
          const r = get().reminders.find((x) => x.id === id);
          if (!r) return;
          set((s) => {
            const sn = { ...s.snoozes };
            delete sn[todayKey(r)];
            return { dueReminder: id, snoozes: sn };
          });
          addLog(r, 'due', 'system');
          get().say(r.prompt);
          get().requestPatientNav('home');
          get().log(`Reminder due → ${r.title}`);
        },
        confirmReminder: (rid) => {
          const id = resolveReminderId(rid);
          const r = get().reminders.find((x) => x.id === id);
          if (!r) return;
          addLog(r, 'confirmed', 'patient');
          set((s) => ({ dueReminder: s.dueReminder === id ? null : s.dueReminder }));
          get().say(r.type === 'medication' ? 'Thank you. I have noted it. Well done.' : 'Thank you, well done.');
          get().timelineAdd(r.type, `${r.title} confirmed`, r.type === 'medication' ? 'pill' : 'check', r.type === 'medication' ? 'Self-reported by Ahmed (not verified intake)' : undefined);
          // auto-resolve matching unconfirmed alerts
          set((s) => ({ alerts: s.alerts.map((a) => (a.type === 'med_unconfirmed' && a.status !== 'resolved' && a.description.includes(r.title) ? { ...a, status: 'resolved', resolvedAt: now(), ackBy: 'Confirmed by Ahmed' } : a)) }));
          get().log(`Patient confirmed → ${r.title}`);
        },
        snoozeReminder: (rid) => {
          const id = resolveReminderId(rid);
          const r = get().reminders.find((x) => x.id === id);
          if (!r) return;
          addLog(r, 'snoozed', 'patient');
          set((s) => ({ snoozes: { ...s.snoozes, [todayKey(r)]: now() + 10 * MIN }, dueReminder: s.dueReminder === id ? null : s.dueReminder }));
          get().say('Okay. I will remind you again in ten minutes.');
          get().log(`Patient snoozed → ${r.title} (+10 min)`);
        },
        reminderHelp: (rid) => {
          const id = resolveReminderId(rid);
          const r = get().reminders.find((x) => x.id === id);
          if (!r) return;
          addLog(r, 'help', 'patient');
          set((s) => ({ dueReminder: s.dueReminder === id ? null : s.dueReminder }));
          get().say('I have asked Amina to help you. She will call you in a moment.');
          get().raise('help_request', 'high', `Ahmed asked for help: ${r.title}`, `Ahmed pressed “I need help” on the ${r.time} reminder “${r.title}”.`);
          get().timelineAdd('help', `Asked for help with ${r.title.toLowerCase()}`, 'help');
        },
        markMissed: (id) => {
          const r = get().reminders.find((x) => x.id === id);
          if (!r) return;
          addLog(r, 'missed', 'system');
          set((s) => ({ dueReminder: s.dueReminder === id ? null : s.dueReminder }));
          if (r.type === 'medication') {
            get().raise('med_unconfirmed', 'medium', `${r.title} not confirmed`, `The ${r.time} reminder “${r.title}” was not confirmed. This does not mean it was or was not taken — please check with Ahmed.`, { dedupeMin: 0 });
          }
          get().timelineAdd('missed', `${r.title} not confirmed`, 'missed');
          get().log(`Reminder unconfirmed → ${r.title}`);
        },
        upsertReminder: (r) => set((s) => ({ reminders: s.reminders.some((x) => x.id === r.id) ? s.reminders.map((x) => (x.id === r.id ? r : x)) : [...s.reminders, r] })),
        deleteReminder: (id) => set((s) => ({ reminders: s.reminders.filter((x) => x.id !== id) })),

        upsertMed: (m) => {
          set((s) => ({ meds: s.meds.some((x) => x.id === m.id) ? s.meds.map((x) => (x.id === m.id ? m : x)) : [...s.meds, m] }));
          // keep one medication reminder per time
          const s = get();
          const others = s.reminders.filter((r) => r.medicationId === m.id);
          const keep = others.filter((r) => m.times.includes(r.time));
          const add = m.times
            .filter((t) => !keep.some((r) => r.time === t))
            .map<Reminder>((t) => ({ id: uid('r'), type: 'medication', title: `${m.name} ${m.dose}`, time: t, days: [0, 1, 2, 3, 4, 5, 6], prompt: `Time for your ${m.name}, ${m.dose}.`, medicationId: m.id, active: m.active }));
          set((st) => ({ reminders: [...st.reminders.filter((r) => r.medicationId !== m.id), ...keep.map((r) => ({ ...r, active: m.active })), ...add] }));
        },
        deleteMed: (id) => set((s) => ({ meds: s.meds.filter((m) => m.id !== id), reminders: s.reminders.filter((r) => r.medicationId !== id) })),

        // ───────────── Location & navigation ─────────────
        setPos: (p, opts) => {
          const s = get();
          const bracelet = s.devices.find((d) => d.id === 'bracelet')!;
          const fix = bracelet.connected && !!bracelet.gps;
          const t = now();
          const trail = s.trail.length && dist(s.trail[s.trail.length - 1], p) < 25 ? s.trail : [...s.trail, { ...p, t }].slice(-300);
          set({
            pos: p,
            posT: fix ? t : s.posT,
            trail: fix ? trail : s.trail,
            ...(fix && s.locationSharing ? { sharedPos: p, sharedT: t } : {}),
          });
          // geofence
          const inside = s.zones.filter((z) => z.active).some((z) => dist(z, p) <= z.r);
          if (!inside && !s.outsideZone) {
            set({ outsideZone: true });
            const nav = get().nav;
            const dest = nav.destId ? s.places.find((x) => x.id === nav.destId) : undefined;
            if (nav.active && nav.mode === 'guided' && dest?.approved) {
              get().timelineAdd('zone', `Left safe zone on approved route to ${dest.name}`, 'route');
            } else if (fix) {
              get().raise('geofence', 'high', 'Ahmed left the safe zone', `Ahmed walked outside “${s.zones[0]?.name ?? 'safe zone'}” and is not on a guided route.`, { pos: p });
              get().timelineAdd('zone', 'Left the safe zone', 'alert', 'Caregivers alerted');
              set({ patientPrompt: { kind: 'geofence', t } });
              get().say('You are outside your usual area. Would you like me to take you home?');
            }
          } else if (inside && s.outsideZone) {
            set({ outsideZone: false });
            get().timelineAdd('zone', 'Back inside the safe zone', 'home');
            get().log('Patient re-entered safe zone');
          }
          void opts;
        },
        teleport: (p, label) => {
          if (get().nav.active) get().stopNav('Simulation moved the patient');
          get().setPos(p);
          get().log(`Location set → ${label}`);
        },
        startNav: (placeId) => {
          const s = get();
          const place = s.places.find((p) => p.id === placeId);
          if (!place) return { ok: false, reason: 'Unknown place' };
          if (!place.approved) return { ok: false, reason: 'This place has not been approved by a caregiver.' };
          const b = s.devices.find((d) => d.id === 'bracelet')!;
          if (!b.connected || !b.gps) return { ok: false, reason: 'No GPS signal from the bracelet.' };
          if (dist(s.pos, place) < 25) {
            get().say(`You are already at ${place.name}.`);
            return { ok: false, reason: `You are already at ${place.name}.` };
          }
          const path = computeRoute(s.pos, place);
          const steps = buildSteps(path, place.name);
          const total = pathLength(path);
          set({ nav: { active: true, mode: 'guided', destId: placeId, target: { x: place.x, y: place.y }, path, total, progress: 0, steps, spokenSteps: [0], status: 'onroute', startedAt: now() }, patientPrompt: null });
          get().say(`Let's go to ${place.name}. It is about ${walkMinutes(total)} minutes on foot. ${steps[0].text}`);
          get().timelineAdd('nav', `Started guidance to ${place.name}`, 'route', `${Math.round(total)} m · ~${walkMinutes(total)} min walk`);
          get().log(`Navigation started → ${place.name} (${Math.round(total)} m)`);
          return { ok: true };
        },
        startWander: (target) => {
          const s = get();
          if (s.nav.active) get().stopNav();
          const path = computeRoute(s.pos, target);
          set({ nav: { active: true, mode: 'wander', target, path, total: pathLength(path), progress: 0, steps: [], spokenSteps: [], status: 'onroute', startedAt: now() } });
          get().log('Simulation: patient starts walking away (unguided)');
        },
        stopNav: (reason) => {
          const n = get().nav;
          if (!n.active) return;
          set({ nav: { ...navIdle } });
          if (n.mode === 'guided') {
            get().timelineAdd('nav', 'Guidance stopped', 'route', reason);
            get().log(`Navigation stopped${reason ? ` (${reason})` : ''}`);
          }
        },
        goOffRoute: () => {
          const s = get();
          if (!s.nav.active || s.nav.mode !== 'guided') return;
          // Walk ~120 m along a street that is not on the route.
          const p = s.pos;
          const cands = [
            { x: p.x + 130, y: p.y },
            { x: p.x - 130, y: p.y },
            { x: p.x, y: p.y + 130 },
            { x: p.x, y: p.y - 130 },
          ]
            .map((c) => nearestStreetPoint(c).q)
            .filter((c) => c.x > 30 && c.x < 970 && c.y > 30 && c.y < 770);
          const offDist = (q: Pt) => Math.min(...s.nav.path.slice(1).map((b, i) => segDist(q, s.nav.path[i], b)));
          cands.sort((a, b) => offDist(b) - offDist(a));
          const q = cands[0];
          set((st) => ({ nav: { ...st.nav, status: 'offroute' }, offRouteAt: now(), patientPrompt: { kind: 'offroute', t: now() } }));
          get().setPos(q);
          get().raise('offroute', 'medium', 'Ahmed went off the planned route', `While walking to ${s.places.find((x) => x.id === s.nav.destId)?.name}, Ahmed took a different street. DHIKRA is guiding him back.`, { pos: q });
          get().say('You seem to have gone a different way. Please stop for a moment. I will guide you back.');
          get().timelineAdd('nav', 'Went off route', 'alert', 'Rerouting automatically');
        },
        reroute: () => {
          const s = get();
          if (!s.nav.active || !s.nav.destId) return;
          const place = s.places.find((p) => p.id === s.nav.destId)!;
          const path = computeRoute(s.pos, place);
          const steps = buildSteps(path, place.name);
          set({ nav: { ...s.nav, path, steps, total: pathLength(path), progress: 0, spokenSteps: [0], status: 'onroute' }, patientPrompt: null });
          get().say(`New route ready. ${steps[0].text}`);
          get().log('Route recalculated');
        },
        tick: (dtMs) => {
          const s = get();
          const t = now();
          // navigation progression
          if (s.nav.active && s.nav.status === 'onroute') {
            const b = s.devices.find((d) => d.id === 'bracelet')!;
            if (b.connected && b.gps) {
              const speed = s.settings.demoSpeed * (s.nav.mode === 'wander' ? 4 : 1);
              const progress = Math.min(s.nav.total, s.nav.progress + (speed * dtMs) / 1000);
              const p = pointAt(s.nav.path, progress);
              const spoken = [...s.nav.spokenSteps];
              const toSayList: string[] = [];
              for (let i = 0; i < s.nav.steps.length; i++) {
                const st = s.nav.steps[i];
                if (!spoken.includes(i) && st.kind !== 'arrive' && progress >= st.at - 35) {
                  spoken.push(i);
                  toSayList.push(st.text);
                }
              }
              const toSay = toSayList.length ? toSayList[toSayList.length - 1] : null;
              set({ nav: { ...s.nav, progress, spokenSteps: spoken } });
              get().setPos(p, { fromNav: true });
              if (toSay) get().say(toSay);
              if (progress >= s.nav.total - 0.01) {
                if (s.nav.mode === 'guided') {
                  const place = s.places.find((x) => x.id === s.nav.destId);
                  get().say(`You have arrived at ${place?.name}. Well done.`);
                  get().timelineAdd('nav', `Arrived at ${place?.name}`, 'pin', `${Math.round(s.nav.total)} m walked with guidance`);
                  set({ nav: { ...navIdle }, patientPrompt: { kind: 'arrived', t, placeId: s.nav.destId ?? '' } });
                  get().log(`Arrived → ${place?.name}`);
                } else {
                  set({ nav: { ...navIdle } });
                  get().log('Wander simulation finished');
                }
              }
            }
          }
          if (s.nav.active && s.nav.status === 'offroute' && t - s.offRouteAt > 4500) get().reroute();

          // reminders
          const st = get();
          if (!st.dueReminder) {
            for (const r of st.reminders) {
              if (!isToday(r, t)) continue;
              const sched = scheduledAt(st, r.time, t);
              const status = statusOf(st, r);
              const snoozedUntil = st.snoozes[todayKey(r)];
              const wasDue = st.reminderLog.some((l) => l.reminderId === r.id && l.scheduled === sched && l.action === 'due');
              const snoozeExpired = snoozedUntil && snoozedUntil <= t && !st.reminderLog.some((l) => l.reminderId === r.id && l.scheduled === sched && l.action === 'due' && l.t >= snoozedUntil);
              if (status === 'due' && sched <= t && ((!wasDue && t - sched < 30 * MIN) || snoozeExpired)) {
                get().triggerReminder(r.id);
                break;
              }
            }
          }
          // unconfirmed after 30 minutes
          const st2 = get();
          for (const r of st2.reminders) {
            if (!isToday(r, t)) continue;
            const sched = scheduledAt(st2, r.time, t);
            const logs = st2.reminderLog.filter((l) => l.reminderId === r.id && l.scheduled === sched);
            const dues = logs.filter((l) => l.action === 'due');
            if (dues.length && !logs.some((l) => l.action === 'confirmed' || l.action === 'missed' || l.action === 'help')) {
              const sz = st2.snoozes[todayKey(r)];
              const lastDue = dues[dues.length - 1].t;
              if (t - lastDue > 30 * MIN && !(sz && sz > t)) get().markMissed(r.id);
            }
          }
          // periodic simulated bracelet reading (spot reading every 10 simulated minutes)
          const st3 = get();
          const br = st3.devices.find((d) => d.id === 'bracelet')!;
          if (br.connected && br.hrSensor && t - st3.lastAutoReading > 10 * MIN) {
            const v = 72 + Math.round(Math.random() * 8);
            set({ lastAutoReading: t });
            get().addHR(v, 'auto');
          }
        },
        setLocationSharing: (on) => {
          set((s) => ({ locationSharing: on, ...(on ? { sharedPos: s.pos, sharedT: now() } : {}) }));
          get().timelineAdd('privacy', on ? 'Location sharing resumed' : 'Location sharing paused by Ahmed', 'lock');
          get().log(`Location sharing ${on ? 'on' : 'paused'}`);
        },

        upsertPlace: (p) => set((s) => ({ places: s.places.some((x) => x.id === p.id) ? s.places.map((x) => (x.id === p.id ? p : x)) : [...s.places, p] })),
        deletePlace: (id) => set((s) => ({ places: s.places.filter((p) => p.id !== id || p.id === 'home') })),
        upsertZone: (z) => {
          set((s) => ({ zones: s.zones.some((x) => x.id === z.id) ? s.zones.map((x) => (x.id === z.id ? z : x)) : [...s.zones, z] }));
          get().setPos(get().pos);
        },
        deleteZone: (id) => set((s) => ({ zones: s.zones.filter((z) => z.id !== id) })),

        // ───────────── Health (simulated readings) ─────────────
        addHR: (v, label) => {
          const s = get();
          const t = now();
          set({ hr: [...s.hr, { t, v }].slice(-800), lastAutoReading: t });
          if (v > s.thresholds.hrHigh) get().raise('hr_high', 'high', `Heart rate above limit: ${v} BPM`, `Simulated reading ${v} BPM is above the caregiver-set limit of ${s.thresholds.hrHigh} BPM. This is not a diagnosis — contact a clinician if concerned.`);
          else if (v < s.thresholds.hrLow) get().raise('hr_low', 'high', `Heart rate below limit: ${v} BPM`, `Simulated reading ${v} BPM is below the caregiver-set limit of ${s.thresholds.hrLow} BPM. This is not a diagnosis — contact a clinician if concerned.`);
          if (label !== 'auto') get().log(`Bracelet heart-rate reading → ${v} BPM`);
        },
        addBP: (sys, dia) => {
          const s = get();
          set({ bp: [...s.bp, { t: now(), sys, dia }] });
          if (sys > s.thresholds.sysHigh || dia > s.thresholds.diaHigh) get().raise('bp_high', 'high', `Blood pressure above limit: ${sys}/${dia}`, `Simulated reading ${sys}/${dia} mmHg is above the clinician-defined limit (${s.thresholds.sysHigh}/${s.thresholds.diaHigh}). Not a diagnosis.`);
          else if (sys < s.thresholds.sysLow) get().raise('bp_low', 'high', `Blood pressure below limit: ${sys}/${dia}`, `Simulated reading ${sys}/${dia} mmHg is below the clinician-defined limit (${s.thresholds.sysLow}). Not a diagnosis.`);
          get().log(`Bracelet blood-pressure reading → ${sys}/${dia} mmHg`);
        },
        setThresholds: (p) => set((s) => ({ thresholds: { ...s.thresholds, ...p } })),

        // ───────────── Devices ─────────────
        setDevice: (id, p) => set((s) => ({ devices: s.devices.map((d) => (d.id === id ? { ...d, ...p } : d)) })),
        setConnected: (id, on) => {
          const prev = get().devices.find((d) => d.id === id)!;
          if (prev.connected === on) return;
          get().setDevice(id, { connected: on, lastSync: on ? now() : prev.lastSync });
          const name = id === 'glasses' ? 'Smart glasses' : id === 'earpiece' ? 'Smart earpiece' : 'Smart bracelet';
          if (!on) {
            get().raise('device_disconnected', id === 'bracelet' ? 'high' : 'medium', `${name} disconnected`, id === 'bracelet' ? 'Location, heart rate and blood pressure are unavailable. Showing last known location.' : id === 'glasses' ? 'Face and object recognition are unavailable until the glasses reconnect.' : 'Spoken guidance falls back to the phone speaker.', { dedupeMin: 0 });
            get().timelineAdd('device', `${name} disconnected`, 'device');
          } else {
            set((s) => ({ alerts: s.alerts.map((a) => (a.type === 'device_disconnected' && a.status !== 'resolved' && a.title.startsWith(name) ? { ...a, status: 'resolved', resolvedAt: now(), ackBy: 'Auto-resolved: reconnected' } : a)) }));
            get().timelineAdd('device', `${name} reconnected`, 'device');
            if (id === 'bracelet') get().setPos(get().pos);
          }
          get().log(`${name} ${on ? 'reconnected' : 'disconnected'}`);
        },
        setBattery: (id, pct) => {
          get().setDevice(id, { battery: pct });
          const name = id === 'glasses' ? 'Glasses' : id === 'earpiece' ? 'Earpiece' : 'Bracelet';
          if (pct <= 20) get().raise('battery_low', pct <= 10 ? 'medium' : 'low', `${name} battery low (${pct}%)`, `Please remind Ahmed to charge the ${name.toLowerCase()}.`, { dedupeMin: 0 });
          get().log(`${name} battery → ${pct}%`);
        },
        setGps: (on) => {
          get().setDevice('bracelet', { gps: on });
          if (!on) {
            get().raise('gps_unavailable', 'medium', 'GPS signal unavailable', 'The bracelet cannot get a location fix. Showing the last known location.');
            get().timelineAdd('device', 'Bracelet GPS signal lost', 'device');
          } else {
            set((s) => ({ alerts: s.alerts.map((a) => (a.type === 'gps_unavailable' && a.status !== 'resolved' ? { ...a, status: 'resolved', resolvedAt: now(), ackBy: 'Auto-resolved: GPS back' } : a)) }));
            get().setPos(get().pos);
          }
          get().log(`Bracelet GPS ${on ? 'restored' : 'lost'}`);
        },

        // ───────────── Emergency ─────────────
        triggerSOS: (source) => {
          const s = get();
          if (s.emergency.active) return;
          if (s.nav.active) get().stopNav('SOS activated');
          const a = get().raise('sos', 'critical', source === 'bracelet' ? 'SOS pressed on bracelet' : 'SOS help request from Ahmed', `Emergency request sent from the ${source === 'bracelet' ? 'bracelet button' : source === 'assistant' ? 'voice assistant' : 'phone'}. Last location attached.`, { pos: { ...s.pos }, dedupeMin: 0 });
          set({ emergency: { active: true, id: a?.id, t: now(), source, pos: { ...s.pos } }, patientPrompt: null });
          get().say('I am asking your family for help now. Amina and Karim can see where you are. Stay where you are.');
          get().timelineAdd('sos', 'SOS activated', 'sos', source === 'bracelet' ? 'Bracelet button' : 'Phone');
          get().requestPatientNav('emergency');
        },
        respondSOS: (by) => {
          set((s) => ({ emergency: { ...s.emergency, responder: by, respondedAt: now() }, patientPrompt: { kind: 'caregiverComing', t: now(), by } }));
          const e = get().emergency;
          if (e.id) get().ackAlert(e.id);
          const first = by.split(' ')[0];
          get().say(`${first} has seen your message and is coming to you. ${first} will call you now.`);
          get().timelineAdd('sos', `${first} is responding`, 'sos');
          get().log(`${by} responded to SOS`);
        },
        patientCancelSOS: () => {
          const e = get().emergency;
          set({ emergency: { active: false } });
          if (e.id) set((s) => ({ alerts: s.alerts.map((a) => (a.id === e.id ? { ...a, description: a.description + ' Ahmed later pressed “I am OK now”. Please check in.' } : a)) }));
          get().say('Okay. I am glad you are alright. I have told Amina.');
          get().timelineAdd('sos', 'Ahmed said he is OK', 'check');
        },
        resolveSOS: () => {
          const e = get().emergency;
          set({ emergency: { active: false }, patientPrompt: null });
          if (e.id) set((s) => ({ alerts: s.alerts.map((a) => (a.id === e.id ? { ...a, status: 'resolved', resolvedAt: now() } : a)) }));
          get().timelineAdd('sos', 'Emergency resolved', 'check');
          get().log('Emergency resolved');
        },
        inactivity: () => {
          get().raise('inactivity', 'medium', 'Unusual inactivity', 'No movement detected by the bracelet for 3 hours during the day (simulated). Consider checking in with Ahmed.', { dedupeMin: 0 });
          get().timelineAdd('activity', 'Long period without movement', 'alert');
        },

        openComfort: () => {
          get().timelineAdd('comfort', 'Opened Comfort Mode', 'comfort');
          get().raise('comfort', 'info', 'Ahmed opened Comfort Mode', 'Ahmed said he feels confused. DHIKRA is showing familiar photos and reassurance. A gentle call may help.', { dedupeMin: 5 });
          const s = get();
          const atHome = dist(s.pos, s.places.find((p) => p.id === 'home')!) < 40;
          get().say(`You are safe, ${seed.patient.firstName}. ${atHome ? 'You are at home.' : 'I know where you are and I can take you home.'} Today is Monday. Amina is coming to see you at five.`);
        },
        startCall: (personId, video = false, direction = 'out') => {
          set({ call: { active: direction === 'out', personId, video, startedAt: now(), direction } });
          if (direction === 'in') set({ call: { active: false, personId, video, startedAt: now(), direction: 'in' } });
          const p = get().people.find((x) => x.id === personId);
          if (direction === 'out') get().timelineAdd('call', `${video ? 'Video call' : 'Call'} with ${p?.name ?? 'family'}`, 'call', 'Simulated call');
          get().log(`${direction === 'in' ? 'Incoming' : 'Outgoing'} ${video ? 'video ' : ''}call ${direction === 'in' ? 'from' : 'to'} ${p?.name}`);
        },
        answerCall: () => set((s) => ({ call: { ...s.call, active: true, startedAt: now(), direction: 'out' } })),
        endCall: () => set({ call: { active: false } }),

        upsertPerson: (p) => set((s) => ({ people: s.people.some((x) => x.id === p.id) ? s.people.map((x) => (x.id === p.id ? p : x)) : [...s.people, p] })),
        deletePerson: (id) => set((s) => ({ people: s.people.filter((p) => p.id !== id) })),
        toggleFavorite: (id) => set((s) => ({ people: s.people.map((p) => (p.id === id ? { ...p, favorite: !p.favorite } : p)) })),
        upsertMemory: (m) => set((s) => ({ memories: s.memories.some((x) => x.id === m.id) ? s.memories.map((x) => (x.id === m.id ? m : x)) : [...s.memories, m] })),
        deleteMemory: (id) => set((s) => ({ memories: s.memories.filter((m) => m.id !== id) })),
        upsertObject: (o) => set((s) => ({ objects: s.objects.some((x) => x.id === o.id) ? s.objects.map((x) => (x.id === o.id ? o : x)) : [...s.objects, o] })),
        deleteObject: (id) => set((s) => ({ objects: s.objects.filter((o) => o.id !== id) })),

        upsertSupervisor: (sv) => {
          set((s) => ({ supervisors: s.supervisors.some((x) => x.id === sv.id) ? s.supervisors.map((x) => (x.id === sv.id ? sv : x)) : [...s.supervisors, sv] }));
          get().log(`Supervisor saved → ${sv.name}`);
        },
        removeSupervisor: (id) => {
          const sv = get().supervisors.find((x) => x.id === id);
          set((s) => ({ supervisors: s.supervisors.filter((x) => x.id !== id), activeSupervisorId: s.activeSupervisorId === id ? 'sup_amina' : s.activeSupervisorId }));
          get().timelineAdd('privacy', `Access removed for ${sv?.name}`, 'lock');
          get().log(`Supervisor removed → ${sv?.name}`);
        },
        togglePermission: (id, p) =>
          set((s) => ({ supervisors: s.supervisors.map((x) => (x.id === id ? { ...x, permissions: x.permissions.includes(p) ? x.permissions.filter((q) => q !== p) : [...x.permissions, p] } : x)) })),
        setActiveSupervisor: (id) => set({ activeSupervisorId: id }),

        pushChat: (m) => set((s) => ({ chat: [...s.chat, { ...m, id: uid('c'), t: now() }].slice(-60) })),
        clearChat: () => set({ chat: [] }),

        requestPatientNav: (screen, params) => set({ patientNav: { screen, params, nonce: Math.random() } }),
        requestCaregiverNav: (screen, params) => set({ caregiverNav: { screen, params, nonce: Math.random() } }),
        setPatientPrompt: (p) => set({ patientPrompt: p }),
        setEmergencyProfile: (p) => set((s) => ({ emergencyProfile: { ...s.emergencyProfile, ...p } })),
        setPin: (pin) => set({ caregiverPin: pin }),
      };
    },
    {
      name: 'dhikra-local-store',
      version: STORE_VERSION,
      storage: createJSONStorage(() => AsyncStorage),
      partialize: (s) => {
        // eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { patientNav, caregiverNav, ...rest } = s;
        const out: Record<string, unknown> = {};
        for (const [k, v] of Object.entries(rest)) if (typeof v !== 'function') out[k] = v;
        return out as Partial<State>;
      },
      migrate: () => initialState() as unknown as State & Actions,
    },
  ),
);

function segDist(p: Pt, a: Pt, b: Pt) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const l2 = dx * dx + dy * dy || 1;
  let t = ((p.x - a.x) * dx + (p.y - a.y) * dy) / l2;
  t = Math.max(0, Math.min(1, t));
  return Math.hypot(p.x - (a.x + t * dx), p.y - (a.y + t * dy));
}

export const getNow = () => useStore.getState().now();
if (typeof window !== 'undefined') (window as unknown as { dhikraStore: typeof useStore }).dhikraStore = useStore;
export const patientInfo = seed.patient;
