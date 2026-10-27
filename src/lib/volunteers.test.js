import { describe, expect, it, vi } from 'vitest'
import { createVolunteerStore } from './volunteers.js'

describe('volunteer store', () => {
  it('uses the sample profiles when Supabase is not configured', async () => {
    const store = createVolunteerStore({ client: null })

    expect(await store.list()).toEqual([
      expect.objectContaining({
        id: 'maya-patel',
        name: 'Maya Patel',
        role: 'Volunteer',
        districts: 'Sham Shui Po · Kowloon City',
        skills: 'Food preparation',
        languages: 'Cantonese · English',
      }),
      expect.objectContaining({
        id: 'theo-clarke',
        name: 'Theo Clarke',
        role: 'Volunteer',
      }),
      expect.objectContaining({
        id: 'aisha-khan',
        name: 'Aisha Khan',
        role: 'Volunteer',
      }),
    ])
  })

  it('loads volunteer profile records from Supabase', async () => {
    const client = {
      rpc: vi.fn(async () => ({
        data: [
          {
            profile_id: 'volunteer-uuid',
            full_name: 'Jordan Lee',
            profile_role: 'volunteer',
            districts: 'Sai Kung',
            skills: 'First aid',
            languages: 'English · Cantonese',
            causes: 'Environment',
            days: 'Saturday',
            time_of_day: 'Morning',
            about: 'I enjoy outdoor activities.',
            experience: 'Community clean-ups.',
          },
        ],
        error: null,
      })),
    }
    const store = createVolunteerStore({ client })

    expect(await store.list()).toEqual([
      {
        id: 'volunteer-uuid',
        name: 'Jordan Lee',
        role: 'Volunteer',
        districts: 'Sai Kung',
        skills: 'First aid',
        languages: 'English · Cantonese',
        causes: 'Environment',
        days: 'Saturday',
        timeOfDay: 'Morning',
        about: 'I enjoy outdoor activities.',
        experience: 'Community clean-ups.',
      },
    ])
    expect(client.rpc).toHaveBeenCalledWith('list_volunteer_profiles')
  })

  it('surfaces Supabase errors', async () => {
    const store = createVolunteerStore({
      client: {
        rpc: vi.fn(async () => ({ data: null, error: { message: 'permission denied' } })),
      },
    })

    await expect(store.list()).rejects.toThrow(
      'Volunteer profiles could not be loaded: permission denied',
    )
  })
})
