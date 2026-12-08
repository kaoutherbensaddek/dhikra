export type Lang = 'en' | 'fr' | 'ar';
export type ThemePref = 'light' | 'dark';
export type Pt = { x: number; y: number };

export type AvatarSpec = {
  skin: string;
  hair: string;
  style: 'short' | 'hijab' | 'bald-beard' | 'long' | 'cap' | 'unknown';
  shirt: string;
  glasses?: boolean;
  beard?: boolean;
};

export type Person = {
  id: string;
  name: string;
  relationship: string;
  avatar: AvatarSpec;
  photoUri?: string;
  phone: string;
  birthday?: string; // MM-DD
  context: string; // spoken context line
  memories: string[];
  voiceMessage?: string;
  favorite: boolean;
  recognizable: boolean; // included in face gallery
  confidence: number; // simulated match confidence when "seen"
};

export type ObjectItem = {
  id: string;
  name: string;
  icon: string;
  room: string;
  spot: string;
  lastSeen: number;
  usualRoom: string;
  usualSpot: string;
  confidence: number;
};

export type Place = {
  id: string;
  name: string;
  icon: string;
  x: number;
  y: number;
  address: string;
  description: string;
  approved: boolean;
  scene: string; // illustration key
};

export type SafeZone = { id: string; name: string; x: number; y: number; r: number; active: boolean };

export type ReminderType = 'medication' | 'meal' | 'water' | 'hygiene' | 'appointment' | 'exercise' | 'call' | 'sleep' | 'custom';

export type Reminder = {
  id: string;
  type: ReminderType;
  title: string;
  time: string; // HH:MM
  days: number[]; // 0=Sun..6=Sat; empty = once (today)
  prompt: string;
  medicationId?: string;
  active: boolean;
};

export type ReminderStatus = 'upcoming' | 'due' | 'confirmed' | 'snoozed' | 'help' | 'missed';

export type ReminderLog = {
  id: string;
  reminderId: string;
  title: string;
  type: ReminderType;
  scheduled: number;
  action: 'confirmed' | 'snoozed' | 'help' | 'missed' | 'due';
  t: number;
  by: 'patient' | 'caregiver' | 'system';
};

export type Medication = {
  id: string;
  name: string;
  dose: string;
  purpose: string;
  times: string[];
  notes: string;
  active: boolean;
};

export type Reading = { t: number; v: number };
export type BPReading = { t: number; sys: number; dia: number };

export type AlertType =
  | 'sos'
  | 'geofence'
  | 'offroute'
  | 'med_unconfirmed'
  | 'help_request'
  | 'inactivity'
  | 'hr_high'
  | 'hr_low'
  | 'bp_high'
  | 'bp_low'
  | 'device_disconnected'
  | 'battery_low'
  | 'gps_unavailable'
  | 'reading_outdated'
  | 'comfort'
  | 'unknown_face';

export type Severity = 'critical' | 'high' | 'medium' | 'low' | 'info';

export type Alert = {
  id: string;
  type: AlertType;
  severity: Severity;
  title: string;
  description: string;
  t: number;
  pos?: Pt;
  status: 'open' | 'acknowledged' | 'resolved';
  ackBy?: string;
  ackAt?: number;
  resolvedAt?: number;
  notified: string[];
};

export type TimelineEvent = {
  id: string;
  t: number;
  kind: string;
  title: string;
  detail?: string;
  icon: string;
};

export type DeviceId = 'glasses' | 'earpiece' | 'bracelet';
export type Device = {
  id: DeviceId;
  connected: boolean;
  battery: number;
  lastSync: number;
  // per-device capabilities
  camera?: boolean;
  volume?: number;
  gps?: boolean;
  hrSensor?: boolean;
  bpSensor?: boolean;
};

export type Permission = 'location' | 'health' | 'reminders' | 'emergency' | 'people' | 'devices';

export type Supervisor = {
  id: string;
  name: string;
  relationship: string;
  role: 'primary' | 'secondary' | 'viewer';
  permissions: Permission[];
  notify: AlertType[] | 'all';
  status: 'active' | 'invited';
  personId?: string;
  phone: string;
};

export type MemoryEntry = {
  id: string;
  kind: 'person' | 'event' | 'place' | 'story' | 'childhood';
  title: string;
  date: string;
  story: string;
  scene: string;
  personIds: string[];
  photoUri?: string;
  voice?: string;
};

export type RecognitionLog = {
  id: string;
  t: number;
  kind: 'face' | 'object';
  targetId?: string;
  label: string;
  confidence: number;
  result: 'match' | 'uncertain' | 'unknown';
};

export type Utterance = { id: string; text: string; t: number; channel: 'earpiece' | 'phone' };

export type ChatMsg = { id: string; from: 'user' | 'assistant'; text: string; t: number };

export type NavStep = { at: number; text: string; kind: 'start' | 'straight' | 'left' | 'right' | 'arrive' | 'uturn'; street: string };

export type NavState = {
  active: boolean;
  mode: 'guided' | 'wander';
  destId?: string;
  target?: Pt;
  path: Pt[];
  total: number; // meters
  progress: number; // meters along path
  steps: NavStep[];
  spokenSteps: number[];
  status: 'routing' | 'onroute' | 'offroute' | 'arrived' | 'idle';
  startedAt: number;
};

export type InView =
  | { kind: 'person'; id: string }
  | { kind: 'unknown' }
  | { kind: 'object'; id: string; room: string; spot: string }
  | { kind: 'none' };

export type PatientPrompt =
  | { kind: 'geofence'; t: number }
  | { kind: 'offroute'; t: number }
  | { kind: 'caregiverComing'; t: number; by: string }
  | { kind: 'arrived'; t: number; placeId: string }
  | null;

export type NavRequest = { screen: string; params?: Record<string, unknown>; nonce: number } | null;

export type EmergencyState = {
  active: boolean;
  id?: string;
  t?: number;
  source?: 'app' | 'bracelet' | 'assistant';
  pos?: Pt;
  responder?: string;
  respondedAt?: number;
};

export type CallState = { active: boolean; personId?: string; video?: boolean; startedAt?: number; direction?: 'out' | 'in' } ;

export type Settings = {
  lang: Lang;
  theme: ThemePref;
  textScale: number;
  voice: boolean;
  voiceRate: number;
  highContrast: boolean;
  demoSpeed: number;
};

export type Thresholds = { hrLow: number; hrHigh: number; sysHigh: number; diaHigh: number; sysLow: number };

export type EmergencyProfile = {
  showMeds: boolean;
  showAllergies: boolean;
  showCondition: boolean;
  showAddress: boolean;
  conditionNote: string;
  allergies: string;
  bloodType: string;
  contactId: string;
};
