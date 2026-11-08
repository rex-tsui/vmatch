import { formatFeedbackDate } from '../../lib/feedbackFields.js'
export default function FeedbackReviewPage({ records, selectedReference, onEdit, summaryLabels, formatAnswer, activitySelected = false }) {
  const selectedRecord = records.find((record) => record.submission_reference === selectedReference)
  return (
    <>
      <div className="mobile-page-intro">
        <p>My feedback</p>
        <h1>View saved feedback</h1>
        <span>{activitySelected ? 'View your answers for this activity and edit them.' : 'Select a submitted activity to see your answers and edit them.'}</span>
      </div>
      {!selectedRecord && <p role="status">No saved feedback yet.</p>}
      {selectedRecord && (
        <section className="review-section">
          <div className="border-b border-[#D1D5DB] p-4">
            <h2 className="font-semibold text-[#1F2937]">{selectedRecord.activity_title || 'Activity unavailable'}</h2>
            <p className="mt-1 text-xs text-[#6B7280]">Submitted {formatFeedbackDate(selectedRecord.submitted_at)}</p>
          </div>
          <div className="review-section-heading">
            <h2>Saved answers</h2>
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
