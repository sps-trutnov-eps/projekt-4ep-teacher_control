export function formatAwardYear(year: number | string | null | undefined): number | null {
  const yearNum = Number(year)
  if (Number.isNaN(yearNum)) {
    return null
  }
  return yearNum < 1000 ? new Date().getFullYear() + yearNum : yearNum
}
