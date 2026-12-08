// Demo Control Center scenarios. Every scenario calls the same store actions the UI uses,
// so each event genuinely changes shared state, both phones and the histories.
import { useStore, uid } from '@/store/useStore';
import { dist } from './geo';

const S = () => useStore.getState();
const nonce = () => Math.random();

const ensureAway = (placeId: string, fallbackId: string) => {
  const s = S();
  const target = s.places.find((p) => p.id === placeId)!;
  if (dist(s.pos, target) < 40) {
    const fb = s.places.find((p) => p.id === fallbackId)!;
    s.teleport({ x: fb.x, y: fb.y }, fb.name);
  }
};

export const scenarios = {
  // ── Patient ─────────────────────────────
  recognize: (id: 'amina' | 'karim' | 'fatima' | 'unknown') => {
    const s = S();
    if (s.nav.active) s.stopNav('Demo');
    s.setInView(id === 'unknown' ? { kind: 'unknown' } : { kind: 'person', id });
    s.requestPatientNav('face', { autoScan: true, nonce: nonce() });
  },
  identifyObject: (id: string, room: string, spot: string) => {
    const s = S();
    s.setInView({ kind: 'object', id, room, spot });
    useStore.setState({ inViewRoom: room });
    s.requestPatientNav('objects', { autoIdentify: true, nonce: nonce() });
  },
  ask: (q: string) => S().requestPatientNav('assistant', { ask: q, nonce: nonce() }),
  reminderNow: (id = 'r_med14') => S().triggerReminder(id),
  confirmDue: () => S().confirmReminder(),
  snoozeDue: () => S().snoozeReminder(),
  helpDue: () => S().reminderHelp(),
  missed: (id = 'r_med14') => {
    S().markMissed(id);
    S().requestCaregiverNav('cg_dashboard');
  },
  comfort: () => S().requestPatientNav('comfort', { nonce: nonce() }),
  navigate: (placeId: string) => {
    ensureAway(placeId, placeId === 'home' ? 'park' : 'home');
    const r = S().startNav(placeId);
    if (r.ok) S().requestPatientNav('navigate', { nonce: nonce() });
    return r;
  },
  offRoute: () => {
    const s = S();
    if (!s.nav.active || s.nav.mode !== 'guided') {
      scenarios.navigate('park');
      setTimeout(() => S().goOffRoute(), 2500);
    } else s.goOffRoute();
  },
  sos: (source: 'app' | 'bracelet') => {
    S().triggerSOS(source);
    S().requestCaregiverNav('cg_dashboard');
  },
  // ── Bracelet ────────────────────────────
  goTo: (placeId: string) => {
    const p = S().places.find((x) => x.id === placeId)!;
    S().teleport({ x: p.x, y: p.y }, p.name);
  },
  wanderOut: () => {
    const s = S();
    if (s.outsideZone) return;
    s.startWander({ x: 955, y: 650 });
    s.requestPatientNav('home');
    s.requestCaregiverNav('cg_map');
  },
  returnHome: () => scenarios.goTo('home'),
  hr: (v: number) => {
    S().addHR(v);
    if (v > 110 || v < 50) S().requestCaregiverNav('cg_health');
  },
  bp: (sys: number, dia: number) => {
    S().addBP(sys, dia);
    if (sys > 140) S().requestCaregiverNav('cg_health');
  },
  gps: (on: boolean) => S().setGps(on),
  device: (id: 'glasses' | 'earpiece' | 'bracelet', on: boolean) => S().setConnected(id, on),
  battery: (id: 'glasses' | 'earpiece' | 'bracelet', pct: number) => S().setBattery(id, pct),
  inactivity: () => S().inactivity(),
  // ── Caregiver ───────────────────────────
  respond: () => S().respondSOS(S().supervisors.find((x) => x.id === S().activeSupervisorId)?.name ?? 'Amina Benali'),
  addSupervisor: () => {
    if (S().supervisors.some((x) => x.name.startsWith('Youssef'))) return;
    S().upsertSupervisor({ id: uid('sup'), name: 'Youssef (neighbour)', relationship: 'Neighbour', role: 'viewer', permissions: ['emergency', 'location'], notify: ['sos', 'geofence'], status: 'active', personId: 'youssef', phone: '+1 555 0105' });
    S().requestCaregiverNav('cg_supervisors');
  },
  addPerson: () => {
    if (S().people.some((x) => x.id === 'nadia')) return;
    S().upsertPerson({ id: 'nadia', name: 'Nadia', relationship: 'granddaughter', avatar: { skin: '#E0B48F', hair: '#3B2A20', style: 'long', shirt: '#E07A9B' }, phone: '+1 555 0106', context: 'She is Karim’s eldest daughter and studies medicine.', memories: ['She painted the picture in your hallway'], voiceMessage: 'Hello Grandpa, it is Nadia. I miss you!', favorite: false, recognizable: true, confidence: 0.9 });
    S().log('Caregiver added a person → Nadia (granddaughter)');
    S().requestCaregiverNav('cg_people');
  },
  addMedication: () => {
    if (S().meds.some((m) => m.name === 'Vitamin B12')) return;
    S().upsertMed({ id: uid('med'), name: 'Vitamin B12', dose: '1 tablet', purpose: 'Supplement (as prescribed)', times: ['18:00'], notes: 'With dinner', active: true });
    S().log('Caregiver added medication → Vitamin B12 at 18:00');
    S().requestCaregiverNav('cg_meds');
  },
  addDestination: () => {
    if (S().places.some((p) => p.id === 'bakery')) return;
    S().upsertPlace({ id: 'bakery', name: 'Bakery', icon: 'pin', x: 750, y: 560, address: 'Rue des Orangers', description: 'The bakery with the red door. Ask for a baguette.', approved: true, scene: 'grocery' });
    S().log('Caregiver added destination → Bakery');
    S().requestCaregiverNav('cg_places');
  },
  addZone: () => {
    if (S().zones.some((z) => z.id === 'zone_amina')) return;
    S().upsertZone({ id: 'zone_amina', name: 'Around Amina’s house', x: 150, y: 220, r: 180, active: true });
    S().log('Caregiver added safe zone → Around Amina’s house');
    S().requestCaregiverNav('cg_map');
  },
  resolveAll: () => S().resolveAll(),
};

export type GuidedStep = { title: string; detail: string; run: () => void };

/** The presentation storyline, one click per beat. */
export const guidedScript: GuidedStep[] = [
  { title: 'Meet Ahmed', detail: 'Patient home screen', run: () => { S().requestPatientNav('home'); S().requestCaregiverNav('cg_dashboard'); } },
  { title: 'Who is this?', detail: 'Glasses see Amina → name + context in the earpiece', run: () => scenarios.recognize('amina') },
  { title: 'Unknown visitor', detail: 'Low confidence → no name is invented', run: () => scenarios.recognize('unknown') },
  { title: 'Glasses see the keys', detail: 'Object recognition saves where they are', run: () => scenarios.identifyObject('keys', 'Kitchen', 'on the counter next to the kettle') },
  { title: '“Where are my keys?”', detail: 'Voice assistant answers from local memory', run: () => scenarios.ask('Where are my keys?') },
  { title: '2 PM medication', detail: 'Reminder on phone + earpiece', run: () => scenarios.reminderNow('r_med14') },
  { title: '“I have done it”', detail: 'Self-reported confirmation syncs to caregiver', run: () => scenarios.confirmDue() },
  { title: 'Take me to the park', detail: 'Route, glasses arrows, earpiece turns', run: () => scenarios.navigate('park') },
  { title: 'Wrong turn', detail: 'Off-route alert and automatic reroute', run: () => scenarios.offRoute() },
  { title: 'High heart rate', detail: 'Simulated reading above caregiver limit', run: () => scenarios.hr(124) },
  { title: 'Wanders outside safe zone', detail: 'Geofence exit → caregiver alert + patient prompt', run: () => scenarios.wanderOut() },
  { title: 'SOS', detail: 'Bracelet button → emergency on both phones', run: () => scenarios.sos('bracelet') },
  { title: 'Amina responds', detail: 'Patient is told help is coming', run: () => scenarios.respond() },
  { title: 'Privacy Center', detail: 'Local-first data controls', run: () => { S().setPatientPrompt(null); S().requestPatientNav('privacy'); S().requestCaregiverNav('privacy'); } },
];
