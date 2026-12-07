const { contextBridge, ipcRenderer } = require('electron');
const surface =
  new URLSearchParams(window.location.search).get('surface') === 'widget' ? 'widget' : 'panel';
if (surface === 'panel')
  contextBridge.exposeInMainWorld('markDesktop', {
    list: () => ipcRenderer.invoke('marks:list'),
    create: input => ipcRenderer.invoke('marks:create', input),
    update: (id, input) => ipcRenderer.invoke('marks:update', id, input),
    copy: text => ipcRenderer.invoke('marks:copy', text),
  });
contextBridge.exposeInMainWorld('markShell', {
  surface,
  toggle: () => ipcRenderer.invoke('shell:toggle'),
  collapse: () => ipcRenderer.invoke('shell:collapse'),
  getPanelVisible: () => ipcRenderer.invoke('shell:visible'),
  onPanelVisibility: callback => {
    const listener = (_event, visible) => callback(visible);
    ipcRenderer.on('shell:visibility', listener);
    return () => ipcRenderer.removeListener('shell:visibility', listener);
  },
  beginDrag: () => ipcRenderer.send('shell:drag-start'),
  drag: () => ipcRenderer.send('shell:drag'),
  endDrag: () => ipcRenderer.send('shell:drag-end'),
  setPointerInside: inside => ipcRenderer.send('shell:pointer', inside),
  menu: () => ipcRenderer.send('shell:menu'),
});
