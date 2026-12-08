// A small in-phone stack navigator. Each simulated phone (patient / caregiver) has its own
// navigation stack while sharing one app store — this is what lets the presentation stage
// show both phones live side by side, reacting to the same events.
import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ComponentType, type ReactNode } from 'react';
import { Animated, BackHandler, Platform, Pressable, ScrollView, View, type StyleProp, type ViewStyle } from 'react-native';
import { Icon } from '@/components/Icon';
import { Row, Txt } from '@/components/ui';
import { useStore } from '@/store/useStore';
import { radius, usePalette } from '@/theme';

export type Route = { name: string; params?: Record<string, unknown>; key: string };
export type ScreenProps = { params: Record<string, unknown> };
export type ScreenMap = Record<string, ComponentType<ScreenProps>>;

type NavApi = {
  stack: Route[];
  current: Route;
  push: (name: string, params?: Record<string, unknown>) => void;
  replace: (name: string, params?: Record<string, unknown>) => void;
  back: () => void;
  reset: (name: string, params?: Record<string, unknown>) => void;
  canGoBack: boolean;
  role: 'patient' | 'caregiver';
};

const NavCtx = createContext<NavApi | null>(null);
export const useNav = () => {
  const n = useContext(NavCtx);
  if (!n) throw new Error('useNav outside phone');
  return n;
};

type OverlayApi = {
  toast: (msg: string, tone?: 'success' | 'info' | 'warning' | 'danger') => void;
  sheet: (node: ReactNode | null) => void;
};
const OverlayCtx = createContext<OverlayApi>({ toast: () => {}, sheet: () => {} });
export const useOverlay = () => useContext(OverlayCtx);

let keyc = 0;
const mk = (name: string, params?: Record<string, unknown>): Route => ({ name, params, key: `${name}-${keyc++}` });

export function PhoneApp({ role, screens, initial, tabs, overlays, tabRoots }: { role: 'patient' | 'caregiver'; screens: ScreenMap; initial: string; tabs?: ReactNode; overlays?: ReactNode; tabRoots: string[] }) {
  const p = usePalette();
  const [stack, setStack] = useState<Route[]>([mk(initial)]);
  const req = useStore((s) => (role === 'patient' ? s.patientNav : s.caregiverNav));
  const lastNonce = useRef<number | null>(null);

  const push = useCallback((name: string, params?: Record<string, unknown>) => {
    setStack((s) => (tabRoots.includes(name) ? [mk(name, params)] : s[s.length - 1].name === name ? [...s.slice(0, -1), mk(name, params)] : [...s, mk(name, params)]));
  }, [tabRoots]);
  const replace = useCallback((name: string, params?: Record<string, unknown>) => setStack((s) => [...s.slice(0, -1), mk(name, params)]), []);
  const back = useCallback(() => setStack((s) => (s.length > 1 ? s.slice(0, -1) : s)), []);
  const reset = useCallback((name: string, params?: Record<string, unknown>) => setStack([mk(name, params)]), []);

  useEffect(() => {
    if (!req || req.nonce === lastNonce.current) return;
    lastNonce.current = req.nonce;
    if (tabRoots.includes(req.screen)) reset(req.screen, req.params);
    else setStack((s) => [...s.filter((r) => r.name !== req.screen), mk(req.screen, req.params)]);
  }, [req, reset, tabRoots]);

  useEffect(() => {
    if (Platform.OS !== 'android') return;
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (stack.length > 1) {
        back();
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [stack.length, back]);

  const current = stack[stack.length - 1];
  const api = useMemo<NavApi>(() => ({ stack, current, push, replace, back, reset, canGoBack: stack.length > 1, role }), [stack, current, push, replace, back, reset, role]);
  const Screen = screens[current.name] ?? screens[initial];

  // overlays
  const [toastMsg, setToast] = useState<{ msg: string; tone: string; id: number } | null>(null);
  const [sheetNode, setSheet] = useState<ReactNode | null>(null);
  const op = useRef(new Animated.Value(0)).current;
  const overlay = useMemo<OverlayApi>(
    () => ({
      toast: (msg, tone = 'success') => {
        setToast({ msg, tone, id: Date.now() });
        op.setValue(0);
        Animated.sequence([Animated.timing(op, { toValue: 1, duration: 180, useNativeDriver: Platform.OS !== 'web' }), Animated.delay(2200), Animated.timing(op, { toValue: 0, duration: 260, useNativeDriver: Platform.OS !== 'web' })]).start(() => setToast(null));
      },
      sheet: (n) => setSheet(n),
    }),
    [op],
  );
  const toneColor = toastMsg ? ({ success: p.success, info: p.info, warning: p.warning, danger: p.danger } as Record<string, string>)[toastMsg.tone] : p.success;

  return (
    <NavCtx.Provider value={api}>
      <OverlayCtx.Provider value={overlay}>
        <View style={{ flex: 1, backgroundColor: p.bg, overflow: 'hidden' }}>
          <View style={{ flex: 1 }} key={current.key}>
            <Screen params={current.params ?? {}} />
          </View>
          {tabs}
          {overlays}
          {sheetNode ? (
            <View style={{ position: 'absolute', left: 0, right: 0, top: 0, bottom: 0, backgroundColor: p.overlay, justifyContent: 'flex-end' }}>
              <Pressable style={{ flex: 1 }} onPress={() => setSheet(null)} accessibilityLabel="Close" />
              <View style={{ backgroundColor: p.surface, borderTopLeftRadius: 26, borderTopRightRadius: 26, padding: 18, paddingBottom: 26, maxHeight: '88%' }}>
                <View style={{ alignSelf: 'center', width: 40, height: 4, borderRadius: 2, backgroundColor: p.border, marginBottom: 12 }} />
                <ScrollView showsVerticalScrollIndicator={false}>{sheetNode}</ScrollView>
              </View>
            </View>
          ) : null}
          {toastMsg ? (
            <Animated.View pointerEvents="none" style={{ position: 'absolute', left: 16, right: 16, bottom: 92, opacity: op, transform: [{ translateY: op.interpolate({ inputRange: [0, 1], outputRange: [12, 0] }) }] }}>
              <Row gap={10} style={{ backgroundColor: p.text, borderRadius: radius.md, paddingVertical: 12, paddingHorizontal: 14 }}>
                <View style={{ width: 8, height: 8, borderRadius: 4, backgroundColor: toneColor }} />
                <Txt size={14} weight="semibold" color={p.bg} style={{ flex: 1 }}>
                  {toastMsg.msg}
                </Txt>
              </Row>
            </Animated.View>
          ) : null}
        </View>
      </OverlayCtx.Provider>
    </NavCtx.Provider>
  );
}

/** Standard screen scaffold: header + scrolling body. */
export function Screen({
  title,
  subtitle,
  children,
  right,
  scroll = true,
  big,
  padded = true,
  noBack,
  style,
  headerTone,
}: {
  title?: string;
  subtitle?: string;
  children: ReactNode;
  right?: ReactNode;
  scroll?: boolean;
  big?: boolean;
  padded?: boolean;
  noBack?: boolean;
  style?: StyleProp<ViewStyle>;
  headerTone?: string;
}) {
  const p = usePalette();
  const nav = useNav();
  const bottomPad = nav.role === 'caregiver' ? 90 : 100;
  const body = <View style={[{ padding: padded ? 16 : 0, gap: 14, paddingBottom: bottomPad }, style]}>{children}</View>;
  return (
    <View style={{ flex: 1, backgroundColor: headerTone ?? p.bg }}>
      {title !== undefined && (
        <Row gap={10} style={{ paddingHorizontal: 14, paddingTop: 10, paddingBottom: 8 }}>
          {nav.canGoBack && !noBack ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Back" onPress={nav.back} hitSlop={8} style={{ width: big ? 48 : 38, height: big ? 48 : 38, borderRadius: 24, backgroundColor: p.surface, borderWidth: 1, borderColor: p.border, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="back" size={big ? 24 : 19} color={p.text} />
            </Pressable>
          ) : null}
          <View style={{ flex: 1 }}>
            <Txt size={big ? 24 : 20} weight="extrabold" lines={1}>
              {title}
            </Txt>
            {subtitle ? (
              <Txt size={12.5} muted lines={1}>
                {subtitle}
              </Txt>
            ) : null}
          </View>
          {right}
        </Row>
      )}
      {scroll ? (
        <ScrollView style={{ flex: 1 }} contentContainerStyle={{ flexGrow: 1 }} showsVerticalScrollIndicator={false} keyboardShouldPersistTaps="handled">
          {body}
        </ScrollView>
      ) : (
        <View style={{ flex: 1 }}>{body}</View>
      )}
    </View>
  );
}
