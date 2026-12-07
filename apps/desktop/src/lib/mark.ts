export const titleLimit = 160;
export const contentLimit = 20000;
export const sourceLimit = 2000;
export const nodeTitleLimit = 80;

export const firstLineTitle = (content: string) =>
  (content.split(/\r?\n/).find(line => line.trim()) ?? content).trim().slice(0, nodeTitleLimit);
