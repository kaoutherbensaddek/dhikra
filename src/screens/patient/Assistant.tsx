import { useEffect, useRef, useState } from 'react';
import { Animated, Platform, Pressable, ScrollView, TextInput, View } from 'react-native';
import { Icon } from '@/components/Icon';
import { Chip, Row, SimBadge, Txt } from '@/components/ui';
import { Screen, useNav, useOverlay, type ScreenProps } from '@/nav/Phone';
import { answer, SUGGESTIONS, type AssistantReply } from '@/sim/assistant';
import { useStore } from '@/store/useStore';
import { font, radius, usePalette, useLang, useT } from '@/theme';
import { SosConfirm } from './Emergency';

export function AssistantScreen({ params }: ScreenProps) {
  const p = usePalette();
  const t = useT();
  const lang = useLang();
  const nav = useNav();
  const overlay = useOverlay();
  const chat = useStore((s) => s.chat);
  const pushChat = useStore((s) => s.pushChat);
  const say = useStore((s) => s.say);
  const startNav = useStore((s) => s.startNav);
  const startCall = useStore((s) => s.startCall);
  const openComfort = useStore((s) => s.openComfort);
  const [listening, setListening] = useState(false);
  const [text, setText] = useState('');
  const pulse = useRef(new Animated.Value(0)).current;
  const scroll = useRef<{ scrollToEnd: (o?: { animated?: boolean }) => void } | null>(null);

  useEffect(() => {
    if (!listening) return;
    const l = Animated.loop(Animated.sequence([Animated.timing(pulse, { toValue: 1, duration: 700, useNativeDriver: Platform.OS !== 'web' }), Animated.timing(pulse, { toValue: 0, duration: 700, useNativeDriver: Platform.OS !== 'web' })]));
    l.start();
    return () => l.stop();
  }, [listening, pulse]);

  const run = (q: string) => {
    if (!q.trim()) return;
    setListening(false);
    pushChat({ from: 'user', text: q });
    const r: AssistantReply = answer(q);
    setTimeout(() => {
      pushChat({ from: 'assistant', text: r.text });
      if (r.action.type !== 'sos') say(r.text);
      act(r);
      setTimeout(() => scroll.current?.scrollToEnd({ animated: true }), 50);
    }, 650);
  };

  const act = (r: AssistantReply) => {
    const a = r.action;
    setTimeout(() => {
      if (a.type === 'nav') nav.push(a.screen, a.params);
      if (a.type === 'startNav') {
        const res = startNav(a.placeId);
        if (res.ok) nav.push('navigate');
        else overlay.toast(res.reason ?? 'Cannot start guidance', 'warning');
      }
      if (a.type === 'call') startCall(a.personId);
      if (a.type === 'comfort') {
        openComfort();
        nav.push('comfort', { fromAssistant: true });
      }
      if (a.type === 'sos') {
        say(r.text);
        overlay.sheet(<SosConfirm source="assistant" onDone={() => overlay.sheet(null)} />);
      }
    }, a.type === 'nav' || a.type === 'startNav' || a.type === 'comfort' ? 2800 : 200);
  };

  useEffect(() => {
    if (typeof params.ask === 'string') {
      setListening(true);
      const id = setTimeout(() => run(params.ask as string), 1300);
      return () => clearTimeout(id);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [params.ask]);

  return (
    <Screen title={t('askDhikra')} big scroll={false} padded={false}>
      <ScrollView ref={scroll as never} style={{ flex: 1 }} contentContainerStyle={{ padding: 16, gap: 10, paddingBottom: 20 }} onContentSizeChange={() => scroll.current?.scrollToEnd({ animated: false })}>
        {chat.length === 0 && (
          <View style={{ alignItems: 'center', gap: 8, paddingVertical: 10 }}>
            <Txt size={18} weight="bold" center>
              {lang === 'en' ? 'How can I help you, Ahmed?' : lang === 'fr' ? 'Comment puis-je vous aider, Ahmed ?' : 'كيف أساعدك يا أحمد؟'}
            </Txt>
            <SimBadge label="Speech recognition simulated · tap a phrase or type" />
          </View>
        )}
        {chat.map((m) => (
          <View key={m.id} style={{ alignSelf: m.from === 'user' ? 'flex-end' : 'flex-start', maxWidth: '86%', backgroundColor: m.from === 'user' ? p.primary : p.surface, borderRadius: 20, borderBottomRightRadius: m.from === 'user' ? 6 : 20, borderBottomLeftRadius: m.from === 'user' ? 20 : 6, padding: 13, borderWidth: m.from === 'user' ? 0 : 1, borderColor: p.border }}>
            {m.from === 'assistant' && (
              <Row gap={6} style={{ marginBottom: 4 }}>
                <Icon name="ear" size={13} color={p.accent} />
                <Txt size={11} weight="bold" color={p.accent} scale={false}>
                  DHIKRA
                </Txt>
              </Row>
            )}
            <Txt size={17} color={m.from === 'user' ? p.primaryText : p.text}>
              {m.text}
            </Txt>
          </View>
        ))}
      </ScrollView>
      <View style={{ paddingHorizontal: 16, paddingBottom: 96, gap: 10, borderTopWidth: 1, borderTopColor: p.border, paddingTop: 10, backgroundColor: p.bg }}>
        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8 }}>
          {SUGGESTIONS[lang].map((s) => (
            <Chip key={s} label={s} onPress={() => run(s)} />
          ))}
        </ScrollView>
        <Row gap={10}>
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={listening ? t('listening') : t('tapToSpeak')}
            placeholderTextColor={p.textFaint}
            onSubmitEditing={() => {
              run(text);
              setText('');
            }}
            accessibilityLabel="Message"
            style={{ flex: 1, fontFamily: font.medium, fontSize: 16, color: p.text, backgroundColor: p.surface, borderRadius: radius.pill, borderWidth: 1, borderColor: p.border, paddingHorizontal: 16, paddingVertical: 12 }}
          />
          {text ? (
            <Pressable accessibilityRole="button" accessibilityLabel="Send" onPress={() => { run(text); setText(''); }} style={{ width: 52, height: 52, borderRadius: 26, backgroundColor: p.primary, alignItems: 'center', justifyContent: 'center' }}>
              <Icon name="send" size={22} color="#fff" />
            </Pressable>
          ) : (
            <Pressable accessibilityRole="button" accessibilityLabel="Microphone" onPress={() => setListening((x) => !x)}>
              <Animated.View style={{ width: 60, height: 60, borderRadius: 30, backgroundColor: listening ? p.danger : p.accent, alignItems: 'center', justifyContent: 'center', transform: [{ scale: pulse.interpolate({ inputRange: [0, 1], outputRange: [1, 1.12] }) }] }}>
                <Icon name="mic" size={28} color="#fff" />
              </Animated.View>
            </Pressable>
          )}
        </Row>
        {listening && (
          <Txt size={13} muted center>
            {t('listening')} {lang === 'en' ? '(simulated — choose a phrase above)' : ''}
          </Txt>
        )}
      </View>
    </Screen>
  );
}
