/**
 * Offline avatar set — emoji based so no remote images are required
 * (strict offline mode). Each avatar has a stable id.
 */
export interface AvatarDef {
  id: string;
  emoji: string;
  label: string;
}

export const AVATARS: AvatarDef[] = [
  { id: 'fox', emoji: '🦊', label: 'Renard' },
  { id: 'ninja', emoji: '🥷', label: 'Ninja' },
  { id: 'dragon', emoji: '🐉', label: 'Dragon' },
  { id: 'ghost', emoji: '👻', label: 'Fantôme' },
  { id: 'cat', emoji: '🐱', label: 'Chat' },
  { id: 'robot', emoji: '🤖', label: 'Robot' },
  { id: 'alien', emoji: '👽', label: 'Alien' },
  { id: 'skull', emoji: '💀', label: 'Crâne' },
  { id: 'fire', emoji: '🔥', label: 'Flamme' },
  { id: 'star', emoji: '⭐', label: 'Étoile' },
  { id: 'wizard', emoji: '🧙', label: 'Mage' },
  { id: 'panda', emoji: '🐼', label: 'Panda' },
  { id: 'tiger', emoji: '🐯', label: 'Tigre' },
  { id: 'wolf', emoji: '🐺', label: 'Loup' },
  { id: 'crown', emoji: '👑', label: 'Roi' },
  { id: 'lightning', emoji: '⚡', label: 'Éclair' },
];

export const DEFAULT_AVATAR = AVATARS[0]!.id;

export function avatarEmoji(id: string): string {
  return AVATARS.find((a) => a.id === id)?.emoji ?? '🎮';
}

/** Pick a random avatar id (used for quick join). */
export function randomAvatarId(): string {
  return AVATARS[Math.floor(Math.random() * AVATARS.length)]!.id;
}
