import { useState } from 'react'
import { PageTitle } from '../components/PageTitle.jsx'
import { FeedbackAnswers } from '../components/feedback/FeedbackAnswers.jsx'
import { sampleFeedback, sampleFeedbackActivities } from '../lib/feedback.js'
import { hasSupabaseConfig } from '../lib/supabase.js'
import '../components/feedback/feedback.css'

export function CoordinatorFeedback() {
  const [selectedActivity, setSelectedActivity] = useState('pantry-packing')
  const [expandedRecord, setExpandedRecord] = useState(null)
  const demo = !hasSupabaseConfig()
  const records = demo ? sampleFeedback.filter((record) => record.activity_id === selectedActivity) : []
  const average = records.length ? (records.reduce((sum, record) => sum + record.overall_satisfaction, 0) / records.length).toFixed(1) : '—'
  return <div className="feedback-feature">
    <div className="mobile-page-intro"><PageTitle>Feedback overview</PageTitle></div>
    <div className="dashboard-warning"><strong>Frontend preview</strong><p>{demo ? 'Illustrative activities and sample feedback only. Volunteer previews do not appear here.' : 'Feedback storage is not connected. No feedback has been loaded.'}</p></div>
    {demo && <>
      <label className="dashboard-label" htmlFor="feedback-activity">Sample activity</label>
      <select id="feedback-activity" className="dashboard-select" value={selectedActivity} onChange={(event) => { setSelectedActivity(event.target.value); setExpandedRecord(null) }}>
        {sampleFeedbackActivities.map((activity) => <option key={activity.id} value={activity.id}>
          {activity.title} ({sampleFeedback.filter((record) => record.activity_id === activity.id).length})
        </option>)}
      </select>
    </>}
    <div className="dashboard-metrics"><article><span>Total submissions</span><strong>{records.length}</strong></article><article><span>Average satisfaction</span><strong>{average} / 5</strong></article></div>
    {!records.length && <p role="status" className="mb-4 text-sm text-[#6B7280]">No feedback to display.</p>}
    {records.length > 0 && [['Workload', 'workload'], ['Fatigue level', 'fatigue_level'], ['Volunteer again', 'volunteer_again']].map(([title, field]) => {
      const distribution = records.reduce((counts, record) => ({ ...counts, [record[field]]: (counts[record[field]] ?? 0) + 1 }), {})
      return <section className="distribution-card" key={field}><h2>{title}</h2>{Object.entries(distribution).map(([answer, count]) => <div key={answer}><span>{answer}</span><strong>{count}</strong></div>)}</section>
    })}
    <section className="feedback-records"><h2>Individual feedback</h2><div className="record-list">
      {records.map((record) => <article className="record-item" key={record.submission_reference}>
        <button type="button" aria-expanded={expandedRecord === record.submission_reference} onClick={() => setExpandedRecord(expandedRecord === record.submission_reference ? null : record.submission_reference)}><span>{record.submission_reference}</span><small>Sample data</small></button>
        <div className="concern-indicators">{record.workload === 'Too heavy' && <span>Workload concern</span>}{record.fatigue_level === 'Very tired' && <span>Fatigue concern</span>}{record.coordinator_follow_up === 'Yes' && <strong>Follow-up requested</strong>}</div>
        {expandedRecord === record.submission_reference && <div className="record-detail"><h3>Complete answers</h3><FeedbackAnswers feedback={record} /></div>}
      </article>)}
    </div></section>
    <p className="indicator-disclaimer">Indicators highlight responses for coordinator review only. They do not diagnose burnout or automatically change schedules.</p>
  </div>
}
