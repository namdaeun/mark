export interface ShellBridge {
  surface: 'widget' | 'panel';
  toggle(): Promise<void>;
  collapse(): Promise<void>;
  beginDrag(): void;
  drag(): void;
  endDrag(): void;
  setPointerInside(inside: boolean): void;
  menu(): void;
  getPanelVisible(): Promise<boolean>;
  onPanelVisibility(listener: (visible: boolean) => void): () => void;
}

declare global {
  interface Window {
    markShell?: ShellBridge;
  }
}
