// Presentation stage (wide web screens): wearables + patient phone + caregiver phone +
// Demo Control Center, all driven by one shared store. Scales a 1920×1080 canvas to the window.
import { useEffect, useState, type ReactNode } from 'react';
import { Platform, ScrollView, useWindowDimensions, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Logo } from '@/components/Logo';
import { Row, SimBadge, Txt } from '@/components/ui';
import { BraceletView, EarpieceView, GlassesView } from '@/components/Wearables';
import { ModeCtx } from '@/nav/mode';
import { DemoPanelScroll } from '@/screens/shared/DemoPanel';
import { useStore } from '@/store/useStore';
import { usePalette, useNow } from '@/theme';
import { fmtTime } from '@/utils/time';
import { CaregiverPhone, PatientPhone } from './Phones';
import { PresenterCard, type CardKind } from './PresenterCards';

const W = 1920;
const H = 1080;
const PHONE_W = 400;
const PHONE_H = 866;

type Focus = 'all' | 'left' | 'leftLow' | 'center' | 'centerLow' | 'right' | 'rightLow';
const FOCUS: Record<Focus, { x: number; y: number; s: number }> = {
  all: { x: 0, y: 0, s: 1 },
  left: { x: 8, y: 70, s: 1.25 },
  leftLow: { x: 8, y: 216, s: 1.25 },
  center: { x: 200, y: 70, s: 1.25 },
  centerLow: { x: 200, y: 216, s: 1.25 },
  right: { x: 384, y: 70, s: 1.25 },
  rightLow: { x: 384, y: 216, s: 1.25 },
};

declare global {
  interface Window {
    dhikra?: { caption: (t: string | null, step?: string) => void; focus: (f: Focus) => void; card: (c: CardKind | null) => void };
  }
}

export function Stage() {
  const p = usePalette();
  const { width, height } = useWindowDimensions();
  const scale = Math.min(width / W, height / H);
  const [caption, setCaption] = useState<{ text: string; step?: string } | null>(null);
  const [focus, setFocus] = useState<Focus>('all');
  const [card, setCard] = useState<CardKind | null>(null);

  useEffect(() => {
    if (Platform.OS !== 'web') return;
    window.dhikra = {
      caption: (t, step) => setCaption(t ? { text: t, step } : null),
      focus: (f) => setFocus(f),
      card: (c) => setCard(c),
    };
  }, []);

  const f = FOCUS[focus];
  return (
    <ModeCtx.Provider value={{ stage: true, setMode: () => {} }}>
      <View style={{ flex: 1, backgroundColor: '#0B1A20', overflow: 'hidden' }}>
        {/* transforms use the default centre origin, so position the 1920×1080 box centred and scale it */}
        <View style={{ width: W, height: H, position: 'absolute', left: (width - W) / 2, top: (height - H) / 2, transform: [{ scale }], overflow: 'hidden' }}>
          <View
            style={
              {
                width: W,
                height: H,
                backgroundColor: p.bg,
                // centre-origin maths: maps canvas point (f.x, f.y) to the top-left corner at zoom f.s
                transform: [{ translateX: -f.s * f.x + (f.s - 1) * (W / 2) }, { translateY: -f.s * f.y + (f.s - 1) * (H / 2) }, { scale: f.s }],
                transitionProperty: 'transform',
                transitionDuration: '900ms',
                transitionTimingFunction: 'cubic-bezier(.4,0,.2,1)',
              } as object
            }
          >
            <TopBar />
            <Row align="flex-start" gap={24} style={{ paddingHorizontal: 24, paddingTop: 8 }}>
              <WearablesColumn />
              <PhoneFrame label="PATIENT MODE" sub="Ahmed’s phone · the hub">
                <PatientPhone />
              </PhoneFrame>
              <PhoneFrame label="CAREGIVER MODE" sub="Amina’s phone · paired locally">
                <CaregiverPhone />
              </PhoneFrame>
              <View style={{ flex: 1, height: 960, backgroundColor: p.surface, borderRadius: 24, borderWidth: 1, borderColor: p.border, overflow: 'hidden' }}>
                <Row gap={8} style={{ paddingHorizontal: 16, paddingTop: 14, paddingBottom: 4 }}>
                  <Icon name="flask" size={18} color={p.sim} />
                  <Txt size={16} weight="extrabold" scale={false}>
                    Demo Control Center
                  </Txt>
                </Row>
                <Txt size={12} muted scale={false} style={{ paddingHorizontal: 16 }}>
                  Triggers simulated events. Every button changes the shared app state.
                </Txt>
                <DemoPanelScroll />
              </View>
            </Row>
          </View>
          {caption && (
            <View pointerEvents="none" style={{ position: 'absolute', left: 0, right: 0, bottom: 34, alignItems: 'center' }}>
              <View style={{ maxWidth: 1400, backgroundColor: 'rgba(8,24,31,0.9)', borderRadius: 22, paddingHorizontal: 30, paddingVertical: 16, flexDirection: 'row', gap: 16, alignItems: 'center' }}>
                {caption.step ? (
                  <View style={{ backgroundColor: '#139E98', borderRadius: 12, paddingHorizontal: 12, paddingVertical: 6 }}>
                    <Txt size={20} weight="extrabold" color="#fff" scale={false}>
                      {caption.step}
                    </Txt>
                  </View>
                ) : null}
                <Txt size={30} weight="bold" color="#FFFFFF" scale={false}>
                  {caption.text}
                </Txt>
              </View>
            </View>
          )}
          {card && <PresenterCard kind={card} />}
        </View>
      </View>
    </ModeCtx.Provider>
  );
}

function TopBar() {
  const p = usePalette();
  const now = useNow(1000);
  const open = useStore((s) => s.alerts.filter((a) => a.status === 'open').length);
  return (
    <Row between style={{ height: 70, paddingHorizontal: 28 }}>
      <Logo size={40} tagline />
      <Row gap={10}>
        <SimBadge label="Interactive POC · AI recognition, GPS, sensors & wearables are simulated" />
      </Row>
      <Row gap={16}>
        <Row gap={6}>
          <Icon name="bell" size={18} color={open ? p.danger : p.textMuted} />
          <Txt size={14} weight="bold" color={open ? p.danger : p.textMuted} scale={false}>
            {open} open alert{open === 1 ? '' : 's'}
          </Txt>
        </Row>
        <Row gap={6}>
          <Icon name="clock" size={18} color={p.textMuted} />
          <Txt size={16} weight="extrabold" scale={false}>
            {fmtTime(now)} · Mon 14 Dec
          </Txt>
        </Row>
      </Row>
    </Row>
  );
}

function WearablesColumn() {
  const p = usePalette();
  return (
    <View style={{ width: 380, gap: 14 }}>
      <WCard icon="glasses" title="Smart glasses · the eyes" sub="Camera feed + heads-up display">
        <GlassesView height={250} />
      </WCard>
      <WCard icon="ear" title="Smart earpiece · the ears" sub="Spoken guidance & reassurance">
        <EarpieceView />
      </WCard>
      <WCard icon="watch" title="Smart bracelet · health & safety" sub="GPS · heart rate · BP · SOS">
        <View style={{ alignItems: 'center', paddingVertical: 4 }}>
          <BraceletView size={150} />
        </View>
      </WCard>
      {void p}
    </View>
  );
}

function WCard({ icon, title, sub, children }: { icon: string; title: string; sub: string; children: ReactNode }) {
  const p = usePalette();
  return (
    <View style={{ backgroundColor: p.surface, borderRadius: 22, borderWidth: 1, borderColor: p.border, padding: 14, gap: 10 }}>
      <Row gap={10}>
        <View style={{ width: 34, height: 34, borderRadius: 10, backgroundColor: p.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={19} color={p.primary} />
        </View>
        <View style={{ flex: 1 }}>
          <Txt size={14.5} weight="extrabold" scale={false}>
            {title}
          </Txt>
          <Txt size={11.5} muted scale={false}>
            {sub}
          </Txt>
        </View>
      </Row>
      {children}
    </View>
  );
}

function PhoneFrame({ label, sub, children }: { label: string; sub: string; children: ReactNode }) {
  const p = usePalette();
  const now = useNow(5000);
  return (
    <View style={{ alignItems: 'center', gap: 8 }}>
      <View style={{ alignItems: 'center' }}>
        <Txt size={13} weight="extrabold" color={p.primary} scale={false} style={{ letterSpacing: 1.2 }}>
          {label}
        </Txt>
        <Txt size={12} muted scale={false}>
          {sub}
        </Txt>
      </View>
      <View style={{ width: PHONE_W + 20, height: PHONE_H + 20, borderRadius: 52, backgroundColor: '#14232A', padding: 10, shadowColor: '#000', shadowOpacity: 0.25, shadowRadius: 30, shadowOffset: { width: 0, height: 14 } }}>
        <View style={{ flex: 1, borderRadius: 42, overflow: 'hidden', backgroundColor: p.bg }}>
          <Row between style={{ height: 34, paddingHorizontal: 26, backgroundColor: p.bg }}>
            <Txt size={13} weight="bold" scale={false}>
              {fmtTime(now)}
            </Txt>
            <View style={{ width: 90, height: 22, borderRadius: 11, backgroundColor: '#14232A' }} />
            <Row gap={5}>
              <Icon name="bluetooth" size={13} color={p.text} />
              <Icon name="battery" size={15} color={p.text} />
            </Row>
          </Row>
          <View style={{ flex: 1 }}>{children}</View>
        </View>
      </View>
    </View>
  );
}

/** Single-phone frame for medium-width web screens (centered device). */
export function DeviceFrame({ children }: { children: ReactNode }) {
  const p = usePalette();
  const { width, height } = useWindowDimensions();
  if (Platform.OS !== 'web' || width < 520) return <View style={{ flex: 1 }}>{children}</View>;
  const h = Math.min(900, height - 40);
  return (
    <View style={{ flex: 1, backgroundColor: '#0B1A20', alignItems: 'center', justifyContent: 'center' }}>
      <View style={{ width: Math.round(h * 0.47), height: h, borderRadius: 48, backgroundColor: '#14232A', padding: 10 }}>
        <View style={{ flex: 1, borderRadius: 38, overflow: 'hidden', backgroundColor: p.bg }}>{children}</View>
      </View>
    </View>
  );
}

export { ScrollView };
