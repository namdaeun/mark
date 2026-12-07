const {
  app,
  BrowserWindow,
  ipcMain,
  protocol,
  net,
  session,
  clipboard,
  screen,
  Menu,
  Tray,
  nativeImage,
} = require('electron');
const fs = require('node:fs');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { createStore } = require('./store.cjs');
const { PANEL_SIZE, widgetBounds, panelBounds, contains } = require('./window-placement.cjs');

app.setName('mark');
protocol.registerSchemesAsPrivileged([
  { scheme: 'mark', privileges: { standard: true, secure: true, supportFetchAPI: true } },
]);
const development = process.env.MARK_DEV === '1';
const origin = development ? 'http://127.0.0.1:5180' : 'mark://app';
let widget;
let panel;
let tray;
let quitting = false;
let drag = null;
let blurTimer;
let panelReady = false;
let requestedPanel = false;
let positionFile;

function cursorOverMark() {
  const bounds = widget.getBounds();
  return contains(
    { x: bounds.x + 8, y: bounds.y + 8, width: bounds.width - 16, height: bounds.height - 16 },
    screen.getCursorScreenPoint(),
  );
}
function panelVisible() {
  return !!panel && !panel.isDestroyed() && panel.isVisible();
}
function publishVisibility() {
  for (const win of [widget, panel]) {
    if (win && !win.isDestroyed()) win.webContents.send('shell:visibility', panelVisible());
  }
}
function collapse() {
  requestedPanel = false;
  clearTimeout(blurTimer);
  if (panelVisible()) panel.hide();
  publishVisibility();
}
function placePanel() {
  if (!widget || !panel) return;
  panel.setBounds(
    panelBounds(widget.getBounds(), screen.getDisplayMatching(widget.getBounds()).workArea),
  );
}
function expand() {
  requestedPanel = true;
  clearTimeout(blurTimer);
  if (!panelReady) return;
  widget.showInactive();
  placePanel();
  panel.show();
  panel.focus();
  publishVisibility();
}
function showMark() {
  if (!widget || widget.isDestroyed()) return;
  widget.showInactive();
  widget.setIgnoreMouseEvents(true, { forward: true });
}
function hideMark() {
  collapse();
  widget?.hide();
}
function persistPosition() {
  if (!positionFile || !widget || widget.isDestroyed()) return;
  const { x, y } = widget.getBounds();
  try {
    fs.mkdirSync(path.dirname(positionFile), { recursive: true });
    fs.writeFileSync(positionFile + '.tmp', JSON.stringify({ x, y }));
    fs.renameSync(positionFile + '.tmp', positionFile);
  } catch (error) {
    console.warn('mark position could not be saved:', error.message);
  }
}
function menuItems() {
  return [
    { label: 'mark 표시', click: showMark },
    { label: '맥락 열기', click: expand },
    { label: 'mark 숨기기', click: hideMark },
    { type: 'separator' },
    { label: 'mark 종료', click: () => app.quit() },
  ];
}
function trusted(event, surface) {
  const expected =
    surface === 'widget' ? [widget] : surface === 'panel' ? [panel] : [widget, panel];
  const win = expected.find(
    candidate => candidate && !candidate.isDestroyed() && candidate.webContents === event.sender,
  );
  const url = event.senderFrame?.url;
  if (
    !win ||
    event.senderFrame !== event.sender.mainFrame ||
    !url ||
    !(url === origin || url.startsWith(origin + '/'))
  )
    throw new Error('Untrusted sender');
  return win;
}
function widgetEvent(channel, handler) {
  ipcMain.on(channel, (event, ...args) => {
    try {
      trusted(event, 'widget');
      handler(...args);
    } catch (error) {
      console.warn(`Rejected ${channel}:`, error.message);
    }
  });
}

if (!app.requestSingleInstanceLock()) app.quit();
else {
  app.on('before-quit', () => {
    quitting = true;
    persistPosition();
  });
  app.on('second-instance', showMark);
  app.whenReady().then(() => {
    const root = path.resolve(__dirname, '../dist');
    protocol.handle('mark', request => {
      const url = new URL(request.url);
      if (url.host !== 'app') return new Response('Forbidden', { status: 403 });
      const file = path.resolve(
        root,
        '.' + decodeURIComponent(url.pathname === '/' ? '/index.html' : url.pathname),
      );
      if (!file.startsWith(root + path.sep)) return new Response('Forbidden', { status: 403 });
      return net.fetch(pathToFileURL(file).href);
    });
    const store = createStore(path.join(app.getPath('userData'), 'marks.json'));
    positionFile = path.join(app.getPath('userData'), 'window-position.json');
    let saved;
    try {
      saved = JSON.parse(fs.readFileSync(positionFile, 'utf8'));
    } catch {
      /* Missing/invalid placement uses a visible default. */
    }
    const display =
      saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)
        ? screen.getDisplayNearestPoint({ x: Math.round(saved.x), y: Math.round(saved.y) })
        : screen.getPrimaryDisplay();
    const common = {
      frame: false,
      transparent: true,
      backgroundColor: '#00000000',
      show: false,
      resizable: false,
      maximizable: false,
      fullscreenable: false,
      alwaysOnTop: true,
      webPreferences: {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
      },
    };
    widget = new BrowserWindow({
      ...common,
      ...widgetBounds(saved, display.workArea),
      title: 'mark',
      focusable: false,
      skipTaskbar: true,
      hasShadow: false,
    });
    panel = new BrowserWindow({ ...common, ...PANEL_SIZE, title: 'mark 맥락', hasShadow: true });
    for (const win of [widget, panel]) {
      win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
      win.webContents.on('will-navigate', event => event.preventDefault());
      win.on('close', event => {
        if (!quitting) {
          event.preventDefault();
          win === panel ? collapse() : hideMark();
        }
      });
    }
    widget.once('ready-to-show', showMark);
    panel.webContents.on('did-finish-load', () => {
      panelReady = true;
      if (requestedPanel) expand();
      else publishVisibility();
    });
    panel.on('blur', () => {
      clearTimeout(blurTimer);
      // The non-focusing widget owns a click-toggle; do not hide then reopen on that click.
      if (widget.isVisible() && cursorOverMark()) return;
      blurTimer = setTimeout(() => {
        if (!panel.isFocused()) collapse();
      }, 100);
    });
    panel.on('hide', publishVisibility);
    widget.loadURL(origin + '/?surface=widget');
    panel.loadURL(origin + '/?surface=panel');

    ipcMain.handle('marks:list', event => {
      trusted(event, 'panel');
      return store.list();
    });
    ipcMain.handle('marks:create', (event, input) => {
      trusted(event, 'panel');
      return store.create(input);
    });
    ipcMain.handle('marks:update', (event, id, input) => {
      trusted(event, 'panel');
      return store.update(id, input);
    });
    ipcMain.handle('marks:copy', (event, text) => {
      trusted(event, 'panel');
      if (typeof text !== 'string' || text.length > 25000)
        throw new Error('Invalid clipboard content');
      clipboard.writeText(text);
    });
    ipcMain.handle('shell:toggle', event => {
      trusted(event);
      if (panelVisible() || requestedPanel) collapse();
      else expand();
    });
    ipcMain.handle('shell:collapse', event => {
      trusted(event);
      collapse();
    });
    ipcMain.handle('shell:visible', event => {
      trusted(event);
      return panelVisible();
    });
    widgetEvent('shell:drag-start', () => {
      drag = { cursor: screen.getCursorScreenPoint(), bounds: widget.getBounds(), moved: false };
    });
    widgetEvent('shell:drag', () => {
      if (!drag) return;
      const cursor = screen.getCursorScreenPoint();
      const dx = cursor.x - drag.cursor.x;
      const dy = cursor.y - drag.cursor.y;
      if (!drag.moved && Math.hypot(dx, dy) < 4) return;
      if (!drag.moved) {
        drag.moved = true;
        collapse();
      }
      const area = screen.getDisplayNearestPoint(cursor).workArea;
      widget.setBounds(widgetBounds({ x: drag.bounds.x + dx, y: drag.bounds.y + dy }, area));
    });
    widgetEvent('shell:drag-end', () => {
      if (drag?.moved) persistPosition();
      drag = null;
      widget.setIgnoreMouseEvents(!cursorOverMark(), { forward: true });
    });
    widgetEvent('shell:pointer', inside => {
      if (typeof inside !== 'boolean') return;
      widget.setIgnoreMouseEvents(!inside, { forward: true });
    });
    widgetEvent('shell:menu', () => {
      collapse();
      Menu.buildFromTemplate(menuItems()).popup({ window: widget });
    });
    const reflow = () => {
      const area = screen.getDisplayMatching(widget.getBounds()).workArea;
      widget.setBounds(widgetBounds(widget.getBounds(), area));
      if (panelVisible()) placePanel();
      persistPosition();
    };
    screen.on('display-removed', reflow);
    screen.on('display-metrics-changed', reflow);
    const brandRoot = development ? path.resolve(__dirname, '../public') : root;
    const icon = nativeImage
      .createFromPath(path.join(brandRoot, 'brand/mark-wordmark.png'))
      .resize({ width: 22, height: 16 });
    if (!icon.isEmpty()) {
      tray = new Tray(icon);
      tray.setToolTip('mark');
      tray.setContextMenu(Menu.buildFromTemplate(menuItems()));
      tray.on('click', showMark);
    }
    Menu.setApplicationMenu(
      Menu.buildFromTemplate([
        { label: 'mark', submenu: menuItems() },
        {
          label: '편집',
          submenu: [
            { role: 'undo' },
            { role: 'redo' },
            { type: 'separator' },
            { role: 'cut' },
            { role: 'copy' },
            { role: 'paste' },
            { role: 'selectAll' },
          ],
        },
      ]),
    );
    session.defaultSession.setPermissionRequestHandler((_webContents, _permission, callback) =>
      callback(false),
    );
    session.defaultSession.setPermissionCheckHandler(() => false);
    app.on('activate', showMark);
  });
  app.on('window-all-closed', () => {
    if (!quitting) app.quit();
  });
}
