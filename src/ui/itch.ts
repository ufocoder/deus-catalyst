const projectOrigin = 'https://ufocoder.itch.io';

// The language picker loads without the game dictionaries.
const labels: Record<string, string> = {
  en: 'Return to itch.io',
  ru: 'Вернуться на itch.io',
  zh: '返回 itch.io',
};

export function itchReturnLabel(origins: ArrayLike<string> | undefined, language: string) {
  // The uploaded launcher uses no-referrer. Its own origin may be redacted,
  // but the outermost page must still be our itch.io project host.
  if (!origins?.length || origins[origins.length - 1] !== projectOrigin) return;
  return labels[language] ?? labels.en;
}

export function returnToItch() {
  // Run game adds a history entry. Going back lets itch.io offer Restore game.
  if (history.length > 1) history.back();
  else window.top!.location.href = projectOrigin + '/deus-catalyst';
}
