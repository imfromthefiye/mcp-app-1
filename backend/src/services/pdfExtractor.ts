import fs from 'node:fs'

/**
 * Best-effort text extraction for PDFs. Extend with pdf-parse or similar when needed.
 */
export async function extractPdfText(filePath: string): Promise<string> {
  const buf = fs.readFileSync(filePath)
  const ascii = buf.toString('utf8', 0, Math.min(buf.length, 64_000))
  const printable = ascii.replace(/[^\x20-\x7E\r\n]+/g, ' ').slice(0, 8000)
  return printable.trim() || `[PDF binary: ${filePath}]`
}
