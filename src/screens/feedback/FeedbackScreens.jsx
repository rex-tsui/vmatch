import { useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import { initialForm, summaryLabels, validateFeedback, formatAnswer } from '../../lib/feedbackFields.js'
import { AllFeedbackQuestions } from './FeedbackQuestions.jsx'
import FeedbackReviewPage from './FeedbackReviewPage.jsx'
import CoordinatorDashboardPage from './CoordinatorDashboardPage.jsx'
import './feedback.css'

function FeedbackFrame({ children }) {
  const { feedback, session } = useAuth()
  return <div className="feedback-page">
    {session.role === 'volunteer' && <nav className="feedback-links" aria-label="Feedback pages">
      <Link to="/volunteer/feedback">Submit feedback</Link>
      <Link to="/volunteer/feedback/review">My feedback</Link>
    </nav>}
    {feedback.mode === 'demo' && <p className="dashboard-warning">Demo mode: feedback is saved in this browser only. Supabase is not configured.</p>}
    {children}
  </div>
}

function LoadError({ error, retry }) {
  return <div role="alert"><p>{error}</p><button type="button" className="nav-button nav-button-secondary" onClick={retry}>Try again</button></div>
}

export function FeedbackForm() {
  const { feedback, session } = useAuth()
  const [params] = useSearchParams()
  const reference = params.get('edit')
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, error: '', activities: [], activityId: '', form: initialForm })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [attempt, setAttempt] = useState(0)
  const submitting = useRef(false)
  const formRef = useRef(null)
  const focusValidationError = useRef(false)

  useEffect(() => {
    if (!focusValidationError.current) return
    focusValidationError.current = false
    const firstError = formRef.current?.querySelector('.question-block[aria-invalid="true"]')
    firstError?.scrollIntoView?.({ block: 'start' })
    firstError?.focus({ preventScroll: true })
  }, [errors])

  useEffect(() => {
    let active = true
    Promise.all([feedback.eligibleActivities(session), reference ? feedback.list(session) : Promise.resolve([])])
      .then(([activities, records]) => {
        const record = reference ? records.find((row) => row.submission_reference === reference) : null
        if (reference && !record) throw new Error('Saved feedback not found.')
        if (record && !activities.some((row) => row.id === record.activity_id)) activities.push({ id: record.activity_id, title: record.activity_title })
        if (active) setState({ loading: false, error: '', activities, activityId: record?.activity_id || '', form: record ? { ...initialForm, ...record } : { ...initialForm } })
      }).catch((error) => { if (active) setState((value) => ({ ...value, loading: false, error: error.message })) })
    return () => { active = false }
  }, [feedback, session, reference, attempt])

  const hasSelectedActivity = state.activities.some((row) => row.id === state.activityId)

  function selectActivity(activityId) {
    setState((current) => ({ ...current, activityId, form: { ...initialForm } }))
    setErrors({})
    setSaveError('')
  }

  function updateField(field, value) {
    setState((current) => ({ ...current, form: { ...current.form, [field]: value } }))
    setErrors((current) => ({ ...current, [field]: undefined }))
    setSaveError('')
  }

  async function submit(event) {
    event.preventDefault()
    if (submitting.current) return
    const nextErrors = validateFeedback(state.form)
    if (!state.activities.some((row) => row.id === state.activityId)) nextErrors.activity = 'Choose an activity you have applied to.'
    focusValidationError.current = Object.keys(nextErrors).length > 0
    setErrors(nextErrors)
    if (Object.keys(nextErrors).length) return
    submitting.current = true
    setSaving(true)
    setSaveError('')
    try {
      const record = await feedback.save(session, state.activityId, state.form, reference)
      navigate(`/volunteer/feedback/review?reference=${encodeURIComponent(record.submission_reference)}&saved=1`)
    } catch (error) {
      setSaveError(error.message)
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  return <FeedbackFrame>
    <div className="mobile-page-intro"><p>Activity feedback</p><h1>{reference ? 'Edit your feedback' : 'Tell us about your experience'}</h1><span>{reference ? 'Update your answers for the activity shown below.' : 'First, choose an activity you have applied to. Then tell us about your experience.'}</span></div>
    {state.loading ? <p role="status">Loading feedback…</p> : state.error ? <LoadError error={state.error} retry={() => setAttempt((value) => value + 1)} /> : !state.activities.length ? <p>No activities available for feedback. You can leave feedback for an activity you have applied to.</p> :
      <form ref={formRef} onSubmit={submit} noValidate>
        <label className="dashboard-label" htmlFor="feedback-activity">Activity</label>
        <select id="feedback-activity" className="dashboard-select mb-5" required disabled={Boolean(reference) || saving} value={state.activityId} onChange={(event) => selectActivity(event.target.value)}>
          <option value="">Choose an activity</option>
          {state.activities.map((row) => <option key={row.id} value={row.id}>{row.title}</option>)}
        </select>
        {!hasSelectedActivity ? <p role="status">Choose your activity above to start the feedback form.</p> : <>
        <p className="mb-4 text-sm text-[#6B7280]">Answer all required selections. Written comments are optional.</p>
        {Object.values(errors).some(Boolean) && <p role="alert" className="mb-4 text-sm font-semibold text-[#B91C1C]">Please answer the questions marked in red below. {errors.activity}</p>}
        <fieldset disabled={saving}>
          <AllFeedbackQuestions form={state.form} errors={errors} updateField={updateField} togglePreference={(value) => updateField('future_preferences', state.form.future_preferences.includes(value) ? state.form.future_preferences.filter((item) => item !== value) : [...state.form.future_preferences, value])} idPrefix="feedback-form" />
        </fieldset>
        {saveError && <p role="alert">{saveError}</p>}
        <button type="submit" className="nav-button nav-button-primary mt-4 w-full" disabled={saving}>{saving ? 'Saving…' : reference ? 'Save Changes' : 'Submit Feedback'}</button>
        </>}
      </form>}
  </FeedbackFrame>
}

function useFeedbackRecords() {
  const { feedback, session } = useAuth()
  const [state, setState] = useState({ loading: true, records: [], error: '' })
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    feedback.list(session).then((records) => {
      if (active) setState({ loading: false, records, error: '' })
    }).catch((error) => { if (active) setState({ loading: false, records: [], error: error.message }) })
    return () => { active = false }
  }, [feedback, session, attempt])
  return { ...state, retry: () => setAttempt((value) => value + 1) }
}

export function FeedbackReview() {
  const { loading, records, error, retry } = useFeedbackRecords()
  const [params, setParams] = useSearchParams()
  const navigate = useNavigate()
  return <FeedbackFrame>
    {params.get('saved') === '1' && <p className="success-state mb-4" role="status">Feedback saved successfully!</p>}
    {loading ? <p role="status">Loading feedback…</p> : error ? <LoadError error={error} retry={retry} /> : <FeedbackReviewPage records={records} selectedReference={params.get('reference')} onSelectRecord={(reference) => setParams({ reference })} onEdit={(reference) => navigate(`/volunteer/feedback?edit=${encodeURIComponent(reference)}`)} summaryLabels={summaryLabels} formatAnswer={formatAnswer} />}
  </FeedbackFrame>
}

export function FeedbackDashboard() {
  const { loading, records, error, retry } = useFeedbackRecords()
  const [selected, setSelected] = useState('')
  const [expandedRecord, setExpandedRecord] = useState(null)
  const ids = [...new Set(records.map((row) => row.activity_id))]
  const activity = ids.includes(selected) ? selected : ids[0] || ''
  const rows = records.filter((row) => row.activity_id === activity)
  const average = rows.length ? (rows.reduce((total, row) => total + row.overall_satisfaction, 0) / rows.length).toFixed(1) : '—'
  const distribution = (field) => rows.reduce((counts, row) => {
    const answer = row[field] || 'Not provided'
    counts[answer] = (counts[answer] || 0) + 1
    return counts
  }, {})
  return <FeedbackFrame>
    <div className="mobile-page-intro"><p>Organization</p><h1>Feedback overview</h1><span>Review feedback for your organization’s activities.</span></div>
    {loading ? <p role="status">Loading feedback…</p> : error ? <LoadError error={error} retry={retry} /> : !records.length ? <p>No feedback has been submitted for your organization yet.</p> : <CoordinatorDashboardPage selectedActivity={activity} setSelectedActivity={setSelected} setExpandedRecord={setExpandedRecord} activityIds={ids} dashboardRecords={records} activityRecords={rows} averageSatisfaction={average} distribution={distribution} expandedRecord={expandedRecord} summaryLabels={summaryLabels} formatAnswer={formatAnswer} />}
  </FeedbackFrame>
}
