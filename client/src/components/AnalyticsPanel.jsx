function formatPercent(value) {
  return value === null ? '—' : `${value.toFixed(2)}%`
}

function formatDelta(value, suffix = '') {
  if (value === null) return 'No comparison yet'
  if (value === 0) return 'No change'
  return `${value > 0 ? '+' : ''}${value.toFixed(suffix === ' pp' ? 2 : 0)}${suffix}`
}

function formatExpected(value) {
  return String(Number(value.toFixed(2)))
}

function formatWeekRange(start, end) {
  const firstDay = new Date(start)
  const lastDay = new Date(new Date(end).getTime() - 1)
  const options = { month: 'short', day: 'numeric' }
  return `${firstDay.toLocaleDateString(undefined, options)} – ${lastDay.toLocaleDateString(undefined, options)}`
}

function WeekMetrics({ title, period, metrics, comparison, comparisonWeek, comparisonLabel }) {
  return (
    <article className="analytics-week-card">
      <header className="analytics-card-heading">
        <div>
          <h2>{title}</h2>
          <p>{formatWeekRange(period.start, period.end)}</p>
        </div>
        <span className="analytics-closed-count">{metrics.totalClosed} closed</span>
      </header>
      <div className="analytics-metric-list">
        <div><span>Won</span><strong>{metrics.won}</strong></div>
        <div><span>Lost</span><strong>{metrics.lost}</strong></div>
        <div><span>Total closed</span><strong>{metrics.totalClosed}</strong></div>
        <div><span>Win rate</span><strong>{formatPercent(metrics.winRate)}</strong></div>
        <div><span>Loss rate</span><strong>{formatPercent(metrics.lossRate)}</strong></div>
      </div>
      <p className="analytics-comparison">
        Compared with {comparisonLabel} (Won {comparisonWeek.won}, Lost {comparisonWeek.lost}): Won {formatDelta(comparison.wonDelta)}, Lost {formatDelta(comparison.lostDelta)}, win rate {formatDelta(comparison.winRateDelta, ' pp')}.
      </p>
    </article>
  )
}

function LeadOdds({ lead }) {
  const confidence = lead.winProbability >= 60
    ? 'High probability'
    : lead.winProbability >= 30
      ? 'Medium probability'
      : 'Low probability'
  return (
    <li className="analytics-lead-row">
      <div className="analytics-lead-copy">
        <strong>{lead.company}</strong>
        <span>{lead.status} stage · {confidence}</span>
        <span>{lead.historicalOutcomes
          ? `Based on ${lead.historicalOutcomes} historical outcomes`
          : 'Starting estimate'}</span>
      </div>
      <div className="analytics-lead-score">
        <strong>{lead.winProbability}%</strong>
        <span>win chance</span>
      </div>
    </li>
  )
}

export default function AnalyticsPanel({ data, periods, isLoading, error, onRetry }) {
  if (isLoading) {
    return <div className="analytics-message" role="status">Loading sales analytics…</div>
  }
  if (error) {
    return (
      <div className="analytics-message analytics-error">
        <p role="alert">{error}</p>
        <button type="button" className="text-button" onClick={onRetry}>Try again</button>
      </div>
    )
  }
  if (!data) return null

  const followUps = data.forecast.leads
    .filter((lead) => lead.followUpReason)
    .sort((first, second) => {
      const priority = (lead) => lead.followUpReason === 'Follow-up overdue' ? 0
        : lead.followUpReason === 'No follow-up scheduled' ? 1 : 2
      return priority(first) - priority(second) || first.winProbability - second.winProbability
    })
    .slice(0, 6)
  const atRisk = [...data.forecast.leads]
    .sort((first, second) => second.lossProbability - first.lossProbability)
    .slice(0, 6)

  return (
    <section className="analytics-view" aria-label="Sales analytics">
      <div className="analytics-week-grid">
        <WeekMetrics
          title="Last week"
          period={periods.previous}
          metrics={data.weeks.previous}
          comparison={data.comparison.previousVsBeforePrevious}
          comparisonWeek={data.weeks.beforePrevious}
          comparisonLabel="the week before"
        />
        <WeekMetrics
          title="This week"
          period={periods.current}
          metrics={data.weeks.current}
          comparison={data.comparison.currentVsPrevious}
          comparisonWeek={data.weeks.previous}
          comparisonLabel="last week"
        />
      </div>

      <div className="analytics-secondary-grid">
        <section className="analytics-card">
          <header className="analytics-card-heading">
            <div><h2>Current pipeline</h2><p>Open leads by stage</p></div>
          </header>
          <div className="analytics-pipeline-list">
            {Object.entries(data.pipeline).map(([stage, count]) => (
              <div key={stage}><span>{stage}</span><strong>{count}</strong></div>
            ))}
          </div>
        </section>

        <section className="analytics-card">
          <header className="analytics-card-heading">
            <div><h2>Top cities</h2><p>Current won leads by city</p></div>
          </header>
          {data.cityWins.length ? (
            <ol className="analytics-city-list">
              {data.cityWins.map((item) => (
                <li key={item.city}><span>{item.city}</span><strong>{item.won} won</strong></li>
              ))}
            </ol>
          ) : <p className="analytics-empty">No won leads with a city recorded yet.</p>}
        </section>
      </div>

      <section className="analytics-forecast">
        <header className="analytics-card-heading">
          <div>
            <span className="section-kicker">Rule-based projection</span>
            <h2>Next week forecast</h2>
            <p>Expected outcomes from the active pipeline; this estimates conversion potential, not closing dates.</p>
          </div>
        </header>
        <div className="analytics-forecast-totals">
          <article><span>Expected won</span><strong>{formatExpected(data.forecast.expectedWon)}</strong></article>
          <article><span>Expected lost</span><strong>{formatExpected(data.forecast.expectedLost)}</strong></article>
          <article><span>Active leads scored</span><strong>{data.forecast.leads.length}</strong></article>
        </div>

        <div className="analytics-forecast-columns">
          <section>
            <h3>Highest win likelihood</h3>
            {data.forecast.leads.length ? (
              <ol className="analytics-lead-list">
                {data.forecast.leads.slice(0, 6).map((lead) => <LeadOdds key={lead.id} lead={lead} />)}
              </ol>
            ) : <p className="analytics-empty">Add an active lead to see its estimated odds.</p>}
          </section>
          <section>
            <h3>At risk of loss</h3>
            {atRisk.length ? (
              <ol className="analytics-lead-list">
                {atRisk.map((lead) => (
                  <li className="analytics-lead-row" key={lead.id}>
                    <div className="analytics-lead-copy">
                      <strong>{lead.company}</strong>
                      <span>{lead.status} stage · {lead.historicalOutcomes
                        ? `Based on ${lead.historicalOutcomes} historical outcomes`
                        : 'Starting estimate'}</span>
                    </div>
                    <div className="analytics-lead-score analytics-loss-score">
                      <strong>{lead.lossProbability}%</strong><span>loss chance</span>
                    </div>
                  </li>
                ))}
              </ol>
            ) : <p className="analytics-empty">No active leads at risk.</p>}
          </section>
        </div>

        <section className="analytics-followups">
          <h3>Leads needing follow-up</h3>
          {followUps.length ? (
            <ul className="analytics-followup-list">
              {followUps.map((lead) => (
                <li key={lead.id}>
                  <span><strong>{lead.company}</strong><small>{lead.status} stage</small></span>
                  <span className={lead.followUpReason === 'Follow-up overdue' ? 'analytics-overdue' : ''}>
                    {lead.followUpReason}
                  </span>
                </li>
              ))}
            </ul>
          ) : <p className="analytics-empty">No follow-ups need attention next week.</p>}
        </section>

        <p className="analytics-method-note">
          Win odds use each stage’s recorded won/lost outcomes when available. With no recorded outcomes for a stage, the starting estimate is New 10%, Contacted 25%, and Meeting 60%. Estimates improve as status history accumulates.
        </p>
      </section>
    </section>
  )
}
