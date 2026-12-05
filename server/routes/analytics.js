import express from "express";
import Lead from "../models/Lead.js";
import { requireAuth } from "../middleware/requireAuth.js";
import { buildAnalytics } from "../services/analytics.js";

const router = express.Router();
const PERIOD_KEYS = [
  "beforePreviousStart",
  "beforePreviousEnd",
  "previousStart",
  "previousEnd",
  "currentStart",
  "currentEnd",
  "nextStart",
  "nextEnd",
];
const DAY_MS = 24 * 60 * 60 * 1000;

function parsePeriods(query) {
  const timestamps = {};
  for (const key of PERIOD_KEYS) {
    const value = query[key];
    const timestamp = typeof value === "string" ? Date.parse(value) : NaN;
    if (!Number.isFinite(timestamp)) return null;
    timestamps[key] = timestamp;
  }

  const periods = {
    beforePrevious: { start: timestamps.beforePreviousStart, end: timestamps.beforePreviousEnd },
    previous: { start: timestamps.previousStart, end: timestamps.previousEnd },
    current: { start: timestamps.currentStart, end: timestamps.currentEnd },
    next: { start: timestamps.nextStart, end: timestamps.nextEnd },
  };
  const ordered = [periods.beforePrevious, periods.previous, periods.current, periods.next];
  for (let index = 0; index < ordered.length; index += 1) {
    const period = ordered[index];
    const duration = period.end - period.start;
    if (duration < 6 * DAY_MS || duration > 8 * DAY_MS) return null;
    if (index && Math.abs(period.start - ordered[index - 1].end) > 1000) return null;
  }
  return periods;
}

router.get("/", requireAuth, async (req, res) => {
  const periods = parsePeriods(req.query);
  if (!periods) {
    return res.status(400).json({ error: "Provide four consecutive week ranges." });
  }

  const leads = await Lead.find({ owner: req.user._id });
  return res.json(buildAnalytics(leads, periods));
});

export { parsePeriods };
export default router;
