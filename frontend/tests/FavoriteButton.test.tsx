import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import FavoriteButton from '../src/components/FavoriteButton'

const {
  useAuthMock,
  getTripFavoriteStatusMock,
  addTripFavoriteMock,
  removeTripFavoriteMock,
} = vi.hoisted(() => ({
  useAuthMock: vi.fn(),
  getTripFavoriteStatusMock: vi.fn(),
  addTripFavoriteMock: vi.fn(),
  removeTripFavoriteMock: vi.fn(),
}))

vi.mock('../src/context/AuthContext', () => ({
  useAuth: useAuthMock,
}))

vi.mock('../src/services/api', () => ({
  getTripFavoriteStatus: getTripFavoriteStatusMock,
  addTripFavorite: addTripFavoriteMock,
  removeTripFavorite: removeTripFavoriteMock,
}))

const participant = {
  id: 'user-1',
  firstName: 'Test',
  lastName: 'User',
  email: 'test@example.com',
  role: 'PARTICIPANT' as const,
}

beforeEach(() => {
  useAuthMock.mockReturnValue({ user: participant, loading: false })
  getTripFavoriteStatusMock.mockResolvedValue({
    data: { favorited: false },
  })
  addTripFavoriteMock.mockResolvedValue({
    message: 'Trip added to favorites.',
  })
  removeTripFavoriteMock.mockResolvedValue({
    message: 'Trip removed from favorites.',
  })
})

describe('FavoriteButton', () => {
  it('is hidden for administrators', () => {
    useAuthMock.mockReturnValue({
      user: { ...participant, role: 'ADMIN' },
      loading: false,
    })

    render(<FavoriteButton tripId="trip-1" />)

    expect(screen.queryByRole('button')).not.toBeInTheDocument()
    expect(getTripFavoriteStatusMock).not.toHaveBeenCalled()
  })

  it('adds a trip to favorites', async () => {
    const user = userEvent.setup()
    render(<FavoriteButton tripId="trip-1" />)

    const button = await screen.findByRole('button', {
      name: 'Save trip to favorites',
    })

    await user.click(button)

    expect(addTripFavoriteMock).toHaveBeenCalledWith('trip-1')

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Remove trip from favorites' })
      ).toBeInTheDocument()
    })
  })

  it('removes an already saved trip', async () => {
    getTripFavoriteStatusMock.mockResolvedValue({
      data: { favorited: true },
    })
    const user = userEvent.setup()
    render(<FavoriteButton tripId="trip-1" />)

    const button = await screen.findByRole('button', {
      name: 'Remove trip from favorites',
    })

    await user.click(button)

    expect(removeTripFavoriteMock).toHaveBeenCalledWith('trip-1')

    await waitFor(() => {
      expect(
        screen.getByRole('button', { name: 'Save trip to favorites' })
      ).toBeInTheDocument()
    })
  })
})
