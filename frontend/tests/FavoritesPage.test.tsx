import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { MemoryRouter } from 'react-router-dom'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FavoritesPage from '../src/pages/FavoritesPage'
import type { FavoriteTrip } from '../src/services/api'

const { getMyFavoritesMock, removeTripFavoriteMock } = vi.hoisted(() => ({
  getMyFavoritesMock: vi.fn(),
  removeTripFavoriteMock: vi.fn(),
}))

vi.mock('../src/services/api', () => ({
  getMyFavorites: getMyFavoritesMock,
  removeTripFavorite: removeTripFavoriteMock,
}))

const favorite: FavoriteTrip = {
  id: 'favorite-1',
  createdAt: '2026-12-01T10:00:00.000Z',
  trip: {
    id: 'trip-1',
    title: 'Bled Adventure',
    description: 'A trip around the lake.',
    coverUrl: null,
    category: 'Nature',
    difficulty: 'Easy',
    startDate: '2027-01-10',
    endDate: '2027-01-12',
    meetingPoint: 'Bled bus station',
    status: 'PUBLISHED',
    destination: {
      id: 'destination-1',
      name: 'Bled',
      country: 'Slovenia',
    },
    organizer: {
      id: 'organizer-1',
      firstName: 'Ana',
      lastName: 'Novak',
    },
  },
}

beforeEach(() => {
  getMyFavoritesMock.mockResolvedValue({ data: [] })
  removeTripFavoriteMock.mockResolvedValue({
    message: 'Trip removed from favorites.',
  })
})

describe('FavoritesPage', () => {
  it('shows an empty state when there are no favorites', async () => {
    render(
      <MemoryRouter>
        <FavoritesPage />
      </MemoryRouter>
    )

    expect(
      await screen.findByText('No favorite trips yet')
    ).toBeInTheDocument()
  })

  it('lists favorites and removes a trip', async () => {
    getMyFavoritesMock.mockResolvedValue({ data: [favorite] })
    const user = userEvent.setup()

    render(
      <MemoryRouter>
        <FavoritesPage />
      </MemoryRouter>
    )

    expect(await screen.findByText('Bled Adventure')).toBeInTheDocument()

    await user.click(screen.getByRole('button', { name: 'Remove' }))

    expect(removeTripFavoriteMock).toHaveBeenCalledWith('trip-1')

    await waitFor(() => {
      expect(screen.queryByText('Bled Adventure')).not.toBeInTheDocument()
    })
  })
})
