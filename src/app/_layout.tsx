import {
  PlusJakartaSans_400Regular,
  PlusJakartaSans_500Medium,
  PlusJakartaSans_600SemiBold,
  PlusJakartaSans_700Bold,
  PlusJakartaSans_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/plus-jakarta-sans';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { useEffect, useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { LogoMark } from '@/components/Logo';
import { useSimulationEngine, useSpeechOutput } from '@/sim/engine';
import { useStore } from '@/store/useStore';
import { usePalette } from '@/theme';

function useHydrated() {
  const [ok, setOk] = useState(useStore.persist.hasHydrated());
  useEffect(() => {
    const unsub = useStore.persist.onFinishHydration(() => setOk(true));
    if (useStore.persist.hasHydrated()) setOk(true);
    return unsub;
  }, []);
  return ok;
}

function Engine() {
  useSimulationEngine();
  useSpeechOutput();
  return null;
}

export default function RootLayout() {
  const [fonts] = useFonts({ PlusJakartaSans_400Regular, PlusJakartaSans_500Medium, PlusJakartaSans_600SemiBold, PlusJakartaSans_700Bold, PlusJakartaSans_800ExtraBold });
  const hydrated = useHydrated();
  const p = usePalette();
  const theme = useStore((s) => s.settings.theme);
  if (!fonts || !hydrated) {
    return (
      <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F3F7F8', gap: 18 }}>
        <LogoMark size={72} />
        <ActivityIndicator color="#0F6378" />
      </View>
    );
  }
  return (
    <SafeAreaProvider>
      <StatusBar style={theme === 'dark' ? 'light' : 'dark'} />
      <Engine />
      <SafeAreaView style={{ flex: 1, backgroundColor: p.bg }} edges={['top', 'bottom']}>
        <Stack screenOptions={{ headerShown: false, contentStyle: { backgroundColor: p.bg } }} />
      </SafeAreaView>
    </SafeAreaProvider>
  );
}
