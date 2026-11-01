import { feedbackLabels, formatFeedbackAnswer } from '../../lib/feedback.js'

export function FeedbackAnswers({ feedback }) {
  return <dl>{Object.entries(feedbackLabels).map(([field, label]) => (
    <div key={field}><dt>{label}</dt><dd>{formatFeedbackAnswer(field, feedback[field])}</dd></div>
  ))}</dl>
}
