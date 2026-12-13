const { contextBridge } = require('electron');

contextBridge.exposeInMainWorld('cobraOS', {
  version: '0.1.0'
});
