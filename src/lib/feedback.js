import { publishedActivities } from './activities.js'

export const feedbackLabels = {
  overall_satisfaction: 'How satisfied were you with the activity overall?',
  instruction_clarity: 'How clear were your task instructions?',
  workload: 'How was your workload?',
  fatigue_level: 'How tired did you feel after the activity?',
  support_level: 'Did you receive enough support?',
  skills_utilisation: 'To what extent did the role make use of your skills?',
  volunteer_again: 'Would you like to volunteer with us again?',
  future_preferences: 'What would you prefer for your next activity?',
  positive_feedback: 'What did you like most about the activity?',
  improvement_feedback: 'What could we improve?',
  coordinator_follow_up: 'Would you like the coordinator to follow up with you?',
}

export const requiredFeedbackFields = Object.keys(feedbackLabels).filter(
  (field) => !['positive_feedback', 'improvement_feedback'].includes(field),
)

export function emptyFeedback() {
  return Object.fromEntries(Object.keys(feedbackLabels).map((field) => [
    field, field === 'overall_satisfaction' ? 0 : field === 'future_preferences' ? [] : '',
  ]))
}

export function validateFeedback(form) {
  return Object.fromEntries(requiredFeedbackFields
    .filter((field) => Array.isArray(form[field]) ? !form[field].length : !form[field])
    .map((field) => [field, 'Please select an answer.']))
}

export function formatFeedbackAnswer(field, value) {
  if (field === 'overall_satisfaction' && value) return `${value} out of 5 stars`
  if (Array.isArray(value)) return value.join(', ') || 'Not provided'
  return value || 'Not provided'
}

// Display fixtures only; never passed to a database or mixed with live feedback.
export const sampleFeedbackActivities = publishedActivities.filter(
  (activity) => ['pantry-packing', 'greener-neighbourhood'].includes(activity.id),
)

export const sampleFeedback = [
  {
    ...emptyFeedback(), activity_id: 'pantry-packing', overall_satisfaction: 5, instruction_clarity: 'Clear',
    workload: 'About right', fatigue_level: 'Somewhat tired', support_level: 'Sufficient',
    skills_utilisation: 'To a great extent', volunteer_again: 'Yes',
    future_preferences: ['Keep the current arrangements'], coordinator_follow_up: 'No',
    positive_feedback: 'The team was welcoming and organised.',
    submitted_at: '2026-10-24T05:30:00Z', submission_reference: 'SAMPLE-001',
  },
  {
    ...emptyFeedback(), activity_id: 'pantry-packing', overall_satisfaction: 4, instruction_clarity: 'Somewhat clear',
    workload: 'Too heavy', fatigue_level: 'Very tired', support_level: 'Somewhat sufficient',
    skills_utilisation: 'To some extent', volunteer_again: 'Not sure yet',
    future_preferences: ['Additional training', 'More rest breaks'], coordinator_follow_up: 'Yes',
    improvement_feedback: 'A short briefing at the start would help.',
    submitted_at: '2026-10-24T06:15:00Z', submission_reference: 'SAMPLE-002',
  },
  {
    ...emptyFeedback(), activity_id: 'greener-neighbourhood', overall_satisfaction: 5,
    instruction_clarity: 'Clear', workload: 'Too light', fatigue_level: 'Not tired',
    support_level: 'Sufficient', skills_utilisation: 'To a great extent', volunteer_again: 'Yes',
    future_preferences: ['Additional training'], coordinator_follow_up: 'No',
    positive_feedback: 'Caring for the garden with neighbours was rewarding.',
    submitted_at: '2026-10-25T04:00:00Z', submission_reference: 'SAMPLE-003',
  },
]

