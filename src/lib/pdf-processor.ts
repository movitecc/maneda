// PDF processing uses pdf-parse in Electron main process
// This file handles the renderer-side logic

export async function processPDF(fileName: string, fileBuffer: string): Promise<{ text: string; pageCount: number }> {
  // Dynamic import of pdf-parse
  const pdfParse = require('pdf-parse')
  const buffer = Buffer.from(fileBuffer, 'base64')
  const data = await pdfParse(buffer)
  return {
    text: data.text,
    pageCount: data.numpages,
  }
}
