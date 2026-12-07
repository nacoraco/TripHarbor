import { render, screen, waitFor } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import { beforeEach, describe, expect, it, vi } from 'vitest'
import TripExpenses from '../src/components/TripExpenses'

const {
  getTripExpensesMock,
  createTripExpenseMock,
  updateTripExpenseMock,
  deleteTripExpenseMock,
} = vi.hoisted(() => ({
  getTripExpensesMock: vi.fn(),
  createTripExpenseMock: vi.fn(),
  updateTripExpenseMock: vi.fn(),
  deleteTripExpenseMock: vi.fn(),
}))

vi.mock('../src/services/api', () => ({
  getTripExpenses: getTripExpensesMock,
  createTripExpense: createTripExpenseMock,
  updateTripExpense: updateTripExpenseMock,
  deleteTripExpense: deleteTripExpenseMock,
}))

const expense = {
  id: 'expense-1',
  tripId: 'trip-1',
  description: 'Bus',
  amount: 150,
  currency: 'EUR',
  createdAt: '2026-12-01T10:00:00.000Z',
  updatedAt: '2026-12-01T10:00:00.000Z',
}

const totals = [{ currency: 'EUR', total: 150 }]

beforeEach(() => {
  getTripExpensesMock.mockResolvedValue({
    data: { expenses: [], totals: [] },
  })
  createTripExpenseMock.mockResolvedValue({ message: 'ok' })
  updateTripExpenseMock.mockResolvedValue({ message: 'ok' })
  deleteTripExpenseMock.mockResolvedValue({ message: 'ok' })
})

describe('TripExpenses', () => {
  it('shows costs and totals without management controls for visitors', async () => {
    getTripExpensesMock.mockResolvedValue({
      data: { expenses: [expense], totals },
    })

    render(<TripExpenses tripId="trip-1" canManage={false} />)

    expect(await screen.findByText('Bus')).toBeInTheDocument()
    expect(screen.getAllByText(/150\.00/)).toHaveLength(2)
    expect(screen.getByText(/estimates only/i)).toBeInTheDocument()
    expect(
      screen.queryByRole('button', { name: 'Add Cost Item' })
    ).not.toBeInTheDocument()
  })

  it('adds a cost item as the organizer', async () => {
    const user = userEvent.setup()

    render(<TripExpenses tripId="trip-1" canManage />)

    await screen.findByText(/No estimated costs yet/i)

    await user.type(screen.getByLabelText('Description'), 'Bus tickets')
    await user.type(screen.getByLabelText('Amount'), '100')
    await user.clear(screen.getByLabelText('Currency'))
    await user.type(screen.getByLabelText('Currency'), 'eur')
    await user.click(screen.getByRole('button', { name: 'Add Cost Item' }))

    await waitFor(() => {
      expect(createTripExpenseMock).toHaveBeenCalledWith('trip-1', {
        description: 'Bus tickets',
        amount: 100,
        currency: 'EUR',
      })
    })
  })

  it('removes a cost item as the organizer', async () => {
    getTripExpensesMock.mockResolvedValue({
      data: { expenses: [expense], totals },
    })
    const user = userEvent.setup()

    render(<TripExpenses tripId="trip-1" canManage />)

    await user.click(await screen.findByRole('button', { name: 'Remove Bus' }))

    await waitFor(() => {
      expect(deleteTripExpenseMock).toHaveBeenCalledWith(
        'trip-1',
        'expense-1'
      )
    })
  })
})
