import { LinearGradient } from 'expo-linear-gradient';
import type { ReactNode } from 'react';
import { StyleSheet, Text, View, type ViewStyle } from 'react-native';
import { SafeAreaView, type Edge } from 'react-native-safe-area-context';
import { StatusBar } from 'expo-status-bar';
import { useTheme } from '@/hooks';
import { SPACING } from '@/themes';

interface GradientBackgroundProps {
  children: ReactNode;
  style?: ViewStyle;
}

/** Full-screen themed gradient with a faint decorative motif (spec §10/§11). */
export function GradientBackground({ children, style }: GradientBackgroundProps) {
  const theme = useTheme();
  return (
    <LinearGradient colors={theme.gradient} style={[StyleSheet.absoluteFill, style]}>
      <View pointerEvents="none" style={styles.motifWrap}>
        <Text style={[styles.motif, { color: theme.colors.primary }]}>{theme.motif}</Text>
      </View>
      {children}
    </LinearGradient>
  );
}

interface ScreenProps {
  children: ReactNode;
  edges?: Edge[];
  padded?: boolean;
}

export function Screen({ children, edges = ['top', 'bottom'], padded = true }: ScreenProps) {
  return (
    <GradientBackground>
      <StatusBar style="light" />
      <SafeAreaView style={styles.safe} edges={edges}>
        <View style={[styles.content, padded && styles.padded]}>{children}</View>
      </SafeAreaView>
    </GradientBackground>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1 },
  content: { flex: 1 },
  padded: { paddingHorizontal: SPACING.lg },
  // Anchored to the bottom-right corner rather than the top-right: at 220 px
  // it used to sit right behind the headings, and on the lighter themes it
  // showed through them.
  motifWrap: {
    position: 'absolute',
    right: -60,
    bottom: -40,
  },
  motif: {
    fontSize: 220,
    opacity: 0.04,
  },
});
