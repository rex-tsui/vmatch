import { useEffect, useState } from 'react'
import { Link, Outlet, useNavigate, useOutletContext, useParams } from 'react-router-dom'
import { useAuth } from '../auth/useAuth.js'
import { PageTitle } from '../components/PageTitle.jsx'
import { FeedbackQuestions } from '../components/feedback/FeedbackQuestions.jsx'
import { emptyFeedback, validateFeedback } from '../lib/feedback.js'
import '../components/feedback/feedback.css'

// The nested form and review share one draft. Leaving this flow clears it.
export function FeedbackFlow() {
  const { session } = useAuth()
  const { activityId } = useParams()
  return <FeedbackDraft key={`${session.id}:${activityId}`} />
}

function FeedbackDraft() {
  const { activities } = useAuth()
  const { activityId } = useParams()
  const [form, setForm] = useState(emptyFeedback)
  const [errors, setErrors] = useState({})
  const [preview, setPreview] = useState(null)
  const [result, setResult] = useState({ loading: true })
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => activities.getPublishedById(activityId)).then((activity) => {
      if (active) setResult(activity ? { activity } : { error: 'Activity not found.' })
    }).catch(() => {
      if (active) setResult({ error: 'Activity could not be loaded.' })
    })
    return () => { active = false }
  }, [activities, activityId])

  return <div className="feedback-feature">
    {result.loading ? <p role="status">Loading activity…</p> : result.error ? <p role="alert">{result.error}</p> : <>
      <p className="mb-3 text-sm font-semibold text-[#0F766E]">{result.activity.title}</p>
      <p className="dashboard-warning">Frontend preview only. Feedback is not saved or sent to the coordinator. Leaving this flow or refreshing clears your answers.</p>
      <Outlet context={{ form, setForm, errors, setErrors, preview, setPreview, activityId }} />
    </>}
  </div>
}

export function VolunteerFeedback() {
  const { form, setForm, errors, setErrors, preview, activityId } = useOutletContext()
  const navigate = useNavigate()
  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }
  function togglePreference(value) {
    setForm((current) => ({ ...current, future_preferences: current.future_preferences.includes(value)
      ? current.future_preferences.filter((item) => item !== value) : [...current.future_preferences, value] }))
    setErrors((current) => ({ ...current, future_preferences: undefined }))
  }
  function review(event) {
    event.preventDefault()
    const nextErrors = validateFeedback(form)
    setErrors(nextErrors)
    if (!Object.keys(nextErrors).length) navigate('review')
  }
  return <>
    <div className="mobile-page-intro"><PageTitle>Volunteer feedback</PageTitle><span>Tell us about your experience. Selections are required; written comments are optional.</span></div>
    {preview ? <p role="status">This feedback preview is complete. <Link to="review" className="text-[#0F766E] underline">View answers</Link></p> :
      <form onSubmit={review} noValidate>
        {Object.values(errors).some(Boolean) && <p role="alert" className="mb-4 text-sm text-red-700">Please answer all highlighted selection questions.</p>}
        <FeedbackQuestions form={form} errors={errors} updateField={updateField} togglePreference={togglePreference} />
        <button type="submit" className="nav-button nav-button-primary mt-4 w-full">Review Feedback</button>
      </form>}
    <Link className="mt-4 block text-center text-sm text-[#0F766E]" to={`/volunteer/activities/${activityId}`}>Back to activity</Link>
  </>
}
