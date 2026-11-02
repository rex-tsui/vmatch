import { useEffect, useMemo, useState } from 'react'
import { X } from 'lucide-react'
import { EMPTY_ACTIVITY_FILTERS } from '../lib/activityFilters.js'
import { PrimaryButton, SecondaryButton, SelectField, TextField } from './Fields.jsx'

function distinctValues(activities, field) {
  return [...new Set(activities.map((activity) => activity[field]).filter(Boolean))].sort((a, b) =>
    a.localeCompare(b),
  )
}

export function ActivityFilterModal({ open, activities, filters, onApply, onClose }) {
  const [draft, setDraft] = useState(() => ({ ...EMPTY_ACTIVITY_FILTERS, ...filters }))
  const [dateError, setDateError] = useState('')
  const organisations = useMemo(() => distinctValues(activities, 'organisation'), [activities])
  const districts = useMemo(() => distinctValues(activities, 'district'), [activities])
  const causes = useMemo(() => distinctValues(activities, 'cause'), [activities])

  useEffect(() => {
    if (!open) return undefined
    function handleKeyDown(event) {
      if (event.key === 'Escape') onClose()
    }
    document.addEventListener('keydown', handleKeyDown)
    return () => document.removeEventListener('keydown', handleKeyDown)
  }, [onClose, open])

  if (!open) return null

  function update(field, value) {
    setDraft((current) => ({ ...current, [field]: value }))
    setDateError('')
  }

  function submit(event) {
    event.preventDefault()
    if (draft.dateFrom && draft.dateTo && draft.dateFrom > draft.dateTo) {
      setDateError('The end date must be on or after the start date.')
      return
    }
    onApply(draft)
    onClose()
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#1F2937]/50 sm:items-center sm:p-4"
      onMouseDown={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
    >
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="activity-filter-title"
        className="flex max-h-[92dvh] w-full max-w-[402px] flex-col overflow-hidden rounded-t-3xl bg-white sm:rounded-3xl"
      >
        <div className="flex items-center justify-between border-b border-[#E5E7EB] px-6 py-5">
          <h2 id="activity-filter-title" className="text-xl font-bold text-[#1F2937]">
            Filter activities
          </h2>
          <button
            type="button"
            aria-label="Close filters"
            onClick={onClose}
            className="flex size-9 items-center justify-center rounded-full text-[#4B5563] hover:bg-[#F3F4F6]"
          >
            <X size={22} />
          </button>
        </div>

        <form onSubmit={submit} className="flex min-h-0 flex-col">
          <div className="flex flex-col gap-5 overflow-y-auto px-6 py-5">
            <TextField
              label="Keywords"
              placeholder="Search activity titles"
              value={draft.keywords}
              onChange={(event) => update('keywords', event.target.value)}
            />
            <SelectField
              label="Organization"
              value={draft.organisation}
              onChange={(event) => update('organisation', event.target.value)}
            >
              <option value="">All organizations</option>
              {organisations.map((organisation) => (
                <option key={organisation} value={organisation}>
                  {organisation}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="District"
              value={draft.district}
              onChange={(event) => update('district', event.target.value)}
            >
              <option value="">All districts</option>
              {districts.map((district) => (
                <option key={district} value={district}>
                  {district}
                </option>
              ))}
            </SelectField>
            <SelectField
              label="Cause"
              value={draft.cause}
              onChange={(event) => update('cause', event.target.value)}
            >
              <option value="">All causes</option>
              {causes.map((cause) => (
                <option key={cause} value={cause}>
                  {cause}
                </option>
              ))}
            </SelectField>
            <TextField
              label="Place"
              placeholder="Search a venue or address"
              value={draft.place}
              onChange={(event) => update('place', event.target.value)}
            />
            <div className="grid grid-cols-2 gap-3">
              <TextField
                label="From date"
                type="date"
                value={draft.dateFrom}
                onChange={(event) => update('dateFrom', event.target.value)}
              />
              <TextField
                label="To date"
                type="date"
                value={draft.dateTo}
                onChange={(event) => update('dateTo', event.target.value)}
              />
            </div>
            <TextField
              label="Minimum volunteers needed"
              type="number"
              min="1"
              step="1"
              placeholder="Any number"
              value={draft.minimumVolunteers}
              onChange={(event) => update('minimumVolunteers', event.target.value)}
            />
            {dateError ? (
              <p role="alert" className="-mt-2 text-sm text-red-600">
                {dateError}
              </p>
            ) : null}
          </div>

          <div className="flex gap-3 border-t border-[#E5E7EB] bg-white px-6 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))]">
            <SecondaryButton
              className="flex-1 px-3 py-3 text-sm"
              onClick={() => {
                setDraft(EMPTY_ACTIVITY_FILTERS)
                setDateError('')
              }}
            >
              Clear all
            </SecondaryButton>
            <PrimaryButton type="submit" className="flex-[1.4] px-3 py-3 text-sm">
              Show activities
            </PrimaryButton>
          </div>
        </form>
      </section>
    </div>
  )
}
