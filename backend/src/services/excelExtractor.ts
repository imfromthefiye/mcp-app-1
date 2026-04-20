import fs from 'node:fs'

/**
 * Placeholder: real implementation can use xlsx / exceljs.
 */
export async function extractExcelText(filePath: string): Promise<string> {
  const buf = fs.readFileSync(filePath)
  return `[Spreadsheet file: ${filePath}, ${buf.length} bytes]`
}
