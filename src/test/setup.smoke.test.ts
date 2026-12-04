import { describe, it, expect } from 'vitest'
import type { Coordinate, Story, RoamFrame, AppPhase, AppState } from '../types'

describe('Type definitions scaffold', () => {
  it('Coordinate type accepts valid values', () => {
    const coord: Coordinate = { lat: -6.175, lng: 106.827 }
    expect(coord.lat).toBe(-6.175)
    expect(coord.lng).toBe(106.827)
  })

  it('Story type has required fields', () => {
    const story: Story = {
      id: 'sulawesi-lagaligo',
      locationName: 'Sulawesi',
      continent: 'Nusantara/Sulawesi',
      coordinates: { lat: -1.4, lng: 121.4 },
      storyText: 'In the beginning, the heavens were empty...',
    }
    expect(story.id).toBe('sulawesi-lagaligo')
    expect(story.coordinates.lat).toBe(-1.4)
  })

  it('RoamFrame type has rotation tuple and t value', () => {
    const frame: RoamFrame = {
      rotation: [0, 0, 0],
      scale: 1.0,
      t: 0.5,
    }
    expect(frame.rotation).toHaveLength(3)
    expect(frame.t).toBe(0.5)
  })

  it('AppPhase values are correct string literals', () => {
    const phases: AppPhase[] = ['landing', 'roaming', 'paused', 'reading']
    expect(phases).toContain('landing')
    expect(phases).toContain('roaming')
    expect(phases).toContain('paused')
    expect(phases).toContain('reading')
  })

  it('AppState type composes correctly', () => {
    const state: AppState = {
      phase: 'landing',
      currentStory: null,
      allStoriesVisited: false,
    }
    expect(state.phase).toBe('landing')
    expect(state.currentStory).toBeNull()
    expect(state.allStoriesVisited).toBe(false)
  })
})
