import { useEffect, useRef, useState } from 'react';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { CameraView, useCameraPermissions } from 'expo-camera';
import { ScrollView, StyleSheet, View } from 'react-native';
import {
  Avatar,
  Button,
  Card,
  Field,
  Header,
  Screen,
  Txt,
  WifiNotice,
} from '@/components';
import { useApplyTheme, useTheme } from '@/hooks';
import { AVATARS } from '@/constants';
import { useClient, useSettings } from '@/store';
import { DEFAULT_PORT } from '@/constants';
import { scanForHost } from '@/network';
import { parseSessionUri } from '@/utils';
import { SPACING, RADIUS } from '@/themes';
import { Pressable } from 'react-native';

export function JoinScreen() {
  useApplyTheme('default');
  const router = useRouter();
  const theme = useTheme();
  const { playerName, avatar, lastSession, setName, setAvatar, rememberSession } = useSettings();
  const join = useClient((s) => s.join);
  const { auto } = useLocalSearchParams<{ auto?: string }>();

  const [ip, setIp] = useState(lastSession?.ip ?? '');
  const [port, setPort] = useState(String(lastSession?.port ?? DEFAULT_PORT));
  const [scanning, setScanning] = useState(false);
  const [connecting, setConnecting] = useState(false);
  const [lanScanning, setLanScanning] = useState(false);
  const [scanPercent, setScanPercent] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [permission, requestPermission] = useCameraPermissions();

  const connect = async (
    targetIp: string,
    targetPort: number,
    allowFallback = true,
  ): Promise<void> => {
    const name = playerName.trim() || 'Joueur';
    setConnecting(true);
    setError(null);
    try {
      await join({ ip: targetIp, port: targetPort, name, avatar });
      // Remembered only once it actually worked — an address that failed is
      // worth nothing to offer again.
      rememberSession({
        ip: targetIp,
        port: targetPort,
        code: useClient.getState().sessionCode,
      });
      router.replace('/play-room');
    } catch (e) {
      // The address the host advertises may be the one of another network it is
      // also connected to. Before giving up, look for the salon on our own
      // subnet — that covers hotspots with an unusual gateway too.
      if (allowFallback) {
        setLanScanning(true);
        setScanPercent(0);
        const found = await scanForHost(setScanPercent).catch(() => null);
        setLanScanning(false);
        if (found && (found.ip !== targetIp || found.port !== targetPort)) {
          await connect(found.ip, found.port, false);
          return;
        }
      }
      setError((e as Error).message || 'Connexion impossible. Vérifiez le réseau.');
      setConnecting(false);
    }
  };

  // Arriving from the home screen's "rejoindre le dernier salon" shortcut.
  const autoTried = useRef(false);
  useEffect(() => {
    if (auto !== '1' || autoTried.current || !lastSession) return;
    autoTried.current = true;
    void connect(lastSession.ip, lastSession.port);
    // `connect` is recreated every render; the ref guard is what makes this
    // run exactly once.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [auto, lastSession]);

  const onManualConnect = () => {
    const parsed = parseSessionUri(ip) ?? { ip: ip.trim(), port: Number(port) || DEFAULT_PORT, code: '' };
    if (!parsed.ip) {
      setError('Adresse IP invalide.');
      return;
    }
    void connect(parsed.ip, parsed.port);
  };

  const onScan = (data: string) => {
    setScanning(false);
    const parsed = parseSessionUri(data);
    if (!parsed) {
      setError('QR Code non reconnu.');
      return;
    }
    setIp(parsed.ip);
    setPort(String(parsed.port));
    void connect(parsed.ip, parsed.port);
  };

  const autoFind = async () => {
    setLanScanning(true);
    setScanPercent(0);
    setError(null);
    try {
      // Up to twenty seconds of silence otherwise: `onProgress` existed but
      // nothing was listening to it.
      const found = await scanForHost(setScanPercent);
      if (found) {
        await connect(found.ip, found.port);
      } else {
        setError('Aucun hôte trouvé sur le réseau. Vérifiez le hotspot ou saisissez l’IP.');
      }
    } catch {
      setError('Échec de la recherche réseau.');
    } finally {
      setLanScanning(false);
    }
  };

  const openScanner = async () => {
    if (!permission?.granted) {
      const res = await requestPermission();
      if (!res.granted) {
        setError('Autorisation caméra refusée.');
        return;
      }
    }
    setError(null);
    setScanning(true);
  };

  if (scanning) {
    return (
      <Screen padded={false}>
        <CameraView
          style={StyleSheet.absoluteFill}
          facing="back"
          barcodeScannerSettings={{ barcodeTypes: ['qr'] }}
          onBarcodeScanned={({ data }) => onScan(data)}
        />
        <View style={styles.scanOverlay} pointerEvents="box-none">
          <View style={[styles.reticle, { borderColor: theme.colors.primary }]} />
          <Txt variant="subtitle" center style={styles.scanHint}>
            Scannez le QR Code de l’hôte
          </Txt>
          <Button label="Annuler" variant="secondary" onPress={() => setScanning(false)} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen>
      <Header title="Rejoindre une partie" subtitle="Connexion au salon local" />
      <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
        <WifiNotice />

        {lastSession ? (
          <Button
            label={
              connecting
                ? 'Connexion…'
                : `Reprendre le dernier salon (${lastSession.code || lastSession.ip})`
            }
            icon="time"
            variant="secondary"
            full
            loading={connecting}
            onPress={() => void connect(lastSession.ip, lastSession.port)}
          />
        ) : null}

        <Card style={styles.section}>
          <Field
            label="VOTRE PSEUDO"
            value={playerName}
            onChangeText={setName}
            placeholder="Entrez votre pseudo"
            maxLength={18}
          />
          <Txt variant="label" tone="muted">
            AVATAR
          </Txt>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.avatars}>
            {AVATARS.map((a) => (
              <Pressable key={a.id} onPress={() => setAvatar(a.id)}>
                <Avatar id={a.id} size={52} ring={a.id === avatar} dimmed={a.id !== avatar} />
              </Pressable>
            ))}
          </ScrollView>
        </Card>

        <Button label="Scanner le QR Code" icon="qr-code" size="lg" full onPress={openScanner} />
        <Button
          label={
            lanScanning
              ? `Recherche du salon… ${scanPercent}%`
              : 'Recherche automatique (LAN)'
          }
          icon="search"
          variant="secondary"
          full
          loading={lanScanning}
          onPress={autoFind}
        />

        <Card style={styles.section}>
          <Txt variant="label" tone="muted">
            OU SAISIR MANUELLEMENT
          </Txt>
          <Field
            label="ADRESSE IP DE L’HÔTE"
            value={ip}
            onChangeText={setIp}
            placeholder="192.168.43.1"
            keyboardType="numbers-and-punctuation"
            autoCapitalize="none"
          />
          <Field
            label="PORT"
            value={port}
            onChangeText={setPort}
            placeholder={String(DEFAULT_PORT)}
            keyboardType="number-pad"
          />
          <Button
            label={connecting ? 'Connexion…' : 'Se connecter'}
            icon="link"
            full
            loading={connecting}
            onPress={onManualConnect}
          />
        </Card>

        {error ? (
          <Txt tone="danger" center>
            {error}
          </Txt>
        ) : null}
      </ScrollView>
    </Screen>
  );
}

const styles = StyleSheet.create({
  content: { paddingBottom: SPACING.xxl, gap: SPACING.md },
  section: { gap: SPACING.md },
  avatars: { gap: SPACING.sm, paddingVertical: SPACING.xs },
  scanOverlay: {
    ...StyleSheet.absoluteFillObject,
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.xl,
    padding: SPACING.xl,
  },
  reticle: {
    width: 240,
    height: 240,
    borderWidth: 3,
    borderRadius: RADIUS.lg,
  },
  scanHint: { backgroundColor: 'rgba(0,0,0,0.5)', padding: SPACING.sm, borderRadius: RADIUS.md },
});
