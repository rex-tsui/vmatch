import { useEffect, useRef, useState } from 'react'
import { Link, Navigate, useNavigate, useSearchParams } from 'react-router-dom'
import { useAuth } from '../../auth/useAuth.js'
import { PrimaryButton } from '../../components/Fields.jsx'
import { initialForm, summaryLabels, validateFeedback, formatAnswer } from '../../lib/feedbackFields.js'
import { AllFeedbackQuestions } from './FeedbackQuestions.jsx'
import FeedbackReviewPage from './FeedbackReviewPage.jsx'
import CoordinatorDashboardPage from './CoordinatorDashboardPage.jsx'
import './feedback.css'

function FeedbackFrame({ children, selecting = false }) {
  const { feedback, session } = useAuth()
  const [params] = useSearchParams()
  const activityId = params.get('activity_id') || params.get('activity')
  const activityQuery = activityId ? `?activity=${encodeURIComponent(activityId)}` : ''
  return <div className={`feedback-page${selecting ? ' is-selecting' : ''}`}>
    {session.role === 'volunteer' && <nav className="feedback-links" aria-label="Feedback pages">
      <Link to={`/volunteer/feedback${activityQuery}`}>Submit feedback</Link>
      <Link to={`/volunteer/feedback/review${activityQuery}`}>My feedback</Link>
    </nav>}
    {feedback.mode === 'demo' && <p className="dashboard-warning">Demo mode: feedback is saved in this browser only. Supabase is not configured.</p>}
    {children}
  </div>
}

function LoadError({ error, retry }) {
  return <div role="alert"><p>{error}</p><button type="button" className="nav-button nav-button-secondary" onClick={retry}>Try again</button></div>
}

function ActivityPicker({ title, description, activities, onSelect, emptyMessage }) {
  return <div className="activity-picker-stage">
    <section className="activity-picker-card" aria-labelledby="activity-picker-heading">
      <p className="activity-picker-eyebrow">Activity feedback</p>
      <h1 id="activity-picker-heading">{title}</h1>
      <p className="activity-picker-description">{description}</p>
      {activities.length ? <>
        <label className="dashboard-label" htmlFor="feedback-activity">Activity</label>
        <select id="feedback-activity" className="dashboard-select" value="" onChange={(event) => {
          if (activities.some((activity) => activity.id === event.target.value)) onSelect(event.target.value)
        }}>
          <option value="">Choose an activity</option>
          {activities.map((activity) => <option key={activity.id} value={activity.id}>{activity.title || 'Activity unavailable'}</option>)}
        </select>
      </> : <p role="status">{emptyMessage}</p>}
    </section>
  </div>
}

export function FeedbackForm() {
  const { feedback, session } = useAuth()
  const [params] = useSearchParams()
  const reference = params.get('edit')
  const requestedActivity = params.get('activity_id') || params.get('activity')
  const requestKey = JSON.stringify([reference, requestedActivity])
  const navigate = useNavigate()
  const [state, setState] = useState({ loading: true, error: '', activities: [], records: [], activityId: '', form: initialForm })
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState('')
  const [savedRecord, setSavedRecord] = useState(null)
  const [attempt, setAttempt] = useState(0)
  const submitting = useRef(false)
  const formRef = useRef(null)
  const focusValidationError = useRef(false)
  const successRef = useRef(null)

  useEffect(() => {
    if (!savedRecord) return
    const main = successRef.current?.closest('main')
    if (main) main.scrollTop = 0
    successRef.current?.focus({ preventScroll: true })
  }, [savedRecord])

  useEffect(() => {
    if (!focusValidationError.current) return
    focusValidationError.current = false
    const firstError = formRef.current?.querySelector('.question-block[aria-invalid="true"]')
    firstError?.scrollIntoView?.({ block: 'start' })
    firstError?.focus({ preventScroll: true })
  }, [errors])

  useEffect(() => {
    let active = true
    Promise.all([feedback.eligibleActivities(session), feedback.list(session)])
      .then(([activities, records]) => {
        const record = reference ? records.find((row) => row.submission_reference === reference) : null
        if (reference && !record) throw new Error('Saved feedback not found.')
        if (record && requestedActivity && record.activity_id !== requestedActivity) throw new Error('Saved feedback not found for this activity.')
        if (record && !activities.some((row) => row.id === record.activity_id)) activities.push({ id: record.activity_id, title: record.activity_title })
        if (requestedActivity && !record && !activities.some((row) => row.id === requestedActivity) && !records.some((row) => row.activity_id === requestedActivity)) throw new Error('You can only give feedback for an activity you have applied to.')
        if (active) {
          setState({ requestKey, loading: false, error: '', activities, records, activityId: record?.activity_id || '', form: record ? { ...initialForm, ...record } : { ...initialForm } })
          setSavedRecord(null)
          setErrors({})
          setSaveError('')
        }
      }).catch((error) => { if (active) setState((value) => ({ ...value, requestKey, loading: false, error: error.message })) })
    return () => { active = false }
  }, [feedback, session, reference, requestedActivity, requestKey, attempt])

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
      setSavedRecord(record)
    } catch (error) {
      setSaveError(error.message)
    } finally {
      submitting.current = false
      setSaving(false)
    }
  }

  if (state.loading || state.requestKey !== requestKey) return <FeedbackFrame><p role="status">Loading feedback…</p></FeedbackFrame>
  if (state.error) return <FeedbackFrame><LoadError error={state.error} retry={() => setAttempt((value) => value + 1)} /></FeedbackFrame>

  const existingRecord = !reference && state.records.find((row) => row.activity_id === state.activityId)
  if (existingRecord && !savedRecord) return <Navigate replace to={`/volunteer/feedback/review?activity=${encodeURIComponent(state.activityId)}&reference=${encodeURIComponent(existingRecord.submission_reference)}`} />

  if (savedRecord) return <FeedbackFrame selecting>
    <div className="activity-picker-stage">
      <section className="activity-picker-card feedback-submission-success" ref={successRef} tabIndex={-1} aria-labelledby="feedback-success-title">
        <div role="status">
          <svg className="feedback-success-check" aria-hidden="true" width="96" height="96" viewBox="0 0 96 96" fill="none">
            <circle cx="48" cy="48" r="46" fill="#DCFCE7" />
            <path d="M25 49L41 65L72 33" stroke="#15803D" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          <h1 id="feedback-success-title">{reference ? 'Feedback updated successfully!' : 'Feedback submitted successfully!'}</h1>
          <p className="activity-picker-description">Thank you for sharing your experience.</p>
        </div>
        <button type="button" className="nav-button nav-button-primary w-full" onClick={() => navigate(`/volunteer/feedback/review?activity=${encodeURIComponent(savedRecord.activity_id)}&reference=${encodeURIComponent(savedRecord.submission_reference)}`)}>View feedback</button>
      </section>
    </div>
  </FeedbackFrame>

  return <FeedbackFrame selecting={!hasSelectedActivity}>
    {state.loading ? <p role="status">Loading feedback…</p> : state.error ? <LoadError error={state.error} retry={() => setAttempt((value) => value + 1)} /> : !hasSelectedActivity ?
      <ActivityPicker title="Choose an activity" description="Select an activity you have applied to before giving feedback." activities={state.activities} onSelect={selectActivity} emptyMessage="No activities available for feedback. You can leave feedback for an activity you have applied to." /> : <>
      <div className="mobile-page-intro"><p>Activity feedback</p><h1>{reference ? 'Edit your feedback' : 'Tell us about your experience'}</h1><span>{state.activities.find((activity) => activity.id === state.activityId)?.title}</span></div>
      {reference ? <Link className="feedback-change-activity" to={requestedActivity ? `/volunteer/activities/${encodeURIComponent(requestedActivity)}` : '/volunteer/feedback/review'}>{requestedActivity ? 'Back to activity' : 'Back to my feedback'}</Link> : <button type="button" className="feedback-change-activity" disabled={saving} onClick={() => selectActivity('')}>Change activity</button>}
      <form ref={formRef} onSubmit={submit} noValidate>
        <p className="mb-4 text-sm text-[#6B7280]">Answer all required selections. Written comments are optional.</p>
        {Object.values(errors).some(Boolean) && <p role="alert" className="mb-4 text-sm font-semibold text-[#B91C1C]">Please answer the questions marked in red below. {errors.activity}</p>}
        <fieldset disabled={saving}>
          <AllFeedbackQuestions form={state.form} errors={errors} updateField={updateField} togglePreference={(value) => updateField('future_preferences', state.form.future_preferences.includes(value) ? state.form.future_preferences.filter((item) => item !== value) : [...state.form.future_preferences, value])} idPrefix="feedback-form" />
        </fieldset>
        {saveError && <p role="alert">{saveError}</p>}
        <button type="submit" className="nav-button nav-button-primary mt-4 w-full" disabled={saving}>{saving ? 'Saving…' : reference ? 'Save Changes' : 'Submit Feedback'}</button>
      </form></>}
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
  const [params] = useSearchParams()
  const navigate = useNavigate()
  const [activityId, setActivityId] = useState('')
  const [selectedReference, setSelectedReference] = useState(null)
  const activities = [...new Map(records.map((record) => [record.activity_id, { id: record.activity_id, title: record.activity_title }])).values()]
  const activityRecords = records.filter((row) => row.activity_id === activityId)
  return <FeedbackFrame selecting={!activityId}>
    {params.get('saved') === '1' && <p className="success-state mb-4" role="status">Feedback saved successfully!</p>}
    {loading ? <p role="status">Loading feedback…</p> : error ? <LoadError error={error} retry={retry} /> : !activityId ?
      <ActivityPicker title="View saved feedback" description="Choose an activity to view and edit your feedback." activities={activities} onSelect={(id) => { setActivityId(id); setSelectedReference(null) }} emptyMessage="No saved feedback yet." /> : <>
      <PrimaryButton className="mb-5" onClick={() => { setActivityId(''); setSelectedReference(null) }}>Back to activity selection</PrimaryButton>
      <FeedbackReviewPage activitySelected records={activityRecords} selectedReference={selectedReference || activityRecords[0]?.submission_reference} onSelectRecord={setSelectedReference} onEdit={(reference) => navigate(`/volunteer/feedback?edit=${encodeURIComponent(reference)}&activity=${encodeURIComponent(activityId)}`)} summaryLabels={summaryLabels} formatAnswer={formatAnswer} />
    </>}
  </FeedbackFrame>
}

export function FeedbackDashboard() {
  const { loading, records, error, retry } = useFeedbackRecords()
  const { activities: activitiesApi, session } = useAuth()
  const [activityState, setActivityState] = useState({ loading: true, activities: [], error: '' })
  const [activityAttempt, setActivityAttempt] = useState(0)
  const [selected, setSelected] = useState('')
  const [expandedRecord, setExpandedRecord] = useState(null)
  useEffect(() => {
    let active = true
    Promise.resolve().then(() => activitiesApi.listCoordinatorPublished()).then((activities) => {
      const own = activities.filter((activity) => activity.organisation === session.organisationName)
      if (active) setActivityState({ loading: false, activities: own, error: '' })
    }).catch((error) => { if (active) setActivityState({ loading: false, activities: [], error: error.message }) })
    return () => { active = false }
  }, [activitiesApi, session.organisationName, activityAttempt])
  const selectedActivity = activityState.activities.find((row) => row.id === selected)
  const activity = selectedActivity?.id || ''
  const rows = records.filter((row) => row.activity_id === activity)
  const average = rows.length ? (rows.reduce((total, row) => total + row.overall_satisfaction, 0) / rows.length).toFixed(1) : '—'
  const distribution = (field) => rows.reduce((counts, row) => {
    const answer = row[field] || 'Not provided'
    counts[answer] = (counts[answer] || 0) + 1
    return counts
  }, {})
  return <FeedbackFrame selecting={!activity}>
    {loading || activityState.loading ? <p role="status">Loading feedback…</p> : error ? <LoadError error={error} retry={retry} /> : activityState.error ? <LoadError error={activityState.error} retry={() => { setActivityState((current) => ({ ...current, loading: true })); setActivityAttempt((value) => value + 1) }} /> : !activity ?
      <ActivityPicker title="Feedback overview" description="Choose an activity to view its feedback." activities={activityState.activities} onSelect={(id) => { setSelected(id); setExpandedRecord(null) }} emptyMessage="No published activities for your organization yet." /> : <>
      <PrimaryButton className="mb-5" onClick={() => { setSelected(''); setExpandedRecord(null) }}>Back to activity selection</PrimaryButton>
      <div className="mobile-page-intro"><p>Organization</p><h1>Feedback overview</h1><span>Review feedback for your organization’s activities.</span></div>
      <CoordinatorDashboardPage key={activity} activityTitle={selectedActivity.title} selectedActivity={activity} setExpandedRecord={(index) => setExpandedRecord(index === null ? null : { activity, index })} dashboardRecords={records} activityRecords={rows} averageSatisfaction={average} distribution={distribution} expandedRecord={expandedRecord?.activity === activity ? expandedRecord.index : null} summaryLabels={summaryLabels} formatAnswer={formatAnswer} />
    </>}
  </FeedbackFrame>
}
