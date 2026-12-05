import assert from "node:assert/strict";
import { test } from "node:test";
import { buildAnalytics } from "../services/analytics.js";
import { parsePeriods } from "../routes/analytics.js";

const query = {
  beforePreviousStart: "2026-11-16T00:00:00.000Z",
  beforePreviousEnd: "2026-11-23T00:00:00.000Z",
  previousStart: "2026-11-23T00:00:00.000Z",
  previousEnd: "2026-11-30T00:00:00.000Z",
  currentStart: "2026-11-30T00:00:00.000Z",
  currentEnd: "2026-12-07T00:00:00.000Z",
  nextStart: "2026-12-07T00:00:00.000Z",
  nextEnd: "2026-12-14T00:00:00.000Z",
};

test("validates four contiguous weekly date ranges", () => {
  assert.ok(parsePeriods(query));
  assert.equal(parsePeriods({ ...query, currentStart: "2026-12-01T00:00:00.000Z" }), null);
  assert.equal(parsePeriods({ ...query, nextEnd: "not-a-date" }), null);
});

test("calculates weekly outcomes, pipeline, city wins, and historical forecasts", () => {
  const periods = parsePeriods(query);
  const leads = [
    {
      _id: "won",
      company: "Won Co",
      city: "London",
      status: "Won",
      statusHistory: [
        { status: "New", changedAt: "2026-11-10T00:00:00.000Z", isInitial: true },
        { status: "Meeting", changedAt: "2026-11-20T00:00:00.000Z" },
        { status: "Won", changedAt: "2026-11-24T00:00:00.000Z" },
      ],
    },
    {
      _id: "lost",
      company: "Lost Co",
      city: "London",
      status: "Lost",
      statusHistory: [
        { status: "Contacted", changedAt: "2026-11-10T00:00:00.000Z", isInitial: true },
        { status: "Lost", changedAt: "2026-12-01T00:00:00.000Z" },
      ],
    },
    {
      _id: "active",
      company: "Active Co",
      city: "Paris",
      status: "New",
      nextFollowUpDate: "2026-12-10T00:00:00.000Z",
      statusHistory: [{ status: "New", changedAt: "2026-12-01T00:00:00.000Z", isInitial: true }],
    },
  ];

  const result = buildAnalytics(leads, periods, new Date("2026-12-05T00:00:00.000Z"));
  assert.deepEqual(result.weeks.beforePrevious, {
    won: 0, lost: 0, totalClosed: 0, winRate: null, lossRate: null,
  });
  assert.equal(result.weeks.previous.won, 1);
  assert.equal(result.weeks.previous.winRate, 100);
  assert.equal(result.weeks.current.lost, 1);
  assert.equal(result.weeks.current.lossRate, 100);
  assert.deepEqual(result.comparison.currentVsPrevious, {
    wonDelta: -1,
    lostDelta: 1,
    winRateDelta: -100,
    lossRateDelta: 100,
  });
  assert.equal(result.trendProjection.elapsedFraction, 0.7143);
  assert.deepEqual(result.trendProjection.projectedCurrentWeek, { won: 0, lost: 1.4 });
  assert.deepEqual(result.trendProjection.nextWeek, { won: 0, lost: 2.8 });
  assert.deepEqual(result.pipeline, { New: 1, Contacted: 0, Meeting: 0 });
  assert.deepEqual(result.cityWins, [{ city: "London", won: 1 }]);
  assert.equal(result.forecast.leads[0].company, "Active Co");
  assert.equal(result.forecast.leads[0].winProbability, 100);
  assert.equal(result.forecast.leads[0].probabilitySource, "historical");
  assert.equal(result.forecast.expectedWon, 1);
});
