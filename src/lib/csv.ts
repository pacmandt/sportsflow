/**
 * Helper para exportar dados em CSV (client-side).
 * Gera um Blob e dispara o download no browser.
 */

function escapeCsv(value: unknown): string {
  if (value === null || value === undefined) return ''
  const s = String(value)
  if (s.includes(',') || s.includes('"') || s.includes('\n') || s.includes(';')) {
    return `"${s.replace(/"/g, '""')}"`
  }
  return s
}

export function exportToCsv(
  filename: string,
  headers: string[],
  rows: Array<Record<string, unknown>>,
  columns: string[]
) {
  const sep = ','
  const headerLine = headers.map(escapeCsv).join(sep)
  const lines = rows.map((row) =>
    columns.map((col) => escapeCsv(row[col])).join(sep)
  )
  const csv = '\uFEFF' + [headerLine, ...lines].join('\r\n') // BOM + CRLF (Excel-friendly)

  const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = filename.endsWith('.csv') ? filename : `${filename}.csv`
  document.body.appendChild(a)
  a.click()
  document.body.removeChild(a)
  URL.revokeObjectURL(url)
}
