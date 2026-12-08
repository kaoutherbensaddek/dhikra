import { Pressable, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Banner, Row, Txt } from '@/components/ui';
import { useNav } from '@/nav/Phone';
import { useStore } from '@/store/useStore';
import type { Permission } from '@/store/types';
import { usePalette } from '@/theme';

export const PERM_LABEL: Record<Permission, string> = {
  location: 'Location & safe zones',
  health: 'Heart rate & blood pressure',
  reminders: 'Reminders & medication',
  emergency: 'Emergency & SOS',
  people: 'People & memories',
  devices: 'Devices',
};

export function useSupervisor() {
  return useStore((s) => s.supervisors.find((x) => x.id === s.activeSupervisorId) ?? s.supervisors[0]);
}

export function useCan(perm: Permission) {
  const sv = useSupervisor();
  return !!sv && (sv.role === 'primary' || sv.permissions.includes(perm));
}

export function Gate({ perm, children }: { perm: Permission; children: React.ReactNode }) {
  const can = useCan(perm);
  const sv = useSupervisor();
  if (can) return <>{children}</>;
  return <Banner tone="info" icon="lock" title="No access" body={`Ahmed has not shared “${PERM_LABEL[perm]}” with ${sv?.name ?? 'you'}. The primary caregiver can change this in Supervisors.`} />;
}

const TABS = [
  { name: 'cg_dashboard', label: 'Home', icon: 'grid' },
  { name: 'cg_map', label: 'Location', icon: 'map' },
  { name: 'cg_health', label: 'Health', icon: 'heartPulse' },
  { name: 'cg_alerts', label: 'Alerts', icon: 'bell' },
  { name: 'cg_more', label: 'More', icon: 'settings' },
];
export const CG_TAB_ROOTS = TABS.map((t) => t.name);

export function CaregiverTabs() {
  const p = usePalette();
  const nav = useNav();
  const open = useStore((s) => s.alerts.filter((a) => a.status === 'open').length);
  const cur = nav.stack[0]?.name;
  return (
    <Row style={{ position: 'absolute', left: 0, right: 0, bottom: 0, backgroundColor: p.surface, borderTopWidth: 1, borderTopColor: p.border, paddingBottom: 12, paddingTop: 8 }}>
      {TABS.map((t) => {
        const active = cur === t.name;
        return (
          <Pressable key={t.name} accessibilityRole="button" accessibilityLabel={t.label} onPress={() => nav.reset(t.name)} style={{ flex: 1, alignItems: 'center', gap: 3 }}>
            <View>
              <Icon name={t.icon} size={22} color={active ? p.primary : p.textMuted} />
              {t.name === 'cg_alerts' && open > 0 && (
                <View style={{ position: 'absolute', top: -5, right: -10, minWidth: 18, height: 18, borderRadius: 9, backgroundColor: p.danger, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 }}>
                  <Txt size={10.5} weight="bold" color="#fff" scale={false}>
                    {open}
                  </Txt>
                </View>
              )}
            </View>
            <Txt size={11} weight={active ? 'bold' : 'medium'} color={active ? p.primary : p.textMuted} scale={false}>
              {t.label}
            </Txt>
          </Pressable>
        );
      })}
    </Row>
  );
}
