function getAnalyticsPeriods(now = new Date()) {
  const currentStart = new Date(now.getFullYear(), now.getMonth(), now.getDate())
  const daysSinceMonday = (currentStart.getDay() + 6) % 7
  currentStart.setDate(currentStart.getDate() - daysSinceMonday)

  const previousStart = new Date(currentStart)
  previousStart.setDate(previousStart.getDate() - 7)
  const beforePreviousStart = new Date(previousStart)
  beforePreviousStart.setDate(beforePreviousStart.getDate() - 7)
  const nextStart = new Date(currentStart)
  nextStart.setDate(nextStart.getDate() + 7)
  const nextEnd = new Date(nextStart)
  nextEnd.setDate(nextEnd.getDate() + 7)

  return {
    beforePrevious: { start: beforePreviousStart.toISOString(), end: previousStart.toISOString() },
    previous: { start: previousStart.toISOString(), end: currentStart.toISOString() },
    current: { start: currentStart.toISOString(), end: nextStart.toISOString() },
    next: { start: nextStart.toISOString(), end: nextEnd.toISOString() },
  }
}

export { getAnalyticsPeriods }
