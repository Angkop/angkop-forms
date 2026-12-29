/** Lays logs out as a pile, bottom row first, each row one shorter than the row below. */
export function stackLogs(count: number, radius: number) {
  let base = 1
  while ((base * (base + 1)) / 2 < count) base += 1
  const logs: { x: number; y: number; row: number }[] = []
  for (let row = 0; logs.length < count; row += 1) {
    const size = base - row
    for (let column = 0; column < size && logs.length < count; column += 1) {
      logs.push({ x: (column - (size - 1) / 2) * radius * 2, y: -radius - row * radius * Math.sqrt(3), row })
    }
  }
  return logs
}
