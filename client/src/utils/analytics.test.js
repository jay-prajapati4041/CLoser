import assert from "node:assert/strict"
import { test } from "node:test"
import { getAnalyticsPeriods } from "./analytics.js"

function localDate(value) {
  const date = new Date(value)
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`
}

test("builds consecutive Monday-to-Monday weeks in the browser's local calendar", () => {
  const periods = getAnalyticsPeriods(new Date(2026, 11, 9, 15, 30))
  assert.equal(localDate(periods.beforePrevious.start), "2026-11-23")
  assert.equal(localDate(periods.beforePrevious.end), "2026-11-30")
  assert.equal(localDate(periods.previous.start), "2026-11-30")
  assert.equal(localDate(periods.previous.end), "2026-12-7")
  assert.equal(localDate(periods.current.start), "2026-12-7")
  assert.equal(localDate(periods.current.end), "2026-12-14")
  assert.equal(localDate(periods.next.start), "2026-12-14")
  assert.equal(localDate(periods.next.end), "2026-12-21")
})

test("treats a Sunday as the last day of the current week", () => {
  const periods = getAnalyticsPeriods(new Date(2026, 11, 13, 23, 59))
  assert.equal(localDate(periods.current.start), "2026-12-7")
  assert.equal(localDate(periods.current.end), "2026-12-14")
})
