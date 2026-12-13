const { app, BrowserWindow, dialog, globalShortcut } = require('electron');
const path = require('path');

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    frame: false,
    fullscreen: true,
    resizable: false,
    backgroundColor: '#070b14',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  mainWindow.loadFile(path.join(__dirname, 'src', 'index.html'));
}

async function requestShutdown() {
  if (!mainWindow) return;
  const result = await dialog.showMessageBox(mainWindow, {
    type: 'question',
    buttons: ['Shut down', 'Cancel'],
    defaultId: 1,
    cancelId: 1,
    title: 'Shut down CobraOS?',
    message: 'Are you sure you want to shut down CobraOS?'
  });

  if (result.response === 0) app.quit();
}

app.whenReady().then(() => {
  createWindow();
  globalShortcut.register('Escape', requestShutdown);
});

app.on('will-quit', () => globalShortcut.unregisterAll());
app.on('window-all-closed', () => app.quit());
