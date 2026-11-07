const StarIcon = ({ filled = false, size = 17 }) => (
  <svg
    aria-hidden="true"
    width={size}
    height={size}
    viewBox="0 0 24 24"
    fill={filled ? 'currentColor' : 'none'}
    stroke="currentColor"
    strokeWidth="1.8"
    strokeLinecap="round"
    strokeLinejoin="round"
  >
    <path d="m12 2.8 2.75 5.57 6.15.9-4.45 4.33 1.05 6.12L12 16.83l-5.5 2.89 1.05-6.12L3.1 9.27l6.15-.9L12 2.8Z" />
  </svg>
)

export function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="mt-3 flex items-center gap-2 text-sm font-semibold text-[#B91C1C]" role="alert">
      <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7v6M12 17h.01" />
      </svg>
      {message}
    </p>
  )
}

export function Question({ number, title, error, children, idPrefix = 'question', optional = false }) {
  const titleId = `${idPrefix}-${number}-title`
  const errorId = `${idPrefix}-${number}-error`

  return (
    <fieldset className="question-block" aria-labelledby={titleId} aria-invalid={Boolean(error)} aria-describedby={error ? errorId : undefined} tabIndex={error ? -1 : undefined}>
      <legend id={titleId} className="w-full">
        <span className="mb-2 flex items-center gap-2 text-xs font-bold uppercase tracking-[0.14em] text-[#6B7280]">
          Question {number}
          {optional && <span className="optional-badge">Optional</span>}
        </span>
        <span className="block text-base font-bold leading-snug text-[#1F2937]">{title}</span>
      </legend>
      <div className="mt-5">{children}</div>
      <FieldError id={errorId} message={error} />
    </fieldset>
  )
}

export function StarRating({ value, onChange, error }) {
  return (
    <div className="flex w-fit max-w-full gap-1.5 rounded-xl border border-[#e1dcef] bg-[#faf9ff] p-2" role="radiogroup" aria-label="Overall satisfaction rating" aria-invalid={Boolean(error)}>
      {[1, 2, 3, 4, 5].map((rating) => (
        <button
          key={rating}
          type="button"
          role="radio"
          aria-checked={value === rating}
          aria-label={`${rating} out of 5 stars`}
          className={`star-button ${rating <= value ? 'is-filled' : ''}`}
          onClick={() => onChange(rating)}
        >
          <StarIcon filled={rating <= value} size={31} />
        </button>
      ))}
    </div>
  )
}

export function AnswerChoices({
  name,
  options,
  value,
  onChange,
  multiple = false,
  error = false,
  variant = 'pill',
}) {
  const selectedValues = multiple ? value : [value]

  return (
    <div className={`flex flex-wrap gap-2.5 ${variant === 'large' ? 'sm:grid sm:grid-cols-2' : ''}`} role={multiple ? 'group' : 'radiogroup'} aria-label={name} aria-invalid={Boolean(error)}>
      {options.map((option) => {
        const selected = selectedValues.includes(option)
        return (
          <button
            key={option}
            type="button"
            role={multiple ? 'checkbox' : 'radio'}
            aria-checked={selected}
            className={`answer-choice ${variant === 'large' ? 'answer-choice-large' : ''} ${selected ? 'is-selected' : ''}`}
            onClick={() => onChange(option)}
          >
            <span>{option}</span>
          </button>
        )
      })}
    </div>
  )
}

export function TextAreaField({ id, value, onChange, error }) {
  const errorId = `${id}-error`
  return (
    <>
      <textarea
        id={id}
        aria-label={id.endsWith("positive-feedback") ? "What did you like most about the activity?" : "What could we improve?"}
        maxLength={5000}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        placeholder="Please Enter"
        rows="5"
        className="feedback-textarea"
        aria-invalid={Boolean(error)}
        aria-describedby={error ? errorId : undefined}
      />
      <FieldError id={errorId} message={error} />
    </>
  )
}

