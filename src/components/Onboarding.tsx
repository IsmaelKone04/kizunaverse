import { Ionicons } from '@expo/vector-icons';
import { MotiView } from 'moti';
import { useState } from 'react';
import { Modal, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { fadeInUp } from '@/animations';
import { AVATARS } from '@/constants';
import { useTheme } from '@/hooks';
import { RADIUS, SPACING } from '@/themes';
import { Avatar } from './Avatar';
import { Button } from './Button';
import { Card } from './Card';
import { Field } from './Field';
import { Txt } from './Txt';

interface Step {
  icon: keyof typeof Ionicons.glyphMap;
  title: string;
  body: string;
}

/**
 * Nothing in the app ever explained that one phone hosts and the others join
 * its hotspot. Players discovered the rule by failing to connect.
 */
const STEPS: Step[] = [
  {
    icon: 'radio',
    title: 'Un téléphone héberge',
    body: "L'un de vous active son partage de connexion (hotspot) puis crée la partie. C'est lui le MC : il pose les questions et anime la soirée.",
  },
  {
    icon: 'wifi',
    title: 'Les autres se connectent à son Wi-Fi',
    body: "Dans les réglages Wi-Fi de votre téléphone, rejoignez le réseau du MC. Sans cette étape, rien ne peut se connecter — aucune donnée ne passe par Internet.",
  },
  {
    icon: 'qr-code',
    title: 'Puis ils scannent le QR code',
    body: "Le MC affiche un QR code : scannez-le et vous voilà dans le salon. Répondez vite, les bonnes réponses rapides rapportent plus, et les séries encore plus.",
  },
];

interface OnboardingProps {
  visible: boolean;
  onDone: () => void;
  /** First launch: also ask for a pseudo and an avatar before letting through. */
  askIdentity?: boolean;
  name: string;
  avatar: string;
  onChangeName: (name: string) => void;
  onChangeAvatar: (avatar: string) => void;
}

export function Onboarding({
  visible,
  onDone,
  askIdentity,
  name,
  avatar,
  onChangeName,
  onChangeAvatar,
}: OnboardingProps) {
  const theme = useTheme();
  const [index, setIndex] = useState(0);
  const total = askIdentity ? STEPS.length + 1 : STEPS.length;
  const isIdentity = askIdentity && index === STEPS.length;
  const step = STEPS[index];
  // A blank pseudo is what produced a lobby full of players called "Joueur".
  const blocked = isIdentity && name.trim().length === 0;

  const next = () => {
    if (index + 1 < total) setIndex(index + 1);
    else {
      setIndex(0);
      onDone();
    }
  };

  return (
    <Modal visible={visible} animationType="slide" transparent={false} onRequestClose={onDone}>
      <View style={[styles.screen, { backgroundColor: theme.colors.background }]}>
        <ScrollView contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
          <MotiView key={index} {...fadeInUp} style={styles.stepWrap}>
            {isIdentity ? (
              <>
                <Ionicons name="person-circle" size={64} color={theme.colors.primary} />
                <Txt variant="title" center>
                  Comment doit-on vous appeler ?
                </Txt>
                <Txt variant="body" tone="muted" center>
                  Votre pseudo s’affiche dans le salon et au classement.
                </Txt>
                <Card style={styles.identityCard}>
                  <Field
                    label="VOTRE PSEUDO"
                    value={name}
                    onChangeText={onChangeName}
                    placeholder="Entrez votre pseudo"
                    maxLength={18}
                  />
                  <Txt variant="label" tone="muted">
                    AVATAR
                  </Txt>
                  <ScrollView
                    horizontal
                    showsHorizontalScrollIndicator={false}
                    contentContainerStyle={styles.avatars}
                  >
                    {AVATARS.map((a) => (
                      <Pressable key={a.id} onPress={() => onChangeAvatar(a.id)}>
                        <Avatar
                          id={a.id}
                          size={52}
                          ring={a.id === avatar}
                          dimmed={a.id !== avatar}
                        />
                      </Pressable>
                    ))}
                  </ScrollView>
                </Card>
              </>
            ) : step ? (
              <>
                <View style={[styles.badge, { borderColor: theme.colors.primary }]}>
                  <Txt variant="label" tone="primary">
                    {index + 1}
                  </Txt>
                </View>
                <Ionicons name={step.icon} size={64} color={theme.colors.primary} />
                <Txt variant="title" center>
                  {step.title}
                </Txt>
                <Txt variant="body" tone="muted" center>
                  {step.body}
                </Txt>
              </>
            ) : null}
          </MotiView>
        </ScrollView>

        <View style={styles.footer}>
          <View style={styles.dots}>
            {Array.from({ length: total }, (_, i) => (
              <View
                key={i}
                style={[
                  styles.dot,
                  {
                    backgroundColor:
                      i === index ? theme.colors.primary : theme.colors.border,
                    width: i === index ? 20 : 8,
                  },
                ]}
              />
            ))}
          </View>
          <Button
            label={index + 1 < total ? 'Suivant' : 'C’est parti !'}
            icon={index + 1 < total ? 'arrow-forward' : 'checkmark'}
            size="lg"
            full
            disabled={blocked}
            onPress={next}
          />
          {!askIdentity ? (
            <Button label="Fermer" variant="ghost" full onPress={onDone} />
          ) : null}
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  screen: { flex: 1, padding: SPACING.lg },
  content: { flexGrow: 1, justifyContent: 'center' },
  stepWrap: { alignItems: 'center', gap: SPACING.md },
  badge: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1.5,
    alignItems: 'center',
    justifyContent: 'center',
  },
  identityCard: { gap: SPACING.md, alignSelf: 'stretch' },
  avatars: { gap: SPACING.sm, paddingVertical: SPACING.xs },
  footer: { gap: SPACING.md, paddingBottom: SPACING.md },
  dots: { flexDirection: 'row', gap: 6, justifyContent: 'center', alignItems: 'center' },
  dot: { height: 8, borderRadius: RADIUS.pill },
});
