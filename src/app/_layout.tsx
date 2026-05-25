import 'react-native-gesture-handler';
import { useEffect } from 'react';
import { Stack } from 'expo-router';
import { GestureHandlerRootView } from 'react-native-gesture-handler';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { useProfile, useSettings } from '@/store';

export default function RootLayout() {
  const hydrateSettings = useSettings((s) => s.hydrate);
  const hydrateProfile = useProfile((s) => s.hydrate);

  useEffect(() => {
    void hydrateSettings();
    void hydrateProfile();
  }, [hydrateSettings, hydrateProfile]);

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
