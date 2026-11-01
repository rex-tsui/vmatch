import { Link, Navigate, useOutletContext } from 'react-router-dom'
import { PageTitle } from '../components/PageTitle.jsx'
import { FeedbackAnswers } from '../components/feedback/FeedbackAnswers.jsx'
import { validateFeedback } from '../lib/feedback.js'

export function FeedbackReview() {
  const { form, preview, setPreview, activityId } = useOutletContext()
  const formPath = `/volunteer/activities/${activityId}/feedback`
  if (Object.keys(validateFeedback(form)).length) return <Navigate to={formPath} replace />

  function submitPreview() {
    if (preview) return
    setPreview({ ...form, submitted_at: new Date().toISOString() })
  }
  return <>
    <div className="mobile-page-intro"><PageTitle>Review feedback</PageTitle><span>Check every answer before completing this preview.</span></div>
    {preview && <div className="success-state mb-4" role="status">
      <h2 className="text-lg font-bold">Feedback preview complete</h2>
      <p>Your answers have not been saved or uploaded.</p>
    </div>}
    <section className="review-section">
      <div className="review-section-heading"><h2>All feedback answers</h2>{!preview && <Link className="text-sm text-[#0F766E]" to={formPath}>Edit Feedback</Link>}</div>
      <FeedbackAnswers feedback={preview ?? form} />
    </section>
    <button className="nav-button nav-button-primary mt-4 w-full" type="button" onClick={submitPreview} disabled={Boolean(preview)}>
      {preview ? 'Preview complete' : 'Complete feedback preview'}
    </button>
    <Link className="mt-4 block text-center text-sm text-[#0F766E]" to={`/volunteer/activities/${activityId}`}>Back to activity</Link>
  </>
}
