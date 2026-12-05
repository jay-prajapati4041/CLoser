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

function WeeklyOutcomesChart({ data }) {
  const series = [
    { label: 'Last week', metrics: data.weeks.previous },
    { label: 'This week so far', metrics: data.weeks.current },
    {
      label: 'Next week trend',
      metrics: data.trendProjection.nextWeek,
      forecast: true,
    },
  ]
  const chart = { width: 720, height: 270, left: 48, right: 16, top: 18, bottom: 220 }
  const plotWidth = chart.width - chart.left - chart.right
  const plotHeight = chart.bottom - chart.top
  const maxValue = Math.max(1, ...series.flatMap(({ metrics }) => [metrics.won, metrics.lost]))
  const axisMax = Math.max(1, Math.ceil(maxValue))
  const ticks = Array.from({ length: 5 }, (_, index) => (axisMax * index) / 4)
  const groupWidth = plotWidth / series.length
  const barWidth = 34
  const barGap = 9

  return (
    <section className="analytics-card analytics-chart-card">
      <header className="analytics-card-heading">
        <div>
          <h2>Won and lost by week</h2>
          <p>Last week, this week to date, and next week’s trend projection</p>
        </div>
        <div className="analytics-chart-legend" aria-hidden="true">
          <span><i className="analytics-chart-swatch analytics-won-swatch" />Won</span>
          <span><i className="analytics-chart-swatch analytics-lost-swatch" />Lost</span>
        </div>
      </header>
      <div className="analytics-chart-scroll">
        <svg
          className="analytics-chart-svg"
          viewBox={`0 0 ${chart.width} ${chart.height}`}
          role="img"
          aria-labelledby="analytics-chart-title analytics-chart-description"
        >
          <title id="analytics-chart-title">Won and lost deals by week</title>
          <desc id="analytics-chart-description">
            Won and Lost totals for last week and this week to date, followed by a next-week projection based on the weekly trend.
          </desc>
          {ticks.map((tick) => {
            const y = chart.bottom - (tick / axisMax) * plotHeight
            return (
              <g key={tick}>
                <line className="analytics-chart-gridline" x1={chart.left} y1={y} x2={chart.width - chart.right} y2={y} />
                <text className="analytics-chart-tick" x={chart.left - 10} y={y + 4} textAnchor="end">
                  {formatExpected(tick)}
                </text>
              </g>
            )
          })}
          {series.map((item, index) => {
            const center = chart.left + groupWidth * (index + 0.5)
            const values = [
              { key: 'won', value: item.metrics.won, color: 'analytics-won-bar' },
              { key: 'lost', value: item.metrics.lost, color: 'analytics-lost-bar' },
            ]
            return (
              <g key={item.label}>
                {values.map((entry, valueIndex) => {
                  const height = (entry.value / axisMax) * plotHeight
                  const x = center - barWidth - barGap / 2 + valueIndex * (barWidth + barGap)
                  const y = chart.bottom - height
                  return (
                    <g key={entry.key}>
                      <rect
                        className={`analytics-chart-bar ${entry.color}${item.forecast ? ' analytics-chart-forecast-bar' : ''}`}
                        x={x}
                        y={y}
                        width={barWidth}
                        height={height}
                        rx="4"
                      />
                      <text className="analytics-chart-value" x={x + barWidth / 2} y={Math.max(chart.top - 2, y - 7)} textAnchor="middle">
                        {formatExpected(entry.value)}
                      </text>
                    </g>
                  )
                })}
                <text className="analytics-chart-label" x={center} y={chart.bottom + 27} textAnchor="middle">
                  {item.label}
                </text>
              </g>
            )
          })}
        </svg>
      </div>
      <p className="analytics-chart-note">Dashed bars indicate forecast estimates, not closed deals.</p>
    </section>
  )
}

function WeeklyCountTable({ data }) {
  const nextWeekTotal = data.trendProjection.nextWeek.won + data.trendProjection.nextWeek.lost
  const columns = [
    { title: 'Week before last', metrics: data.weeks.beforePrevious },
    { title: 'Last week', metrics: data.weeks.previous },
    { title: 'This week to date', metrics: data.weeks.current },
    {
      title: 'Next week forecast',
      metrics: {
        won: data.trendProjection.nextWeek.won,
        lost: data.trendProjection.nextWeek.lost,
        totalClosed: nextWeekTotal,
        winRate: nextWeekTotal ? (data.trendProjection.nextWeek.won / nextWeekTotal) * 100 : null,
        lossRate: nextWeekTotal ? (data.trendProjection.nextWeek.lost / nextWeekTotal) * 100 : null,
      },
    },
  ]
  const rows = [
    { title: 'Won', value: (metrics) => formatExpected(metrics.won) },
    { title: 'Lost', value: (metrics) => formatExpected(metrics.lost) },
    { title: 'Total closed', value: (metrics) => formatExpected(metrics.totalClosed) },
    { title: 'Win rate', value: (metrics) => formatPercent(metrics.winRate) },
    { title: 'Loss rate', value: (metrics) => formatPercent(metrics.lossRate) },
  ]
  const lastWeekChange = data.comparison.previousVsBeforePrevious
  const currentWeekChange = data.comparison.currentVsPrevious

  return (
    <section className="analytics-card analytics-week-counts">
      <header className="analytics-card-heading">
        <div>
          <h2>Weekly Won/Lost outlook</h2>
          <p>Recorded results and the next-week trend forecast</p>
        </div>
      </header>
      <div className="analytics-count-table-wrap">
        <table className="analytics-count-table">
          <thead>
            <tr>
              <th scope="col">Outcome</th>
              {columns.map((column) => <th scope="col" key={column.title}>{column.title}</th>)}
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.title}>
                <th scope="row">{row.title}</th>
                {columns.map((column) => <td key={column.title}>{row.value(column.metrics)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="analytics-comparison">
        Last week vs week before: Won {formatDelta(lastWeekChange.wonDelta)}, Lost {formatDelta(lastWeekChange.lostDelta)}, win rate {formatDelta(lastWeekChange.winRateDelta, ' pp')}.
        {' '}This week to date vs last week: Won {formatDelta(currentWeekChange.wonDelta)}, Lost {formatDelta(currentWeekChange.lostDelta)}, win rate {formatDelta(currentWeekChange.winRateDelta, ' pp')}.
      </p>
    </section>
  )
}

export default function AnalyticsPanel({ data, isLoading, error, onRetry }) {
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
      <WeeklyOutcomesChart data={data} />
      <WeeklyCountTable data={data} />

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
            <span className="section-kicker">Weekly trend projection</span>
            <h2>Next week forecast</h2>
            <p>This week’s pace is projected to a full week, then its change from last week is extended to next week.</p>
          </div>
        </header>
        <div className="analytics-forecast-totals">
          <article><span>Predicted Won next week</span><strong>{formatExpected(data.trendProjection.nextWeek.won)}</strong></article>
          <article><span>Predicted Lost next week</span><strong>{formatExpected(data.trendProjection.nextWeek.lost)}</strong></article>
          <article>
            <span>Projected total this week</span>
            <strong>{formatExpected(data.trendProjection.projectedCurrentWeek.won + data.trendProjection.projectedCurrentWeek.lost)}</strong>
          </article>
        </div>

        <p className="analytics-method-note">
          Formula: max(0, 2 × projected current-week outcomes − last-week outcomes). Current-week pace uses at least one-seventh of a week to prevent unstable early-week division.
        </p>

        <section className="analytics-pipeline-forecast">
          <header>
            <h3>Pipeline-based comparison</h3>
            <p>A separate estimate based on each active lead’s stage and historical conversion data.</p>
          </header>
          <div className="analytics-forecast-totals">
            <article><span>Potential Won</span><strong>{formatExpected(data.forecast.expectedWon)}</strong></article>
            <article><span>Potential Lost</span><strong>{formatExpected(data.forecast.expectedLost)}</strong></article>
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
    </section>
  )
}
