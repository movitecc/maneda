import { app, BrowserWindow, ipcMain, dialog } from 'electron'
import path from 'path'
import fs from 'fs'

let mainWindow: BrowserWindow | null = null

const DATA_DIR = path.join(app.getPath('userData'), 'eda-guide-data')
const DOCS_DIR = path.join(DATA_DIR, 'documents')
const SETTINGS_FILE = path.join(DATA_DIR, 'settings.json')
const VECTOR_STORE_FILE = path.join(DATA_DIR, 'vector-store.json')

// Ensure directories exist
function ensureDirs() {
  for (const dir of [DATA_DIR, DOCS_DIR]) {
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true })
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
    },
    titleBarStyle: 'hiddenInset',
    backgroundColor: '#0f172a',
  })

  // Load the app
  if (process.env.NODE_ENV === 'development') {
    mainWindow.loadURL('http://localhost:5173')
  } else {
    mainWindow.loadFile(path.join(__dirname, '../dist/index.html'))
  }
}

app.whenReady().then(() => {
  ensureDirs()
  createWindow()
})

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('activate', () => {
  if (BrowserWindow.getAllWindows().length === 0) createWindow()
})

// === IPC Handlers ===

// File dialog
ipcMain.handle('dialog:openFile', async () => {
  const result = await dialog.showOpenDialog(mainWindow!, {
    properties: ['openFile', 'multiSelections'],
    filters: [{ name: 'PDF Files', extensions: ['pdf'] }],
  })
  return result.filePaths
})

// Copy file to app data
ipcMain.handle('file:save', async (_event, filePath: string) => {
  const fileName = path.basename(filePath)
  const destPath = path.join(DOCS_DIR, fileName)
  fs.copyFileSync(filePath, destPath)
  return { fileName, destPath }
})

// Delete file
ipcMain.handle('file:delete', async (_event, fileName: string) => {
  const filePath = path.join(DOCS_DIR, fileName)
  if (fs.existsSync(filePath)) fs.unlinkSync(filePath)
  return true
})

// List files
ipcMain.handle('file:list', async () => {
  if (!fs.existsSync(DOCS_DIR)) return []
  return fs.readdirSync(DOCS_DIR).filter(f => f.endsWith('.pdf'))
})

// Read file as buffer (for PDF parsing)
ipcMain.handle('file:readBuffer', async (_event, fileName: string) => {
  const filePath = path.join(DOCS_DIR, fileName)
  if (!fs.existsSync(filePath)) return null
  const buffer = fs.readFileSync(filePath)
  return buffer.toString('base64')
})

// Settings
ipcMain.handle('settings:load', async () => {
  if (!fs.existsSync(SETTINGS_FILE)) {
    return { endpoint: 'https://token-plan-sgp.xiaomimimo.com/v1', apiKey: '', model: 'mimo-v2.5-pro' }
  }
  return JSON.parse(fs.readFileSync(SETTINGS_FILE, 'utf-8'))
})

ipcMain.handle('settings:save', async (_event, settings: object) => {
  fs.writeFileSync(SETTINGS_FILE, JSON.stringify(settings, null, 2))
  return true
})

// Vector store
ipcMain.handle('vectorStore:load', async () => {
  if (!fs.existsSync(VECTOR_STORE_FILE)) return { chunks: [] }
  return JSON.parse(fs.readFileSync(VECTOR_STORE_FILE, 'utf-8'))
})

ipcMain.handle('vectorStore:save', async (_event, data: object) => {
  fs.writeFileSync(VECTOR_STORE_FILE, JSON.stringify(data))
  return true
})

ipcMain.handle('vectorStore:clear', async () => {
  if (fs.existsSync(VECTOR_STORE_FILE)) fs.unlinkSync(VECTOR_STORE_FILE)
  return true
})
