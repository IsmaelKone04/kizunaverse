import type { Difficulty } from '@/types';

/**
 * Gages (dares) inflicted on the loser of a round / last place.
 * Kept light, fun and safe for a party game between friends.
 * Intensity scales loosely with difficulty.
 */
export const GAGES: Record<Difficulty, string[]> = {
  easy: [
    'Imite ton personnage d’anime préféré pendant 10 secondes.',
    'Fais ton plus beau cri de combat de shonen.',
    'Chante le refrain d’un opening au choix.',
    'Prends une pose de héros pour la photo de groupe.',
    'Dis « Dattebayo » à la fin de chaque phrase pendant 1 tour.',
  ],
  medium: [
    'Parle avec une voix de méchant jusqu’à la prochaine question.',
    'Mime une scène culte sans parler, les autres devinent.',
    'Refais la danse d’un générique de ton enfance.',
    'Raconte la fin d’un anime… mais en mode spoiler dramatique.',
    'Fais le bruitage d’une attaque spéciale à chaque réponse.',
  ],
  hard: [
    'Récite les noms de 5 personnages les yeux fermés.',
    'Improvise un opening de 15 secondes (paroles inventées).',
    'Tiens une pose de combat jusqu’à la prochaine bonne réponse.',
    'Explique l’intrigue d’un manga en 10 secondes chrono.',
    'Parle uniquement en citations d’anime pendant 1 tour.',
  ],
  extreme: [
    'Mime tout un arc narratif en 20 secondes.',
    'Fais un battle de cris de transformation avec un autre joueur.',
    'Improvise un discours de vilain mégalo de 20 secondes.',
    'Rejoue la mort la plus triste d’un anime, façon théâtre.',
    'Chante un opening en entier… en yaourt si tu ne connais pas les paroles.',
  ],
};

export function randomGage(difficulty: Difficulty): string {
  const pool = GAGES[difficulty];
  return pool[Math.floor(Math.random() * pool.length)]!;
}
