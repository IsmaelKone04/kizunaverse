import QRCode from 'react-native-qrcode-svg';
import { StyleSheet, View } from 'react-native';
import { useTheme } from '@/hooks';
import { isHotspotGateway } from '@/network';
import type { SessionInfo } from '@/types';
import { RADIUS, SPACING } from '@/themes';
import { Card } from './Card';
import { Txt } from './Txt';

interface SessionShareProps {
  session: SessionInfo;
}

/** Displays the QR code + session code + IP/port for players to join (spec §4). */
export function SessionShare({ session }: SessionShareProps) {
  const theme = useTheme();
  return (
    <Card glow style={styles.card}>
      <Txt variant="label" tone="muted">
        CODE DE SESSION
      </Txt>
      <Txt variant="title" tone="primary" style={{ letterSpacing: 2 }}>
        {session.code}
      </Txt>

      <View style={styles.qrWrap}>
        <QRCode
          value={session.uri}
          size={180}
          backgroundColor="#FFFFFF"
          color="#0B0B14"
          quietZone={10}
        />
      </View>

      <View style={[styles.ipBox, { backgroundColor: theme.colors.surfaceAlt }]}>
        <Txt variant="caption" tone="muted">
          ADRESSE LOCALE
        </Txt>
        <Txt variant="subtitle" style={{ fontVariant: ['tabular-nums'] }}>
          {session.ip}:{session.port}
        </Txt>
      </View>

      {isHotspotGateway(session.ip) ? null : (
        <View style={[styles.warnBox, { backgroundColor: theme.colors.surfaceAlt }]}>
          <Txt variant="caption" tone="warning" center>
            Cette adresse n’est pas celle de votre partage de connexion. Coupez le Wi-Fi
            auquel vous êtes connecté : sinon les joueurs de votre hotspot ne pourront pas
            vous rejoindre.
          </Txt>
        </View>
      )}

      <Txt variant="caption" tone="muted" center>
        Connectez-vous au hotspot Wi-Fi de l’hôte, puis scannez ce QR code ou saisissez l’adresse.
      </Txt>
    </Card>
  );
}

const styles = StyleSheet.create({
  card: { alignItems: 'center', gap: SPACING.sm },
  qrWrap: {
    backgroundColor: '#FFFFFF',
    padding: SPACING.md,
    borderRadius: RADIUS.md,
    marginVertical: SPACING.sm,
  },
  ipBox: {
    alignItems: 'center',
    paddingVertical: SPACING.sm,
    paddingHorizontal: SPACING.xl,
    borderRadius: RADIUS.md,
    gap: 2,
  },
  warnBox: {
    padding: SPACING.sm,
    borderRadius: RADIUS.md,
  },
});
