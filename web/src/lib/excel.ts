import * as XLSX from 'xlsx'
import { formatDisplayDateKo } from './koreanDate'

export type PresetItem = {
  id: string
  date: Date
  storeName: string
  displayDateKo: string // "4월 14일 (화)" 형태
}

function parseExcelDate(value: unknown): Date | null {
  if (!value) return null

  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null
    return value
  }

  if (typeof value === 'number') {
    const v = XLSX.SSF.parse_date_code(value)
    if (!v) return null
    const d = new Date(v.y, v.m - 1, v.d)
    return Number.isNaN(d.getTime()) ? null : d
  }

  if (typeof value === 'string') {
    const cleaned = value.trim().replace(/\./g, '-').replace(/\//g, '-')
    const d = new Date(cleaned)
    if (!Number.isNaN(d.getTime())) return d
  }

  return null
}

function getByNormalizedKey(row: Record<string, unknown>, target: string): unknown {
  const t = target.replace(/\s+/g, '')
  for (const [k, v] of Object.entries(row)) {
    if (k.replace(/\s+/g, '') === t) return v
  }
  return undefined
}

export async function readItemsFromExcelFile(file: File): Promise<PresetItem[]> {
  const buf = await file.arrayBuffer()
  const wb = XLSX.read(buf, { type: 'array' })
  const sheetName = wb.SheetNames[0]
  if (!sheetName) throw new Error('엑셀 시트를 찾지 못했습니다.')
  const ws = wb.Sheets[sheetName]

  const rows = XLSX.utils.sheet_to_json<Record<string, unknown>>(ws, { defval: '' })
  if (!rows.length) return []

  const headerKeys = Object.keys(rows[0] ?? {}).map((k) => k.replace(/\s+/g, ''))
  if (!headerKeys.includes('일자') || !headerKeys.includes('점포명')) {
    throw new Error('엑셀 헤더에 "일자", "점포명" 컬럼이 필요합니다.')
  }

  const items: PresetItem[] = []
  for (let i = 0; i < rows.length; i++) {
    const r = rows[i]
    const rawDate = getByNormalizedKey(r, '일자')
    const rawStore = getByNormalizedKey(r, '점포명')

    const date = parseExcelDate(rawDate)
    const storeName = String(rawStore ?? '').trim()
    if (!date || !storeName) continue

    items.push({
      id: `${i}-${date.toISOString()}-${storeName}`,
      date,
      storeName,
      displayDateKo: formatDisplayDateKo(date),
    })
  }

  // newest first helps typical ops use-case; change if needed
  items.sort((a, b) => b.date.getTime() - a.date.getTime())
  return items
}

