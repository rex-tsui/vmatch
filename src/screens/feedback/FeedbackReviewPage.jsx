import { formatFeedbackDate } from '../../lib/feedbackFields.js'
export default function FeedbackReviewPage({ records, selectedReference, onSelectRecord, onEdit, summaryLabels, formatAnswer, activitySelected = false }) {
  const selectedRecord = records.find((record) => record.submission_reference === selectedReference)
  return (
    <>
      <div className="mobile-page-intro">
        <p>My feedback</p>
        <h1>View saved feedback</h1>
        <span>{activitySelected ? 'View your answers for this activity and edit them.' : 'Select a submitted activity to see your answers and edit them.'}</span>
      </div>
      <section className="review-section">
        <div className="review-section-heading"><h2>Submitted feedback ({records.length})</h2></div>
        {records.length === 0 ? (
          <p className="p-4 text-sm text-[#6B7280]">No saved feedback yet.</p>
        ) : (
          <div className="p-3 space-y-3">
            {[...records].reverse().map((record) => (
              <div key={record.submission_reference} className="rounded-xl border border-[#D1D5DB] bg-white p-3">
                <p className="font-semibold text-[#1F2937]">{record.activity_title || 'Activity unavailable'}</p>
                <p className="text-xs text-[#6B7280]">Submitted {formatFeedbackDate(record.submitted_at)}</p>
                <button type="button" className="nav-button nav-button-primary mt-3 w-full" onClick={() => onSelectRecord(record.submission_reference)}>View Answers</button>
              </div>
            ))}
          </div>
        )}
      </section>
      {selectedRecord && (
        <section className="review-section mt-4">
          <div className="review-section-heading">
            <h2>Saved answers</h2>
            <button type="button" onClick={() => onEdit(selectedRecord.submission_reference)}>Edit</button>
          </div>
          <dl>
            {Object.keys(summaryLabels).map((field) => (
              <div key={field}><dt>{summaryLabels[field]}</dt><dd>{formatAnswer(field, selectedRecord[field])}</dd></div>
            ))}
          </dl>
          <button type="button" className="nav-button nav-button-primary mt-4 w-full" onClick={() => onEdit(selectedRecord.submission_reference)}>Edit Feedback</button>
        </section>
      )}
    </>
  )
}
