import type { FlashcardDeck } from './types';

const MINUTE = 60_000;
const HOUR = 60 * MINUTE;
const DAY = 24 * HOUR;

/**
 * Human-readable last-studied label. Decks studied before timestamps were
 * introduced keep their original stored string as a fallback.
 */
export function formatLastStudied(
  deck: Pick<FlashcardDeck, 'lastStudied' | 'lastStudiedAt'>,
  now?: number
): string {
  const timestamp = deck.lastStudiedAt ? Date.parse(deck.lastStudiedAt) : NaN;
  if (!Number.isFinite(timestamp)) return deck.lastStudied;

  const elapsed = Math.max(0, (now ?? Date.now()) - timestamp);
  if (elapsed < MINUTE) return 'Just now';

  if (elapsed < HOUR) {
    const minutes = Math.floor(elapsed / MINUTE);
    return `${minutes} minute${minutes === 1 ? '' : 's'} ago`;
  }

  if (elapsed < DAY) {
    const hours = Math.floor(elapsed / HOUR);
    return `${hours} hour${hours === 1 ? '' : 's'} ago`;
  }

  const days = Math.floor(elapsed / DAY);
  if (days === 1) return 'Yesterday';
  if (days < 7) return `${days} days ago`;

  return new Date(timestamp).toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}
