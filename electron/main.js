const { app, BrowserWindow, ipcMain } = require('electron');
const os = require('os');
const crypto = require('crypto');
const path = require('path');

/** 机器指纹：hostname + 平台 + 全部网卡 MAC，sha256 后取 64 位 hex */
function machineId() {
  const macs = [];
  const ifs = os.networkInterfaces() || {};
  for (const k of Object.keys(ifs)) {
    for (const a of ifs[k] || []) {
      if (a && a.mac && a.mac !== '00:00:00:00:00:00') macs.push(a.mac);
    }
  }
  macs.sort();
  return crypto
    .createHash('sha256')
    .update(os.hostname() + '|' + os.platform() + '|' + os.arch() + '|' + macs.join(','))
    .digest('hex');
}

function createWindow() {
  const win = new BrowserWindow({
    width: 1280,
    height: 820,
    minWidth: 960,
    minHeight: 640,
    backgroundColor: '#10151f',
    title: 'RAG Studio',
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(devUrl);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }
  return win;
}

/* 自动更新（打包后才生效；更新包放在托管 /download/ 下） */
function tryAutoUpdate() {
  if (!app.isPackaged) return;
  try {
    const { autoUpdater } = require('electron-updater');
    autoUpdater.autoDownload = true;
    autoUpdater.on('update-downloaded', () => {
      const { dialog } = require('electron');
      dialog.showMessageBox({ type: 'info', title: '更新', message: '新版本已下载，重启应用完成更新？', buttons: ['重启', '稍后'] })
        .then((r) => { if (r.response === 0) autoUpdater.quitAndInstall(); });
    });
    autoUpdater.checkForUpdates().catch(() => {});
  } catch (e) { /* 更新失败不影响使用 */ }
}

app.whenReady().then(() => {
  ipcMain.handle('machine-id', () => machineId());
  ipcMain.handle('device-note', () => (os.hostname() || '').slice(0, 60));
  createWindow();
  tryAutoUpdate();
  app.on('activate', () => {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit();
});
