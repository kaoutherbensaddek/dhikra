// Synthetic, fictional demo data. No real people, numbers or medical records.
import type {
  Alert,
  BPReading,
  Device,
  EmergencyProfile,
  MemoryEntry,
  Medication,
  ObjectItem,
  Person,
  Place,
  Reading,
  RecognitionLog,
  Reminder,
  ReminderLog,
  SafeZone,
  Supervisor,
  Thresholds,
  TimelineEvent,
} from '@/store/types';

// Simulated "now" for the demo: Monday 14 December 2026, 13:52 (formatted as wall-clock UTC).
export const SIM_BASE = Date.UTC(2026, 11, 14, 13, 52, 0);
export const DAY = 86_400_000;
export const MIN = 60_000;
export const at = (h: number, m: number, dayOffset = 0) => Date.UTC(2026, 11, 14 + dayOffset, h, m, 0);

function rng(seed: number) {
  return () => {
    seed |= 0;
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const patient = {
  name: 'Ahmed Benali',
  firstName: 'Ahmed',
  age: 74,
  avatar: { skin: '#C99872', hair: '#D9D9D6', style: 'bald-beard' as const, shirt: '#3F6E8C', glasses: true, beard: true },
  homeAddress: '12 Rue du Jasmin (fictional)',
  neighbourhood: 'Les Jasmins',
  condition: 'Early-stage dementia (memory loss). May be confused or disoriented.',
};

export const seedPeople: Person[] = [
  {
    id: 'amina',
    name: 'Amina',
    relationship: 'daughter',
    avatar: { skin: '#D4A37F', hair: '#2E2420', style: 'hijab', shirt: '#139E98' },
    phone: '+1 555 0101',
    birthday: '03-21',
    context: 'She visited you last Sunday and brought your favourite date cakes.',
    memories: ['Her wedding in the garden, 2012', 'She is a pharmacist in the city', 'She calls you every evening at 7'],
    voiceMessage: 'Hello Baba, it is Amina. I love you. I will come and see you today at five. Everything is fine.',
    favorite: true,
    recognizable: true,
    confidence: 0.94,
  },
  {
    id: 'karim',
    name: 'Karim',
    relationship: 'son',
    avatar: { skin: '#C99368', hair: '#1F1A17', style: 'short', shirt: '#2F5D8A', beard: true },
    phone: '+1 555 0102',
    birthday: '07-09',
    context: 'He fixed your radio on Saturday and you drank tea together.',
    memories: ['He teaches mathematics', 'You taught him to swim at the beach', 'He has two children, Lina and Adam'],
    voiceMessage: 'Hi Dad, it is Karim. I will call you tonight after work. Take care.',
    favorite: true,
    recognizable: true,
    confidence: 0.91,
  },
  {
    id: 'fatima',
    name: 'Fatima',
    relationship: 'sister',
    avatar: { skin: '#BF8B66', hair: '#8D8A86', style: 'hijab', shirt: '#7A5A9E', glasses: true },
    phone: '+1 555 0103',
    birthday: '11-02',
    context: 'You spoke on the phone this morning about her garden.',
    memories: ['You grew up together in the old house by the sea', 'She makes the best couscous'],
    voiceMessage: 'Ahmed, my brother, it is Fatima. I will call you tomorrow morning.',
    favorite: true,
    recognizable: true,
    confidence: 0.88,
  },
  {
    id: 'sara',
    name: 'Sara',
    relationship: 'home nurse',
    avatar: { skin: '#E0B48F', hair: '#5A3A28', style: 'long', shirt: '#4E8FB5' },
    phone: '+1 555 0104',
    context: 'She visits on Tuesdays and Fridays to help with your routine.',
    memories: ['She checks your blood pressure on Tuesdays'],
    favorite: false,
    recognizable: true,
    confidence: 0.86,
  },
  {
    id: 'youssef',
    name: 'Youssef',
    relationship: 'neighbour',
    avatar: { skin: '#B98760', hair: '#3A3330', style: 'cap', shirt: '#8C6A3F' },
    phone: '+1 555 0105',
    context: 'He lives next door and you walk to the mosque together.',
    memories: ['You play dominoes together on Thursdays'],
    favorite: false,
    recognizable: true,
    confidence: 0.83,
  },
];

export const seedObjects: ObjectItem[] = [
  { id: 'keys', name: 'House keys', icon: 'key', room: 'Living room', spot: 'on the table by the sofa', lastSeen: at(13, 10), usualRoom: 'Entrance', usualSpot: 'on the hook by the door', confidence: 0.96 },
  { id: 'phone', name: 'Phone', icon: 'phone', room: 'Bedroom', spot: 'on the bedside table', lastSeen: at(12, 40), usualRoom: 'Bedroom', usualSpot: 'on the bedside table', confidence: 0.93 },
  { id: 'wallet', name: 'Wallet', icon: 'wallet', room: 'Entrance', spot: 'in your coat pocket', lastSeen: at(10, 5), usualRoom: 'Entrance', usualSpot: 'in your coat pocket', confidence: 0.9 },
  { id: 'meds', name: 'Medication box', icon: 'pill', room: 'Kitchen', spot: 'on the shelf above the kettle', lastSeen: at(8, 1), usualRoom: 'Kitchen', usualSpot: 'on the shelf above the kettle', confidence: 0.95 },
  { id: 'bottle', name: 'Water bottle', icon: 'water', room: 'Living room', spot: 'next to your armchair', lastSeen: at(13, 30), usualRoom: 'Kitchen', usualSpot: 'by the sink', confidence: 0.92 },
];

export const ROOMS = ['Living room', 'Kitchen', 'Bedroom', 'Entrance', 'Bathroom'];

export const seedPlaces: Place[] = [
  { id: 'home', name: 'Home', icon: 'home', x: 300, y: 650, address: '12 Rue du Jasmin', description: 'Your house with the blue door and the lemon tree.', approved: true, scene: 'home' },
  { id: 'park', name: 'Jasmine Park', icon: 'park', x: 450, y: 525, address: 'Boulevard Ibn Sina', description: 'The park with the fountain and the green benches.', approved: true, scene: 'park' },
  { id: 'mosque', name: 'Mosque', icon: 'mosque', x: 610, y: 400, address: 'Avenue de la Paix', description: 'Your neighbourhood mosque with the white minaret.', approved: true, scene: 'mosque' },
  { id: 'grocery', name: 'Grocery (Hassan’s shop)', icon: 'grocery', x: 750, y: 290, address: 'Rue des Orangers', description: 'Hassan’s corner shop with the green awning.', approved: true, scene: 'grocery' },
  { id: 'clinic', name: 'Clinic', icon: 'clinic', x: 880, y: 150, address: 'Rue des Oliviers', description: 'Dr. Mansouri’s clinic, ground floor.', approved: true, scene: 'clinic' },
  { id: 'amina_house', name: 'Amina’s house', icon: 'heart', x: 150, y: 220, address: 'Rue Ibn Khaldoun', description: 'Your daughter Amina’s house with the white gate.', approved: true, scene: 'house2' },
];

export const seedZones: SafeZone[] = [{ id: 'zone_home', name: 'Home neighbourhood', x: 450, y: 500, r: 400, active: true }];

export const seedMeds: Medication[] = [
  { id: 'med_am', name: 'Amlodipine', dose: '5 mg tablet', purpose: 'Blood pressure (as prescribed)', times: ['08:00'], notes: 'With breakfast', active: true },
  { id: 'med_noon', name: 'Vitamin D3', dose: '1000 IU capsule', purpose: 'Supplement', times: ['14:00'], notes: 'After lunch', active: true },
  { id: 'med_pm', name: 'Donepezil', dose: '5 mg tablet', purpose: 'Memory (as prescribed)', times: ['20:00'], notes: 'In the evening', active: true },
];

const ALL = [0, 1, 2, 3, 4, 5, 6];
export const seedReminders: Reminder[] = [
  { id: 'r_med8', type: 'medication', title: 'Morning medication', time: '08:00', days: ALL, prompt: 'Time for your morning tablet, Amlodipine, with breakfast.', medicationId: 'med_am', active: true },
  { id: 'r_breakfast', type: 'meal', title: 'Breakfast', time: '07:30', days: ALL, prompt: 'Good morning. It is time for breakfast.', active: true },
  { id: 'r_water10', type: 'water', title: 'Glass of water', time: '10:00', days: ALL, prompt: 'Please drink a glass of water.', active: true },
  { id: 'r_call', type: 'call', title: 'Call Fatima', time: '11:00', days: [1, 4], prompt: 'Your sister Fatima is expecting your call.', active: true },
  { id: 'r_lunch', type: 'meal', title: 'Lunch', time: '12:30', days: ALL, prompt: 'It is lunch time. Your meal is in the fridge.', active: true },
  { id: 'r_med14', type: 'medication', title: 'Afternoon medication', time: '14:00', days: ALL, prompt: 'It is two o’clock. Time for your Vitamin D capsule, after lunch.', medicationId: 'med_noon', active: true },
  { id: 'r_walk', type: 'exercise', title: 'Short walk in the park', time: '16:00', days: ALL, prompt: 'It is a nice time for a short walk in Jasmine Park.', active: true },
  { id: 'r_amina', type: 'appointment', title: 'Amina visits', time: '17:00', days: [1], prompt: 'Your daughter Amina is coming to visit you at five.', active: true },
  { id: 'r_med20', type: 'medication', title: 'Evening medication', time: '20:00', days: ALL, prompt: 'Time for your evening tablet, Donepezil.', medicationId: 'med_pm', active: true },
  { id: 'r_sleep', type: 'sleep', title: 'Get ready for bed', time: '21:30', days: ALL, prompt: 'It is getting late. Time to get ready for bed.', active: true },
];

const log = (id: string, reminderId: string, title: string, type: ReminderLog['type'], scheduled: number, action: ReminderLog['action'], t: number): ReminderLog => ({ id, reminderId, title, type, scheduled, action, t, by: 'patient' });

export const seedReminderLog: ReminderLog[] = [
  log('l1', 'r_breakfast', 'Breakfast', 'meal', at(7, 30), 'confirmed', at(7, 41)),
  log('l2', 'r_med8', 'Morning medication', 'medication', at(8, 0), 'confirmed', at(8, 2)),
  log('l3', 'r_water10', 'Glass of water', 'water', at(10, 0), 'snoozed', at(10, 1)),
  log('l4', 'r_water10', 'Glass of water', 'water', at(10, 0), 'confirmed', at(10, 12)),
  log('l5', 'r_call', 'Call Fatima', 'call', at(11, 0), 'confirmed', at(11, 4)),
  log('l6', 'r_lunch', 'Lunch', 'meal', at(12, 30), 'confirmed', at(12, 47)),
];

export const seedSupervisors: Supervisor[] = [
  { id: 'sup_amina', name: 'Amina Benali', relationship: 'Daughter', role: 'primary', permissions: ['location', 'health', 'reminders', 'emergency', 'people', 'devices'], notify: 'all', status: 'active', personId: 'amina', phone: '+1 555 0101' },
  { id: 'sup_karim', name: 'Karim Benali', relationship: 'Son', role: 'secondary', permissions: ['location', 'emergency'], notify: ['sos', 'geofence', 'offroute', 'help_request', 'inactivity'], status: 'active', personId: 'karim', phone: '+1 555 0102' },
  { id: 'sup_sara', name: 'Sara (home nurse)', relationship: 'Nurse', role: 'viewer', permissions: ['reminders'], notify: ['med_unconfirmed', 'help_request'], status: 'active', personId: 'sara', phone: '+1 555 0104' },
];

export const seedDevices: Device[] = [
  { id: 'glasses', connected: true, battery: 85, lastSync: SIM_BASE - 2 * MIN, camera: true },
  { id: 'earpiece', connected: true, battery: 92, lastSync: SIM_BASE - 1 * MIN, volume: 70 },
  { id: 'bracelet', connected: true, battery: 68, lastSync: SIM_BASE - 1 * MIN, gps: true, hrSensor: true, bpSensor: true },
];

export const seedThresholds: Thresholds = { hrLow: 50, hrHigh: 110, sysHigh: 140, diaHigh: 90, sysLow: 90 };

export const seedMemories: MemoryEntry[] = [
  { id: 'm1', kind: 'event', title: 'Amina’s wedding', date: 'June 2012', story: 'Amina married Yacine in the family garden. You gave a speech that made everyone laugh and cry.', scene: 'wedding', personIds: ['amina'], voice: 'Baba, do you remember your speech? Everyone still talks about it.' },
  { id: 'm2', kind: 'childhood', title: 'The old house by the sea', date: '1958', story: 'You and Fatima grew up in a white house near the harbour. Every morning you watched the fishing boats come in.', scene: 'sea', personIds: ['fatima'] },
  { id: 'm3', kind: 'person', title: 'Teaching Karim to swim', date: 'Summer 1988', story: 'At the beach in Tipaza you taught Karim to swim. He was scared at first, then would not leave the water.', scene: 'beach', personIds: ['karim'] },
  { id: 'm4', kind: 'place', title: 'Jasmine Park fountain', date: 'Every week', story: 'You like to sit on the green bench by the fountain and feed the pigeons.', scene: 'park', personIds: [] },
  { id: 'm5', kind: 'event', title: 'Your retirement party', date: 'March 2012', story: 'After 35 years as a railway engineer, your colleagues gave you a model train. It is on the shelf in the living room.', scene: 'train', personIds: [] },
  { id: 'm6', kind: 'story', title: 'Sunday family lunch', date: 'Last Sunday', story: 'Amina, Karim and the grandchildren Lina and Adam came for lunch. Amina brought date cakes.', scene: 'dinner', personIds: ['amina', 'karim'], voice: 'It was such a lovely lunch, Dad. Lina drew you a picture.' },
];

export const seedRecognition: RecognitionLog[] = [
  { id: 'rc1', t: at(9, 15), kind: 'face', targetId: 'youssef', label: 'Youssef (neighbour)', confidence: 0.84, result: 'match' },
  { id: 'rc2', t: at(11, 2), kind: 'object', targetId: 'phone', label: 'Phone', confidence: 0.93, result: 'match' },
  { id: 'rc3', t: at(13, 10), kind: 'object', targetId: 'keys', label: 'House keys', confidence: 0.96, result: 'match' },
];

export const seedTimeline: TimelineEvent[] = [
  { id: 't1', t: at(7, 5), kind: 'wake', title: 'Woke up', detail: 'Movement detected by bracelet', icon: 'sun' },
  { id: 't2', t: at(7, 41), kind: 'meal', title: 'Breakfast confirmed', icon: 'meal' },
  { id: 't3', t: at(8, 2), kind: 'medication', title: 'Morning medication confirmed', detail: 'Self-reported by Ahmed (not verified intake)', icon: 'pill' },
  { id: 't4', t: at(9, 15), kind: 'recognition', title: 'Recognized Youssef (neighbour)', detail: 'Glasses · 84% match (simulated)', icon: 'face' },
  { id: 't5', t: at(10, 15), kind: 'walk', title: 'Walk to Jasmine Park', detail: '640 m · 32 min · inside safe zone', icon: 'walk' },
  { id: 't6', t: at(11, 4), kind: 'call', title: 'Phone call with Fatima', detail: '12 minutes', icon: 'call' },
  { id: 't7', t: at(12, 47), kind: 'meal', title: 'Lunch confirmed', icon: 'meal' },
  { id: 't8', t: at(13, 10), kind: 'recognition', title: 'Keys seen on living room table', detail: 'Glasses · object recognition (simulated)', icon: 'key' },
];

export const seedAlerts: Alert[] = [
  { id: 'a_old1', type: 'battery_low', severity: 'low', title: 'Bracelet battery was low', description: 'Bracelet reached 18% and was charged overnight.', t: at(6, 40), status: 'resolved', resolvedAt: at(7, 30), ackBy: 'Amina Benali', notified: ['sup_amina'] },
  { id: 'a_old2', type: 'med_unconfirmed', severity: 'medium', title: 'Evening medication not confirmed', description: 'The 20:00 reminder was not confirmed within 30 minutes. Amina called and Ahmed confirmed at 20:41.', t: at(20, 30, -1), status: 'resolved', resolvedAt: at(20, 41, -1), ackBy: 'Amina Benali', notified: ['sup_amina', 'sup_sara'] },
];

export const seedEmergencyProfile: EmergencyProfile = {
  showMeds: true,
  showAllergies: true,
  showCondition: true,
  showAddress: false,
  conditionNote: 'Early-stage dementia. May be confused — please speak calmly and call his daughter.',
  allergies: 'Penicillin',
  bloodType: 'A+',
  contactId: 'amina',
};

/** Deterministic synthetic health history (spot readings, not continuous). */
export function seedHealth(): { hr: Reading[]; bp: BPReading[] } {
  const r = rng(74);
  const hr: Reading[] = [];
  const bp: BPReading[] = [];
  for (let d = -6; d <= 0; d++) {
    for (let h = 7; h <= 22; h++) {
      for (const m of [0, 30]) {
        const t = at(h, m, d);
        if (t > SIM_BASE - 10 * MIN) continue;
        const base = h < 9 ? 66 : h < 12 ? 74 : h < 18 ? 77 : 70;
        const walk = d === 0 && h === 10 ? 14 : 0;
        hr.push({ t, v: Math.round(base + walk + (r() - 0.5) * 10) });
      }
    }
    for (const h of [8, 14, 20]) {
      const t = at(h, 10, d);
      if (t > SIM_BASE) continue;
      bp.push({ t, sys: Math.round(117 + (r() - 0.5) * 12 + (h === 8 ? 3 : 0)), dia: Math.round(76 + (r() - 0.5) * 8) });
    }
  }
  // Latest canonical readings from the brief
  hr.push({ t: SIM_BASE - 6 * MIN, v: 76 });
  bp.push({ t: SIM_BASE - 12 * MIN, sys: 118, dia: 76 });
  return { hr, bp };
}

/** 7-day synthetic analytics (days -6..-1); today is computed live. */
export function seedWeek() {
  const r = rng(2026);
  return Array.from({ length: 6 }, (_, i) => {
    const d = i - 6;
    return {
      day: at(12, 0, d),
      medsConfirmed: d === -1 ? 2 : r() > 0.8 ? 2 : 3,
      medsTotal: 3,
      tasksDone: 7 + Math.floor(r() * 3),
      tasksTotal: 10,
      activeMin: Math.round(55 + r() * 50),
      outsideMin: Math.round(30 + r() * 60),
      hrAvg: Math.round(72 + r() * 6),
      sysAvg: Math.round(115 + r() * 8),
      connectivity: Math.round(93 + r() * 7),
      emergencies: 0,
      geofenceExits: d === -3 ? 1 : 0,
    };
  });
}

export const startPos = { x: 300, y: 650 };
