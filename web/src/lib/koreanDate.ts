const weekdayKo = ['일', '월', '화', '수', '목', '금', '토'] as const

export function formatDisplayDateKo(date: Date): string {
  const m = date.getMonth() + 1
  const d = date.getDate()
  const w = weekdayKo[date.getDay()] ?? ''
  return `${m}월 ${d}일 (${w})`
}

