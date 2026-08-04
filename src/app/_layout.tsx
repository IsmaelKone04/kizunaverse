import 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useReduceMotion } from '@/hooks';
import { useCustomQuestions, useHost, useProfile, useReports, useSettings } from '@/store';

export default function RootLayout() {
  const hydrateSettings = useSettings((s) => s.hydrate);
  const hydrateProfile = useProfile((s) => s.hydrate);
  const hydrateQuestions = useCustomQuestions((s) => s.hydrate);
  const hydrateSeen = useHost((s) => s.hydrateSeen);
  const hydrateReports = useReports((s) => s.hydrate);
  // Read once here so the mirror in `@/animations` is set for the whole app.
  useReduceMotion();

  useEffect(() => {
    void hydrateSettings();
    void hydrateProfile();
    void hydrateQuestions();
    void hydrateSeen();
    void hydrateReports();
  }, [hydrateSettings, hydrateProfile, hydrateQuestions, hydrateSeen, hydrateReports]);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <Stack
          screenOptions={{
            headerShown: false,
            animation: 'fade',
            contentStyle: { backgroundColor: '#0B0B14' },
          }}
        />
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
