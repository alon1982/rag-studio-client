const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('desktop', {
  isDesktop: true,
  platform: process.platform,
  version: process.env.npm_package_version || '',
  getMachineId: () => ipcRenderer.invoke('machine-id'),
  getDeviceNote: () => ipcRenderer.invoke('device-note')
});
