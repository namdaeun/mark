export const isMac = /Mac|iPhone|iPad/.test(navigator.platform);
export const searchShortcut = isMac ? '⌘K' : 'Ctrl+K';

export const isSearchShortcut = (
  event: Pick<KeyboardEvent, 'metaKey' | 'ctrlKey' | 'altKey' | 'key'>,
) => (isMac ? event.metaKey : event.ctrlKey) && !event.altKey && event.key.toLowerCase() === 'k';
