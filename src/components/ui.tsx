import { type ReactNode } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { font, radius, usePalette, type Palette, type Weight } from '@/theme';
import { useStore } from '@/store/useStore';
import { Icon } from './Icon';

export function Txt({
  children,
  size = 15,
  weight = 'regular',
  color,
  muted,
  faint,
  center,
  style,
  lines,
  scale = true,
}: {
  children: ReactNode;
  size?: number;
  weight?: Weight;
  color?: string;
  muted?: boolean;
  faint?: boolean;
  center?: boolean;
  style?: StyleProp<TextStyle>;
  lines?: number;
  scale?: boolean;
}) {
  const p = usePalette();
  const lang = useStore((s) => s.settings.lang);
  const ts = useStore((s) => s.settings.textScale);
  const k = scale ? ts : 1;
  return (
    <Text
      numberOfLines={lines}
      style={[
        {
          fontFamily: font[weight],
          fontSize: size * k,
          lineHeight: Math.round(size * k * 1.32),
          color: color ?? (muted ? p.textMuted : faint ? p.textFaint : p.text),
          textAlign: center ? 'center' : lang === 'ar' ? 'right' : 'left',
          writingDirection: lang === 'ar' ? 'rtl' : 'ltr',
        },
        style,
      ]}
    >
      {children}
    </Text>
  );
}

export function Card({ children, style, onPress, padded = true, tone }: { children: ReactNode; style?: StyleProp<ViewStyle>; onPress?: () => void; padded?: boolean; tone?: string }) {
  const p = usePalette();
  const base: ViewStyle = {
    backgroundColor: tone ?? p.surface,
    borderRadius: radius.lg,
    borderWidth: 1,
    borderColor: p.border,
    padding: padded ? 14 : 0,
  };
  if (onPress)
    return (
      <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => [base, style, pressed && { opacity: 0.85, transform: [{ scale: 0.99 }] }]}>
        {children}
      </Pressable>
    );
  return <View style={[base, style]}>{children}</View>;
}

type BtnKind = 'primary' | 'secondary' | 'ghost' | 'danger' | 'success' | 'soft';

export function Button({
  label,
  onPress,
  kind = 'primary',
  icon,
  size = 'md',
  disabled,
  style,
  full,
  testID,
}: {
  label: string;
  onPress?: () => void;
  kind?: BtnKind;
  icon?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
  disabled?: boolean;
  style?: StyleProp<ViewStyle>;
  full?: boolean;
  testID?: string;
}) {
  const p = usePalette();
  const c = btnColors(p, kind);
  const pad = { sm: [7, 12], md: [11, 16], lg: [15, 20], xl: [20, 22] }[size];
  const fs = { sm: 13, md: 15, lg: 17, xl: 20 }[size];
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityLabel={label}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        {
          backgroundColor: c.bg,
          borderColor: c.border,
          borderWidth: 1,
          paddingVertical: pad[0],
          paddingHorizontal: pad[1],
          borderRadius: size === 'xl' || size === 'lg' ? radius.lg : radius.md,
          flexDirection: 'row',
          alignItems: 'center',
          justifyContent: 'center',
          gap: 8,
          opacity: disabled ? 0.45 : pressed ? 0.85 : 1,
          alignSelf: full ? 'stretch' : 'auto',
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {icon ? <Icon name={icon} size={fs + 4} color={c.fg} /> : null}
      <Txt size={fs} weight="semibold" color={c.fg} center>
        {label}
      </Txt>
    </Pressable>
  );
}

function btnColors(p: Palette, k: BtnKind) {
  switch (k) {
    case 'primary':
      return { bg: p.primary, fg: p.primaryText, border: p.primary };
    case 'secondary':
      return { bg: p.surface, fg: p.primary, border: p.border };
    case 'ghost':
      return { bg: 'transparent', fg: p.primary, border: 'transparent' };
    case 'danger':
      return { bg: p.danger, fg: '#fff', border: p.danger };
    case 'success':
      return { bg: p.success, fg: '#fff', border: p.success };
    case 'soft':
      return { bg: p.primarySoft, fg: p.primary, border: p.primarySoft };
  }
}

export function IconButton({ icon, onPress, color, bg, size = 40, label }: { icon: string; onPress?: () => void; color?: string; bg?: string; size?: number; label: string }) {
  const p = usePalette();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      onPress={onPress}
      hitSlop={6}
      style={({ pressed }) => ({ width: size, height: size, borderRadius: size / 2, backgroundColor: bg ?? p.surface2, alignItems: 'center', justifyContent: 'center', opacity: pressed ? 0.7 : 1 })}
    >
      <Icon name={icon} size={size * 0.5} color={color ?? p.text} />
    </Pressable>
  );
}

export function Badge({ label, fg, bg, icon, size = 'sm' }: { label: string; fg: string; bg: string; icon?: string; size?: 'xs' | 'sm' }) {
  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 4, backgroundColor: bg, paddingHorizontal: size === 'xs' ? 6 : 8, paddingVertical: size === 'xs' ? 2 : 3, borderRadius: radius.pill, alignSelf: 'flex-start' }}>
      {icon ? <Icon name={icon} size={size === 'xs' ? 11 : 13} color={fg} /> : null}
      <Txt size={size === 'xs' ? 10.5 : 12} weight="semibold" color={fg} scale={false}>
        {label}
      </Txt>
    </View>
  );
}

export function SimBadge({ label = 'Simulated' }: { label?: string }) {
  const p = usePalette();
  return <Badge label={label} fg={p.sim} bg={p.simSoft} icon="flask" size="xs" />;
}

export function Row({ children, gap = 10, style, wrap, between, align = 'center' }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle>; wrap?: boolean; between?: boolean; align?: ViewStyle['alignItems'] }) {
  return <View style={[{ flexDirection: 'row', alignItems: align, gap, flexWrap: wrap ? 'wrap' : 'nowrap', justifyContent: between ? 'space-between' : 'flex-start' }, style]}>{children}</View>;
}

export function Col({ children, gap = 10, style }: { children: ReactNode; gap?: number; style?: StyleProp<ViewStyle> }) {
  return <View style={[{ gap }, style]}>{children}</View>;
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  const p = usePalette();
  return (
    <Row between style={{ marginTop: 6 }}>
      <Txt size={13} weight="bold" color={p.textMuted} style={{ letterSpacing: 0.6, textTransform: 'uppercase' }}>
        {title}
      </Txt>
      {action ? (
        <Pressable onPress={onAction} hitSlop={8}>
          <Txt size={13} weight="semibold" color={p.primary}>
            {action}
          </Txt>
        </Pressable>
      ) : null}
    </Row>
  );
}

export function ListRow({ icon, iconColor, iconBg, title, subtitle, right, onPress, avatar }: { icon?: string; iconColor?: string; iconBg?: string; title: string; subtitle?: string; right?: ReactNode; onPress?: () => void; avatar?: ReactNode }) {
  const p = usePalette();
  const inner = (
    <Row gap={12} style={{ paddingVertical: 10 }}>
      {avatar ?? (icon ? (
        <View style={{ width: 38, height: 38, borderRadius: 12, backgroundColor: iconBg ?? p.primarySoft, alignItems: 'center', justifyContent: 'center' }}>
          <Icon name={icon} size={19} color={iconColor ?? p.primary} />
        </View>
      ) : null)}
      <View style={{ flex: 1 }}>
        <Txt size={15} weight="semibold">
          {title}
        </Txt>
        {subtitle ? (
          <Txt size={12.5} muted>
            {subtitle}
          </Txt>
        ) : null}
      </View>
      {right ?? (onPress ? <Icon name="right" size={18} color={p.textFaint} /> : null)}
    </Row>
  );
  if (!onPress) return inner;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" style={({ pressed }) => ({ opacity: pressed ? 0.7 : 1 })}>
      {inner}
    </Pressable>
  );
}

export function Divider() {
  const p = usePalette();
  return <View style={{ height: StyleSheet.hairlineWidth, backgroundColor: p.border }} />;
}

export function Toggle({ value, onChange, label, sub }: { value: boolean; onChange: (v: boolean) => void; label?: string; sub?: string }) {
  const p = usePalette();
  const sw = (
    <Pressable
      accessibilityRole="switch"
      accessibilityState={{ checked: value }}
      onPress={() => onChange(!value)}
      style={{ width: 48, height: 28, borderRadius: 14, backgroundColor: value ? p.accent : p.border, padding: 3, justifyContent: 'center' }}
    >
      <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: '#fff', transform: [{ translateX: value ? 20 : 0 }] }} />
    </Pressable>
  );
  if (!label) return sw;
  return (
    <Row between style={{ paddingVertical: 8 }}>
      <View style={{ flex: 1, paddingRight: 10 }}>
        <Txt size={15} weight="medium">
          {label}
        </Txt>
        {sub ? (
          <Txt size={12} muted>
            {sub}
          </Txt>
        ) : null}
      </View>
      {sw}
    </Row>
  );
}

export function Field({ label, value, onChange, placeholder, multiline, error, keyboard }: { label: string; value: string; onChange: (s: string) => void; placeholder?: string; multiline?: boolean; error?: string; keyboard?: 'default' | 'numeric' | 'phone-pad' }) {
  const p = usePalette();
  return (
    <View style={{ gap: 5 }}>
      <Txt size={12.5} weight="semibold" muted>
        {label}
      </Txt>
      <TextInput
        value={value}
        onChangeText={onChange}
        placeholder={placeholder}
        placeholderTextColor={p.textFaint}
        multiline={multiline}
        keyboardType={keyboard}
        accessibilityLabel={label}
        style={{
          fontFamily: font.regular,
          fontSize: 15,
          color: p.text,
          backgroundColor: p.surface2,
          borderRadius: radius.md,
          borderWidth: 1,
          borderColor: error ? p.danger : p.border,
          paddingHorizontal: 12,
          paddingVertical: 10,
          minHeight: multiline ? 74 : undefined,
          textAlignVertical: multiline ? 'top' : 'center',
        }}
      />
      {error ? (
        <Txt size={12} color={p.danger}>
          {error}
        </Txt>
      ) : null}
    </View>
  );
}

export function Segmented<T extends string>({ options, value, onChange }: { options: { value: T; label: string }[]; value: T; onChange: (v: T) => void }) {
  const p = usePalette();
  return (
    <Row gap={4} style={{ backgroundColor: p.surface2, padding: 4, borderRadius: radius.md }}>
      {options.map((o) => (
        <Pressable key={o.value} accessibilityRole="button" onPress={() => onChange(o.value)} style={{ flex: 1, paddingVertical: 7, borderRadius: radius.sm, backgroundColor: value === o.value ? p.surface : 'transparent', alignItems: 'center' }}>
          <Txt size={13} weight={value === o.value ? 'bold' : 'medium'} color={value === o.value ? p.primary : p.textMuted} center scale={false}>
            {o.label}
          </Txt>
        </Pressable>
      ))}
    </Row>
  );
}

export function Chip({ label, active, onPress, icon }: { label: string; active?: boolean; onPress?: () => void; icon?: string }) {
  const p = usePalette();
  return (
    <Pressable accessibilityRole="button" onPress={onPress} style={({ pressed }) => ({ flexDirection: 'row', alignItems: 'center', gap: 6, paddingHorizontal: 12, paddingVertical: 7, borderRadius: radius.pill, borderWidth: 1, borderColor: active ? p.primary : p.border, backgroundColor: active ? p.primarySoft : p.surface, opacity: pressed ? 0.75 : 1 })}>
      {icon ? <Icon name={icon} size={14} color={active ? p.primary : p.textMuted} /> : null}
      <Txt size={13} weight="semibold" color={active ? p.primary : p.textMuted} scale={false}>
        {label}
      </Txt>
    </Pressable>
  );
}

export function Stepper({ value, onChange, min = 0, max = 999, step = 1, format }: { value: number; onChange: (n: number) => void; min?: number; max?: number; step?: number; format?: (n: number) => string }) {
  const p = usePalette();
  return (
    <Row gap={8}>
      <IconButton icon="minus" label="Decrease" size={32} onPress={() => onChange(Math.max(min, value - step))} />
      <Txt size={15} weight="bold" style={{ minWidth: 54 }} center color={p.text}>
        {format ? format(value) : String(value)}
      </Txt>
      <IconButton icon="plus" label="Increase" size={32} onPress={() => onChange(Math.min(max, value + step))} />
    </Row>
  );
}

export function TimeInput({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const [h, m] = value.split(':').map(Number);
  const set = (hh: number, mm: number) => onChange(`${String((hh + 24) % 24).padStart(2, '0')}:${String((mm + 60) % 60).padStart(2, '0')}`);
  return (
    <Row gap={14}>
      <Stepper value={h} onChange={(v) => set(v, m)} min={0} max={23} format={(n) => String(n).padStart(2, '0') + ' h'} />
      <Stepper value={m} onChange={(v) => set(h, v)} min={0} max={55} step={5} format={(n) => String(n).padStart(2, '0') + ' m'} />
    </Row>
  );
}

export function EmptyState({ icon, title, body }: { icon: string; title: string; body?: string }) {
  const p = usePalette();
  return (
    <View style={{ alignItems: 'center', padding: 24, gap: 8 }}>
      <View style={{ width: 56, height: 56, borderRadius: 28, backgroundColor: p.accentSoft, alignItems: 'center', justifyContent: 'center' }}>
        <Icon name={icon} size={26} color={p.accent} />
      </View>
      <Txt size={16} weight="bold" center>
        {title}
      </Txt>
      {body ? (
        <Txt size={13} muted center>
          {body}
        </Txt>
      ) : null}
    </View>
  );
}

export function Progress({ value, color, height = 8 }: { value: number; color?: string; height?: number }) {
  const p = usePalette();
  return (
    <View style={{ height, backgroundColor: p.surface2, borderRadius: height, overflow: 'hidden' }}>
      <View style={{ width: `${Math.max(0, Math.min(100, value * 100))}%`, height, backgroundColor: color ?? p.accent, borderRadius: height }} />
    </View>
  );
}

export function Banner({ tone, icon, title, body, children }: { tone: 'info' | 'warning' | 'danger' | 'success' | 'sim'; icon?: string; title: string; body?: string; children?: ReactNode }) {
  const p = usePalette();
  const c = { info: [p.info, p.infoSoft], warning: [p.warning, p.warningSoft], danger: [p.danger, p.dangerSoft], success: [p.success, p.successSoft], sim: [p.sim, p.simSoft] }[tone];
  return (
    <View style={{ backgroundColor: c[1], borderRadius: radius.md, padding: 12, gap: 6 }}>
      <Row gap={8} align="flex-start">
        {icon ? <Icon name={icon} size={18} color={c[0]} /> : null}
        <View style={{ flex: 1, gap: 2 }}>
          <Txt size={14} weight="bold" color={c[0]}>
            {title}
          </Txt>
          {body ? (
            <Txt size={12.5} color={p.text}>
              {body}
            </Txt>
          ) : null}
        </View>
      </Row>
      {children}
    </View>
  );
}

export function Stat({ label, value, unit, sub, tone }: { label: string; value: string; unit?: string; sub?: string; tone?: string }) {
  const p = usePalette();
  return (
    <View style={{ gap: 2 }}>
      <Txt size={12} weight="semibold" muted>
        {label}
      </Txt>
      <Row gap={4} align="flex-end">
        <Txt size={24} weight="extrabold" color={tone ?? p.text} scale={false}>
          {value}
        </Txt>
        {unit ? (
          <Txt size={12} muted style={{ marginBottom: 4 }} scale={false}>
            {unit}
          </Txt>
        ) : null}
      </Row>
      {sub ? (
        <Txt size={11.5} faint scale={false}>
          {sub}
        </Txt>
      ) : null}
    </View>
  );
}
