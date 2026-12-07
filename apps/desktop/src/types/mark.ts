export type Mark = {
  id: string;
  title: string;
  content: string;
  source: string;
  createdAt: string;
  parentId?: string | null;
};

export type MarkInput = Pick<Mark, 'title' | 'content' | 'source' | 'parentId'>;

export interface DesktopBridge {
  list(): Promise<Mark[]>;
  create(input: MarkInput): Promise<Mark>;
  update(id: string, input: MarkInput): Promise<Mark>;
  copy(text: string): Promise<void>;
}

declare global {
  interface Window {
    markDesktop?: DesktopBridge;
  }
}
