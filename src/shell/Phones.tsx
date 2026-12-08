import { PhoneApp, type ScreenMap } from '@/nav/Phone';
import { CaregiverOverlays, CgAlertDetail, CgAlerts, CgDashboard, CgMore } from '@/screens/caregiver/Dashboard';
import { CgAnalytics, CgHealth, CgMedEdit, CgMeds, CgReminderEdit, CgReminders, CgTimeline } from '@/screens/caregiver/Health';
import { CgMap, CgPlaceEdit, CgPlaces, CgZoneEdit } from '@/screens/caregiver/Location';
import { CgDevices, CgEmergencyProfile, CgMemories, CgMemoryEdit, CgObjectEdit, CgObjects, CgPeople, CgPersonEdit, CgSupervisorEdit, CgSupervisors } from '@/screens/caregiver/Manage';
import { CaregiverTabs, CG_TAB_ROOTS } from '@/screens/caregiver/common';
import { AssistantScreen } from '@/screens/patient/Assistant';
import { RemindersScreen } from '@/screens/patient/Daily';
import { EmergencyScreen } from '@/screens/patient/Emergency';
import { ComfortScreen, ContactsScreen, MemoriesScreen } from '@/screens/patient/Family';
import { PatientHome } from '@/screens/patient/Home';
import { PatientOverlays, PatientTabs } from '@/screens/patient/Overlays';
import { NavigateScreen, PlaceDetail, PlacesScreen } from '@/screens/patient/Places';
import { FaceScreen, ObjectsScreen, RecognitionHistory } from '@/screens/patient/Recognition';
import { DevicesScreen, SettingsScreen } from '@/screens/patient/Settings';
import { DemoScreen } from '@/screens/shared/DemoPanel';
import { PrivacyScreen } from '@/screens/shared/Privacy';

const Empty = () => null;

const patientScreens: ScreenMap = {
  home: PatientHome,
  assistant: AssistantScreen,
  face: FaceScreen,
  recHistory: RecognitionHistory,
  objects: ObjectsScreen,
  reminders: RemindersScreen,
  places: PlacesScreen,
  placeDetail: PlaceDetail,
  navigate: NavigateScreen,
  comfort: ComfortScreen,
  contacts: ContactsScreen,
  memories: MemoriesScreen,
  emergency: EmergencyScreen,
  settings: SettingsScreen,
  devices: DevicesScreen,
  privacy: PrivacyScreen,
  demo: DemoScreen,
  switchToCaregiver: Empty,
};

const caregiverScreens: ScreenMap = {
  cg_dashboard: CgDashboard,
  cg_map: CgMap,
  cg_health: CgHealth,
  cg_alerts: CgAlerts,
  cg_more: CgMore,
  cg_alert: CgAlertDetail,
  cg_meds: CgMeds,
  cg_medEdit: CgMedEdit,
  cg_reminders: CgReminders,
  cg_reminderEdit: CgReminderEdit,
  cg_timeline: CgTimeline,
  cg_analytics: CgAnalytics,
  cg_people: CgPeople,
  cg_personEdit: CgPersonEdit,
  cg_memories: CgMemories,
  cg_memoryEdit: CgMemoryEdit,
  cg_objects: CgObjects,
  cg_objectEdit: CgObjectEdit,
  cg_places: CgPlaces,
  cg_placeEdit: CgPlaceEdit,
  cg_zoneEdit: CgZoneEdit,
  cg_devices: CgDevices,
  cg_supervisors: CgSupervisors,
  cg_supervisorEdit: CgSupervisorEdit,
  cg_emergencyProfile: CgEmergencyProfile,
  privacy: PrivacyScreen,
  demo: DemoScreen,
};

export function PatientPhone() {
  return <PhoneApp role="patient" screens={patientScreens} initial="home" tabRoots={['home']} tabs={<PatientTabs />} overlays={<PatientOverlays />} />;
}

export function CaregiverPhone() {
  return <PhoneApp role="caregiver" screens={caregiverScreens} initial="cg_dashboard" tabRoots={CG_TAB_ROOTS} tabs={<CaregiverTabs />} overlays={<CaregiverOverlays />} />;
}
