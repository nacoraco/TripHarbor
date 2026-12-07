import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import {
  authenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.js'
import { authorize } from '../middleware/authorize.js'

export const expensesRouter = Router()

const uuidSchema = z.string().uuid()

const amountSchema = z
  .number()
  .positive()
  .max(99_999_999.99)
  .refine(
    (value) => Math.abs(value * 100 - Math.round(value * 100)) < 1e-8,
    { message: 'Amount can have at most 2 decimal places.' }
  )

const currencySchema = z
  .string()
  .trim()
  .transform((value) => value.toUpperCase())
  .refine((value) => /^[A-Z]{3}$/.test(value), {
    message: 'Currency must be a 3-letter code.',
  })

const expenseSchema = z.object({
  description: z.string().trim().min(1).max(120),
  amount: amountSchema,
  currency: currencySchema,
})

const updateExpenseSchema = expenseSchema.partial().refine(
  (data) => Object.keys(data).length > 0,
  { message: 'At least one field is required.' }
)

function getId(value: unknown): string | null {
  return typeof value === 'string' && uuidSchema.safeParse(value).success
    ? value
    : null
}

function formatExpense(expense: {
  id: string
  tripId: string
  description: string
  amount: unknown
  currency: string
  createdAt: Date
  updatedAt: Date
}) {
  return {
    id: expense.id,
    tripId: expense.tripId,
    description: expense.description,
    amount: Number(expense.amount),
    currency: expense.currency,
    createdAt: expense.createdAt,
    updatedAt: expense.updatedAt,
  }
}

function calculateTotals(
  expenses: { amount: unknown; currency: string }[]
) {
  const totals = new Map<string, number>()

  for (const expense of expenses) {
    const current = totals.get(expense.currency) ?? 0
    totals.set(expense.currency, current + Number(expense.amount))
  }

  return [...totals.entries()].map(([currency, total]) => ({
    currency,
    total: Math.round(total * 100) / 100,
  }))
}

// GET – public estimated costs of a published trip
expensesRouter.get(
  '/:tripId/expenses',
  async (req, res, next) => {
    try {
      const tripId = getId(req.params.tripId)

      if (!tripId) {
        return res.status(400).json({ message: 'Invalid trip ID.' })
      }

      const trip = await prisma.trip.findFirst({
        where: { id: tripId, status: 'PUBLISHED' },
        select: { id: true },
      })

      if (!trip) {
        return res.status(404).json({ message: 'Trip not found.' })
      }

      const expenses = await prisma.tripExpense.findMany({
        where: { tripId },
        orderBy: { createdAt: 'asc' },
      })

      return res.json({
        data: {
          expenses: expenses.map(formatExpense),
          totals: calculateTotals(expenses),
        },
      })
    } catch (error) {
      next(error)
    }
  }
)

// POST – organizer adds an expense to their trip
expensesRouter.post(
  '/:tripId/expenses',
  authenticate,
  authorize('ORGANIZER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const tripId = getId(req.params.tripId)

      if (!tripId) {
        return res.status(400).json({ message: 'Invalid trip ID.' })
      }

      const parsed = expenseSchema.safeParse(req.body)

      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid expense data.' })
      }

      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: { organizerId: true },
      })

      if (!trip) {
        return res.status(404).json({ message: 'Trip not found.' })
      }

      if (trip.organizerId !== req.user!.id) {
        return res.status(403).json({
          message: 'You can only manage expenses for your own trips.',
        })
      }

      const expense = await prisma.tripExpense.create({
        data: {
          tripId,
          description: parsed.data.description,
          amount: parsed.data.amount,
          currency: parsed.data.currency,
        },
      })

      return res.status(201).json({
        message: 'Expense added successfully.',
        data: formatExpense(expense),
      })
    } catch (error) {
      next(error)
    }
  }
)

// PATCH – organizer updates an expense on their trip
expensesRouter.patch(
  '/:tripId/expenses/:expenseId',
  authenticate,
  authorize('ORGANIZER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const tripId = getId(req.params.tripId)
      const expenseId = getId(req.params.expenseId)

      if (!tripId || !expenseId) {
        return res
          .status(400)
          .json({ message: 'Invalid trip or expense ID.' })
      }

      const parsed = updateExpenseSchema.safeParse(req.body)

      if (!parsed.success) {
        return res.status(400).json({ message: 'Invalid expense data.' })
      }

      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: { organizerId: true },
      })

      if (!trip) {
        return res.status(404).json({ message: 'Trip not found.' })
      }

      if (trip.organizerId !== req.user!.id) {
        return res.status(403).json({
          message: 'You can only manage expenses for your own trips.',
        })
      }

      const existing = await prisma.tripExpense.findFirst({
        where: { id: expenseId, tripId },
        select: { id: true },
      })

      if (!existing) {
        return res.status(404).json({ message: 'Expense not found.' })
      }

      const expense = await prisma.tripExpense.update({
        where: { id: expenseId },
        data: parsed.data,
      })

      return res.json({
        message: 'Expense updated successfully.',
        data: formatExpense(expense),
      })
    } catch (error) {
      next(error)
    }
  }
)

// DELETE – organizer removes an expense from their trip
expensesRouter.delete(
  '/:tripId/expenses/:expenseId',
  authenticate,
  authorize('ORGANIZER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const tripId = getId(req.params.tripId)
      const expenseId = getId(req.params.expenseId)

      if (!tripId || !expenseId) {
        return res
          .status(400)
          .json({ message: 'Invalid trip or expense ID.' })
      }

      const trip = await prisma.trip.findUnique({
        where: { id: tripId },
        select: { organizerId: true },
      })

      if (!trip) {
        return res.status(404).json({ message: 'Trip not found.' })
      }

      if (trip.organizerId !== req.user!.id) {
        return res.status(403).json({
          message: 'You can only manage expenses for your own trips.',
        })
      }

      const deleted = await prisma.tripExpense.deleteMany({
        where: { id: expenseId, tripId },
      })

      if (deleted.count === 0) {
        return res.status(404).json({ message: 'Expense not found.' })
      }

      return res.json({ message: 'Expense removed successfully.' })
    } catch (error) {
      next(error)
    }
  }
)
