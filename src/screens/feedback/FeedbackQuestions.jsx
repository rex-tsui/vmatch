import { AnswerChoices, Question, StarRating, TextAreaField } from './FeedbackControls.jsx'

export function AllFeedbackQuestions({ form, errors = {}, updateField, togglePreference, idPrefix = 'feedback' }) {
  return (
    <>
      <Question idPrefix={idPrefix} number="1" title="How satisfied were you with the activity overall?" error={errors.overall_satisfaction}>
        <StarRating value={form.overall_satisfaction} onChange={(value) => updateField('overall_satisfaction', value)} error={errors.overall_satisfaction} />
      </Question>

      <Question idPrefix={idPrefix} number="2" title="How clear were your task instructions?" error={errors.instruction_clarity}>
        <AnswerChoices name="Instruction clarity" options={['Unclear', 'Somewhat clear', 'Clear']} value={form.instruction_clarity} onChange={(value) => updateField('instruction_clarity', value)} error={errors.instruction_clarity} />
      </Question>

      <Question idPrefix={idPrefix} number="3" title="How was your workload?" error={errors.workload}>
        <AnswerChoices name="Workload" options={['Too light', 'About right', 'Too heavy']} value={form.workload} onChange={(value) => updateField('workload', value)} error={errors.workload} />
      </Question>

      <Question idPrefix={idPrefix} number="4" title="How tired did you feel after the activity?" error={errors.fatigue_level}>
        <AnswerChoices name="Fatigue level" options={['Not tired', 'Somewhat tired', 'Very tired']} value={form.fatigue_level} onChange={(value) => updateField('fatigue_level', value)} error={errors.fatigue_level} />
      </Question>

      <Question idPrefix={idPrefix} number="5" title="Did you receive enough support?" error={errors.support_level}>
        <AnswerChoices name="Support level" options={['Insufficient', 'Somewhat sufficient', 'Sufficient', 'Not applicable']} value={form.support_level} onChange={(value) => updateField('support_level', value)} error={errors.support_level} />
      </Question>

      <Question idPrefix={idPrefix} number="6" title="To what extent did the role make use of your skills?" error={errors.skills_utilisation}>
        <AnswerChoices name="Skills utilisation" options={['Not at all', 'To some extent', 'To a great extent', 'Not sure']} value={form.skills_utilisation} onChange={(value) => updateField('skills_utilisation', value)} error={errors.skills_utilisation} />
      </Question>

      <Question idPrefix={idPrefix} number="7" title="Would you like to volunteer with us again?" error={errors.volunteer_again}>
        <AnswerChoices name="Volunteer again" options={['Yes', 'Not sure yet', 'Not at the moment']} value={form.volunteer_again} onChange={(value) => updateField('volunteer_again', value)} error={errors.volunteer_again} />
      </Question>

      <Question idPrefix={idPrefix} number="8" title="What would you prefer for your next activity?" error={errors.future_preferences}>
        <p className="-mt-2 mb-4 text-sm text-[#5e5968]">Select all that apply.</p>
        <AnswerChoices
          name="Future activity preferences"
          options={['Keep the current arrangements', 'Fewer volunteering hours', 'More rest breaks', 'Additional training', 'A different role']}
          value={form.future_preferences}
          onChange={togglePreference}
          multiple
          error={errors.future_preferences}
        />
      </Question>

      <Question idPrefix={idPrefix} number="9" title="What did you like most about the activity?" error={errors.positive_feedback} optional>
        <TextAreaField id={`${idPrefix}-positive-feedback`} value={form.positive_feedback} error={errors.positive_feedback} onChange={(value) => updateField('positive_feedback', value)} />
      </Question>

      <Question idPrefix={idPrefix} number="10" title="What could we improve?" error={errors.improvement_feedback} optional>
        <TextAreaField id={`${idPrefix}-improvement-feedback`} value={form.improvement_feedback} error={errors.improvement_feedback} onChange={(value) => updateField('improvement_feedback', value)} />
      </Question>

      <Question idPrefix={idPrefix} number="11" title="Would you like the coordinator to follow up with you?" error={errors.coordinator_follow_up}>
        <AnswerChoices name="Coordinator follow-up" options={['Yes', 'No']} value={form.coordinator_follow_up} onChange={(value) => updateField('coordinator_follow_up', value)} error={errors.coordinator_follow_up} variant="large" />
      </Question>
    </>
  )
}

