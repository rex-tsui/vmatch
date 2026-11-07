export const initialForm = {
  overall_satisfaction: 0,
  instruction_clarity: '',
  workload: '',
  fatigue_level: '',
  support_level: '',
  skills_utilisation: '',
  positive_feedback: '',
  improvement_feedback: '',
  volunteer_again: '',
  future_preferences: [],
  coordinator_follow_up: '',
}

const pageOneFields = [
  'overall_satisfaction',
  'workload',
  'fatigue_level',
  'volunteer_again',
]

const pageTwoRequiredFields = [
  'instruction_clarity',
  'support_level',
  'skills_utilisation',
  'future_preferences',
  'coordinator_follow_up',
]

export const allRequiredFields = [...pageOneFields, ...pageTwoRequiredFields]

export const validationMessages = {
  overall_satisfaction: 'Please select an overall rating.',
  workload: 'Please select the option that best describes your workload.',
  fatigue_level: 'Please tell us how tired you felt.',
  volunteer_again: 'Please tell us if you would volunteer again.',
  instruction_clarity: 'Please select how clear the instructions were.',
  support_level: 'Please select the level of support received.',
  skills_utilisation: 'Please select how much the role used your skills.',
  future_preferences: 'Please select at least one future preference.',
  coordinator_follow_up: 'Please choose whether you would like a follow-up.',
}

export const summaryLabels = {
  overall_satisfaction: 'How satisfied were you with the activity overall?',
  instruction_clarity: 'How clear were your task instructions?',
  workload: 'How was your workload?',
  fatigue_level: 'How tired did you feel after the activity?',
  support_level: 'Did you receive enough support?',
  skills_utilisation: 'To what extent did the role make use of your skills?',
  positive_feedback: 'What did you like most about the activity?',
  improvement_feedback: 'What could we improve?',
  volunteer_again: 'Would you like to volunteer with us again?',
  future_preferences: 'What would you prefer for your next activity?',
  coordinator_follow_up: 'Would you like the coordinator to follow up with you?',
}


export function validateFeedback(form) {
  const errors = {}
  for (const field of allRequiredFields) {
    const value = form[field]
    if (!value || (Array.isArray(value) && !value.length)) errors[field] = validationMessages[field]
  }
  if (!Number.isInteger(form.overall_satisfaction) || form.overall_satisfaction < 1 || form.overall_satisfaction > 5) errors.overall_satisfaction = validationMessages.overall_satisfaction
  for (const field of ['positive_feedback', 'improvement_feedback']) {
    if (typeof form[field] !== 'string' || form[field].length > 5000) errors[field] = 'Use at most 5,000 characters.'
  }
  return errors
}
export function formatAnswer(key, value) {
  if (key === 'overall_satisfaction' && value) return value + ' out of 5 stars'
  if (Array.isArray(value)) return value.join(', ') || 'Not provided'
  return value || 'Not provided'
}

export function formatFeedbackDate(value) {
  const date = new Date(value)
  if (!value || Number.isNaN(date.getTime())) return 'Date unavailable'
  return date.toLocaleString('en-GB', {
    day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit',
  })
}
