import { formatFeedbackDate } from '../../lib/feedbackFields.js'
export default function CoordinatorDashboardPage({ activityTitle, selectedActivity, setSelectedActivity, setExpandedRecord, dashboardRecords, activityRecords, averageSatisfaction, distribution, expandedRecord, summaryLabels, formatAnswer }) {
  return (
    <>
              <button
                type="button"
                className="feedback-change-activity"
                onClick={() => {
                  setSelectedActivity('')
                  setExpandedRecord(null)
                }}
              >Change activity</button>
              <h2 className="activity-name">{activityTitle || dashboardRecords.find((record) => record.activity_id === selectedActivity)?.activity_title || 'Activity unavailable'}</h2>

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
                {activityRecords.length === 0 && <p role="status">No feedback has been submitted for this activity yet.</p>}
                <div className="record-list">
                  {activityRecords.map((record, index) => (
                    <article className="record-item" key={`${record.submission_reference}-${index}`}>
                      <button
                        type="button"
                        className={expandedRecord === index ? 'is-active' : ''}
                        onClick={() => setExpandedRecord(expandedRecord === index ? null : index)}
                        aria-expanded={expandedRecord === index}
                      >
                        <span>Feedback {index + 1}</span>
                        <small>{formatFeedbackDate(record.submitted_at)}</small>
                      </button>
                      <div className="concern-indicators">
                        {record.workload === 'Too heavy' && <span>Workload concern</span>}
                        {record.fatigue_level === 'Very tired' && <span>Fatigue concern</span>}
                        {record.workload === 'Too heavy' && record.fatigue_level === 'Very tired' && <strong>Prioritise review</strong>}
                      </div>
                      {expandedRecord === index && (
                        <div className="record-detail">
                          <h3>Complete answers</h3>
                          <p className="record-date">Submitted {formatFeedbackDate(record.submitted_at)}</p>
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
    </>
  )
}
