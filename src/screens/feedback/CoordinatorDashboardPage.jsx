
export default function CoordinatorDashboardPage({ selectedActivity, setSelectedActivity, setExpandedRecord, activityIds, dashboardRecords, activityRecords, averageSatisfaction, distribution, expandedRecord, summaryLabels, formatAnswer }) {
  return (
    <>
              <label className="dashboard-label" htmlFor="activity-selector">Activity</label>
              <select
                id="activity-selector"
                className="dashboard-select"
                value={selectedActivity}
                onChange={(event) => {
                  setSelectedActivity(event.target.value)
                  setExpandedRecord(null)
                }}
              >
                <option value="">Choose an activity</option>
                {activityIds.map((activity) => (
                  <option key={activity} value={activity}>
                    {dashboardRecords.find((record) => record.activity_id === activity)?.activity_title || activity} ({dashboardRecords.filter((record) => record.activity_id === activity).length})
                  </option>
                ))}
              </select>
              {!selectedActivity ? <p className="mt-4 text-sm text-[#6B7280]" role="status">Choose an activity above to view its feedback.</p> : <>
              <h1 className="activity-name">{dashboardRecords.find((record) => record.activity_id === selectedActivity)?.activity_title || selectedActivity}</h1>

              <div className="dashboard-metrics">
                <article><span>Total submissions</span><strong>{activityRecords.length}</strong></article>
                <article><span>Average satisfaction</span><strong>{averageSatisfaction} / 5</strong></article>
              </div>

              {[
                ['Workload', 'workload'],
                ['Fatigue level', 'fatigue_level'],
                ['Volunteer again', 'volunteer_again'],
              ].map(([label, field]) => (
                <section className="distribution-card" key={field}>
                  <h2>{label}</h2>
                  {Object.entries(distribution(field)).map(([answer, count]) => (
                    <div key={answer}><span>{answer}</span><strong>{count}</strong></div>
                  ))}
                </section>
              ))}

              <section className="feedback-records">
                <h2>Individual feedback</h2>
                <div className="record-list">
                  {activityRecords.map((record, index) => (
                    <article className="record-item" key={`${record.submission_reference}-${index}`}>
                      <button
                        type="button"
                        className={expandedRecord === index ? 'is-active' : ''}
                        onClick={() => setExpandedRecord(expandedRecord === index ? null : index)}
                        aria-expanded={expandedRecord === index}
                      >
                        <span>{record.submission_reference || `LOCAL-${index + 1}`}</span>
                        <small>{new Date(record.submitted_at).toLocaleDateString()}</small>
                      </button>
                      <div className="concern-indicators">
                        {record.workload === 'Too heavy' && <span>Workload concern</span>}
                        {record.fatigue_level === 'Very tired' && <span>Fatigue concern</span>}
                        {record.workload === 'Too heavy' && record.fatigue_level === 'Very tired' && <strong>Prioritise review</strong>}
                      </div>
                      {expandedRecord === index && (
                        <div className="record-detail">
                          <h3>Complete answers</h3>
                          <p className="record-date">{new Date(record.submitted_at).toLocaleString()}</p>
                          <dl>
                            {Object.keys(summaryLabels).map((field) => (
                              <div key={field}>
                                <dt>{summaryLabels[field]}</dt>
                                <dd>{formatAnswer(field, record[field])}</dd>
                              </div>
                            ))}
                          </dl>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              </section>
              <p className="indicator-disclaimer">Indicators highlight responses for coordinator review only. They do not diagnose burnout or automatically change schedules.</p>
              </>}
    </>
  )
}
