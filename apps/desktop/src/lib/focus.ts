export const focusWithoutScroll = (node?: { focus(options?: FocusOptions): void } | null) => {
  node?.focus({ preventScroll: true });
};
