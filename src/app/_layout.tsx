import 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import * as ScreenOrientation from 'expo-screen-orientation';
import { useReduceMotion } from '@/hooks';
import {
  useCustomQuestions,
  useExplanationOverrides,
  useHost,
  useProfile,
  useReports,
  useSettings,
} from '@/store';

export default function RootLayout() {
  const hydrateSettings = useSettings((s) => s.hydrate);
  const hydrateProfile = useProfile((s) => s.hydrate);
  const hydrateQuestions = useCustomQuestions((s) => s.hydrate);
  const hydrateSeen = useHost((s) => s.hydrateSeen);
  const hydrateReports = useReports((s) => s.hydrate);
  const hydrateExplanations = useExplanationOverrides((s) => s.hydrate);
  // Read once here so the mirror in `@/animations` is set for the whole app.
  useReduceMotion();

  useEffect(() => {
    void hydrateSettings();
    void hydrateProfile();
    void hydrateQuestions();
    void hydrateSeen();
    void hydrateReports();
    void hydrateExplanations();
  }, [
    hydrateSettings,
    hydrateProfile,
    hydrateQuestions,
    hydrateSeen,
    hydrateReports,
    hydrateExplanations,
  ]);

  // `app.json` no longer hard-locks portrait (the MC screen needs to rotate),
  // so the default gets set once here instead. Only that one screen unlocks
  // it — see `useLandscapeMode`.
  useEffect(() => {
    void ScreenOrientation.lockAsync(ScreenOrientation.OrientationLock.PORTRAIT_UP);
  }, []);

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
