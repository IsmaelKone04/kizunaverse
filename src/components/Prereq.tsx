import { Ionicons } from '@expo/vector-icons';
import { Linking, Platform, StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import { SPACING } from '@/themes';
import { Button } from './Button';
import { Card } from './Card';
import { Txt } from './Txt';

/**
 * Android exposes these as settings intents. They are not part of any contract,
 * so a failure falls back to the generic settings screen rather than throwing.
 */
async function openAndroidSettings(action: string): Promise<void> {
  if (Platform.OS !== 'android') return Linking.openSettings();
  try {
    await Linking.sendIntent(action);
  } catch {
    await Linking.openSettings().catch(() => undefined);
  }
}

interface NoticeProps {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
  action: string;
  intent: string;
  color: string;
}

function Notice({ icon, title, body, action, intent, color }: NoticeProps) {
  return (
    <Card style={StyleSheet.flatten([styles.card, { borderColor: color }])}>
      <View style={styles.head}>
        <Ionicons name={icon} size={22} color={color} />
        <Txt variant="label" style={{ color }}>
          {title}
        </Txt>
      </View>
      <Txt variant="body" tone="muted">
        {body}
      </Txt>
      <Button
        label={action}
        icon="settings-outline"
        variant="secondary"
        size="sm"
        full
        onPress={() => void openAndroidSettings(intent)}
      />
    </Card>
  );
}

/**
 * The prerequisite of the entire game, which used to be a grey caption placed
 * *below* the launch button — after the point where it mattered.
 */
export function HotspotNotice() {
  const theme = useTheme();
  return (
    <Notice
      icon="radio"
      color={theme.colors.warning}
      title="AVANT DE LANCER LE SALON"
      body="Activez le partage de connexion (hotspot) de ce téléphone. C’est lui qui crée le réseau local du jeu : sans lui, personne ne pourra se connecter."
      action="Ouvrir le partage de connexion"
      intent="android.settings.TETHER_SETTINGS"
    />
  );
}

/** The same warning from the other side — it only existed on the host's screen. */
export function WifiNotice() {
  const theme = useTheme();
  return (
    <Notice
      icon="wifi"
      color={theme.colors.warning}
      title="AVANT DE SCANNER"
      body="Rejoignez d’abord le Wi-Fi partagé par le téléphone de l’hôte. Tant que vous êtes sur un autre réseau, ni le QR code ni la recherche automatique ne trouveront le salon."
      action="Ouvrir les réglages Wi-Fi"
      intent="android.settings.WIFI_SETTINGS"
    />
  );
}

const styles = StyleSheet.create({
  card: { gap: SPACING.sm, borderWidth: 1.5 },
  head: { flexDirection: 'row', alignItems: 'center', gap: SPACING.sm },
});
