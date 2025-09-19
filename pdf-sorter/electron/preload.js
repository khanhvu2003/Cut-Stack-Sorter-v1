const { contextBridge, ipcRenderer } = require('electron')

contextBridge.exposeInMainWorld('api', {
  chooseOutputDir: () => ipcRenderer.invoke('dialog:chooseOutputDir'),
  choosePdfFiles: (max) => ipcRenderer.invoke('dialog:choosePdfFiles', max),
  readFileBytes: (p) => ipcRenderer.invoke('fs:readFile', p),
  exportOne: (payload) => ipcRenderer.invoke('pdf:exportOne', payload),
  randOutName: (o) => ipcRenderer.invoke('util:randOutName', o),
  onFileProgress: (cb) => {
    ipcRenderer.removeAllListeners('progress:file')
    ipcRenderer.on('progress:file', (_e, info) => cb(info))
  },
  runPySort: (payload) => ipcRenderer.invoke('py:sort', payload)
})
