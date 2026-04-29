import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  // File operations
  openFile: () => ipcRenderer.invoke('dialog:openFile'),
  saveFile: (filePath: string) => ipcRenderer.invoke('file:save', filePath),
  deleteFile: (fileName: string) => ipcRenderer.invoke('file:delete', fileName),
  listFiles: () => ipcRenderer.invoke('file:list'),
  readFileBuffer: (fileName: string) => ipcRenderer.invoke('file:readBuffer', fileName),

  // Settings
  loadSettings: () => ipcRenderer.invoke('settings:load'),
  saveSettings: (settings: object) => ipcRenderer.invoke('settings:save', settings),

  // Vector store
  loadVectorStore: () => ipcRenderer.invoke('vectorStore:load'),
  saveVectorStore: (data: object) => ipcRenderer.invoke('vectorStore:save', data),
  clearVectorStore: () => ipcRenderer.invoke('vectorStore:clear'),
})
