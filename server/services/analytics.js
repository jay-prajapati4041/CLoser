const PIPELINE_STAGES = ["New", "Contacted", "Meeting"];
const CLOSED_STATUSES = new Set(["Won", "Lost"]);
const BASELINE_WIN_RATES = {
  New: 0.1,
  Contacted: 0.25,
  Meeting: 0.6,
};

function round(value, places = 2) {
  const factor = 10 ** places;
  return Math.round(value * factor) / factor;
}

function getWeeklyMetrics(leads, period) {
  let won = 0;
  let lost = 0;
  for (const lead of leads) {
    for (const event of lead.statusHistory || []) {
      if (event.isInitial || !CLOSED_STATUSES.has(event.status)) continue;
      const changedAt = new Date(event.changedAt).getTime();
      if (!Number.isFinite(changedAt) || changedAt < period.start || changedAt >= period.end) continue;
      if (event.status === "Won") won += 1;
      if (event.status === "Lost") lost += 1;
    }
  }
  const totalClosed = won + lost;
  return {
    won,
    lost,
    totalClosed,
    winRate: totalClosed ? round((won / totalClosed) * 100) : null,
    lossRate: totalClosed ? round((lost / totalClosed) * 100) : null,
  };
}

function getStageOutcomes(leads) {
  const outcomes = Object.fromEntries(
    PIPELINE_STAGES.map((stage) => [stage, { won: 0, lost: 0, total: 0 }])
  );
  for (const lead of leads) {
    if (!CLOSED_STATUSES.has(lead.status)) continue;
    const history = lead.statusHistory || [];
    if (!history.some((event) => !event.isInitial && CLOSED_STATUSES.has(event.status))) continue;
    const stages = new Set(history.map((event) => event.status).filter((status) => PIPELINE_STAGES.includes(status)));
    for (const stage of stages) {
      outcomes[stage][lead.status.toLowerCase()] += 1;
      outcomes[stage].total += 1;
    }
  }
  return outcomes;
}

function getCityWins(leads) {
  const cities = new Map();
  for (const lead of leads) {
    if (lead.status !== "Won" || typeof lead.city !== "string" || !lead.city.trim()) continue;
    const city = lead.city.trim();
    const key = city.toLocaleLowerCase();
    const current = cities.get(key) || { city, won: 0 };
    current.won += 1;
    cities.set(key, current);
  }
  return [...cities.values()]
    .sort((first, second) => second.won - first.won || first.city.localeCompare(second.city))
    .slice(0, 5);
}

function buildAnalytics(leads, periods, now = new Date()) {
  const beforePreviousWeek = getWeeklyMetrics(leads, periods.beforePrevious);
  const previousWeek = getWeeklyMetrics(leads, periods.previous);
  const currentWeek = getWeeklyMetrics(leads, periods.current);
  const currentWeekDuration = periods.current.end - periods.current.start;
  const currentWeekElapsed = now.getTime() - periods.current.start;
  const elapsedFraction = Math.min(1, Math.max(1 / 7, currentWeekElapsed / currentWeekDuration));
  const currentWeekPace = {
    won: currentWeek.won / elapsedFraction,
    lost: currentWeek.lost / elapsedFraction,
  };
  const projectedCurrentWeek = {
    won: round(currentWeekPace.won),
    lost: round(currentWeekPace.lost),
  };
  const predictedNextWeek = {
    won: round(Math.max(0, currentWeekPace.won * 2 - previousWeek.won)),
    lost: round(Math.max(0, currentWeekPace.lost * 2 - previousWeek.lost)),
  };
  const pipeline = Object.fromEntries(PIPELINE_STAGES.map((stage) => [stage, 0]));
  for (const lead of leads) {
    if (Object.hasOwn(pipeline, lead.status)) pipeline[lead.status] += 1;
  }

  const stageOutcomes = getStageOutcomes(leads);
  const forecastLeads = leads
    .filter((lead) => PIPELINE_STAGES.includes(lead.status))
    .map((lead) => {
      const historical = stageOutcomes[lead.status];
      const winProbability = historical.total
        ? historical.won / historical.total
        : BASELINE_WIN_RATES[lead.status];
      const followUpTime = lead.nextFollowUpDate
        ? new Date(lead.nextFollowUpDate).getTime()
        : null;
      let followUpReason = null;
      if (followUpTime === null || !Number.isFinite(followUpTime)) {
        followUpReason = "No follow-up scheduled";
      } else if (followUpTime < now.getTime()) {
        followUpReason = "Follow-up overdue";
      } else if (followUpTime < periods.next.start) {
        followUpReason = "Follow-up due this week";
      } else if (followUpTime < periods.next.end) {
        followUpReason = "Follow-up due next week";
      }

      return {
        id: String(lead._id),
        company: lead.company,
        city: lead.city || "",
        status: lead.status,
        nextFollowUpDate: lead.nextFollowUpDate || null,
        winProbability: round(winProbability * 100),
        lossProbability: round((1 - winProbability) * 100),
        historicalOutcomes: historical.total,
        probabilitySource: historical.total ? "historical" : "baseline",
        followUpReason,
      };
    })
    .sort((first, second) => second.winProbability - first.winProbability
      || String(first.company || "").localeCompare(String(second.company || "")));

  return {
    weeks: {
      beforePrevious: beforePreviousWeek,
      previous: previousWeek,
      current: currentWeek,
    },
    comparison: {
      previousVsBeforePrevious: getComparison(previousWeek, beforePreviousWeek),
      currentVsPrevious: getComparison(currentWeek, previousWeek),
    },
    trendProjection: {
      elapsedFraction: round(elapsedFraction, 4),
      projectedCurrentWeek,
      nextWeek: predictedNextWeek,
    },
    pipeline,
    cityWins: getCityWins(leads),
    forecast: {
      expectedWon: round(forecastLeads.reduce((sum, lead) => sum + lead.winProbability / 100, 0)),
      expectedLost: round(forecastLeads.reduce((sum, lead) => sum + lead.lossProbability / 100, 0)),
      baselineWinRates: BASELINE_WIN_RATES,
      leads: forecastLeads,
    },
  };
}

function getComparison(current, previous) {
  return {
    wonDelta: current.won - previous.won,
    lostDelta: current.lost - previous.lost,
    winRateDelta: current.winRate === null || previous.winRate === null
      ? null
      : round(current.winRate - previous.winRate),
    lossRateDelta: current.lossRate === null || previous.lossRate === null
      ? null
      : round(current.lossRate - previous.lossRate),
  };
}

export { BASELINE_WIN_RATES, buildAnalytics };
