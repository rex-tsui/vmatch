import { describe, expect, it, vi } from 'vitest'
import { createLocalAccounts } from './accounts.js'
import { createSupabaseFeedback } from './feedback.js'
import { initialForm } from './feedbackFields.js'

const answers = { ...initialForm, overall_satisfaction: 4, instruction_clarity: 'Clear', workload: 'About right', fatigue_level: 'Not tired', support_level: 'Sufficient', skills_utilisation: 'To some extent', volunteer_again: 'Yes', future_preferences: ['Additional training'], coordinator_follow_up: 'No' }
const volunteer = { id: 'volunteer-maya', role: 'volunteer' }

describe('feedback persistence', () => {
  it('rejects duplicates, activities without an application, and edits of another person’s submission', async () => {
    const rows = new Map()
    const accounts = createLocalAccounts({ getItem: (key) => rows.get(key) || null, setItem: (key, value) => rows.set(key, value) })
    const record = await accounts.feedback.save(volunteer, 'pantry-packing', answers)
    await expect(accounts.feedback.save(volunteer, 'pantry-packing', answers)).rejects.toThrow('already exists')
    await expect(accounts.feedback.save(volunteer, 'greener-neighbourhood', answers)).rejects.toThrow('applied to')
    await expect(accounts.feedback.save({ id: 'someone-else', role: 'volunteer' }, 'pantry-packing', answers, record.submission_reference)).rejects.toThrow('not found')
    await expect(accounts.feedback.save({ id: 'coordinator', role: 'coordinator' }, 'pantry-packing', answers)).rejects.toThrow('volunteer')
  })

  it('sends the real user, activity, rating and complete answers to Supabase', async () => {
    const query = { insert: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: { feedback_id: 'feedback-1', profile_id: volunteer.id, activity_id: 'activity-1', rating: 4, answers, comment: '', created_at: '2026-11-03T10:00:00Z' }, error: null }) }
    const client = { auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: volunteer.id } } }) }, from: vi.fn().mockReturnValue(query) }
    const api = createSupabaseFeedback(client)
    const record = await api.save(volunteer, 'activity-1', answers)
    expect(client.from).toHaveBeenCalledWith('volunteer_feedback')
    expect(query.insert).toHaveBeenCalledWith({ profile_id: volunteer.id, activity_id: 'activity-1', rating: 4, answers, comment: '' })
    expect(record.submission_reference).toBe('feedback-1')
    expect(record.future_preferences).toEqual(['Additional training'])
  })

  it.each([
    ['42501', 'Feedback access was denied by the database'],
    ['PGRST205', 'Feedback has not been set up in the database yet'],
    ['42P01', 'Feedback has not been set up in the database yet'],
    ['NETWORK_ERROR', 'Feedback could not be loaded or saved'],
  ])('reports database error %s instead of claiming a successful save', async (code, message) => {
    const query = { insert: vi.fn().mockReturnThis(), select: vi.fn().mockReturnThis(), single: vi.fn().mockResolvedValue({ data: null, error: { code } }) }
    const client = { auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: volunteer.id } } }) }, from: vi.fn().mockReturnValue(query) }
    await expect(createSupabaseFeedback(client).save(volunteer, 'activity-1', answers)).rejects.toThrow(message)
  })

  it('reloads saved answers and scopes updates to the same owner and activity', async () => {
    const row = { feedback_id: 'feedback-1', profile_id: volunteer.id, activity_id: 'activity-1', rating: 4, answers, comment: '', created_at: '2026-11-03T10:00:00Z', activity: { title: 'Community pantry packing' } }
    const query = {
      select: vi.fn().mockReturnThis(), eq: vi.fn().mockReturnThis(), update: vi.fn().mockReturnThis(),
      order: vi.fn().mockResolvedValue({ data: [row], error: null }),
      single: vi.fn().mockResolvedValue({ data: row, error: null }),
    }
    const client = { auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: volunteer.id } } }) }, from: vi.fn().mockReturnValue(query) }
    const api = createSupabaseFeedback(client)
    const records = await api.list(volunteer)
    expect(records[0].activity_title).toBe('Community pantry packing')
    expect(records[0].overall_satisfaction).toBe(4)
    expect(records[0].future_preferences).toEqual(['Additional training'])
    await api.save(volunteer, 'activity-1', answers, 'feedback-1')
    expect(query.update).toHaveBeenCalledWith({ rating: 4, answers, comment: '' })
    expect(query.eq).toHaveBeenCalledWith('feedback_id', 'feedback-1')
    expect(query.eq).toHaveBeenCalledWith('profile_id', volunteer.id)
    expect(query.eq).toHaveBeenCalledWith('activity_id', 'activity-1')
  })
})
