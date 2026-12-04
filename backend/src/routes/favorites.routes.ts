import { Prisma } from '@prisma/client'
import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../lib/prisma.js'
import {
  authenticate,
  type AuthenticatedRequest,
} from '../middleware/auth.js'
import { authorize } from '../middleware/authorize.js'

export const favoritesRouter = Router()

const uuidSchema = z.string().uuid()

function getTripId(value: unknown): string | null {
  return typeof value === 'string' && uuidSchema.safeParse(value).success
    ? value
    : null
}

function formatFavorite(favorite: {
  id: string
  tripId: string
  createdAt: Date
}) {
  return {
    id: favorite.id,
    tripId: favorite.tripId,
    createdAt: favorite.createdAt,
  }
}

// GET – current user's favorite trips
favoritesRouter.get(
  '/users/me/favorites',
  authenticate,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const favorites = await prisma.favorite.findMany({
        where: {
          userId: req.user!.id,
          trip: { status: 'PUBLISHED' },
        },
        include: {
          trip: {
            select: {
              id: true,
              title: true,
              description: true,
              coverUrl: true,
              category: true,
              difficulty: true,
              startDate: true,
              endDate: true,
              meetingPoint: true,
              status: true,
              destination: {
                select: {
                  id: true,
                  name: true,
                  country: true,
                },
              },
              organizer: {
                select: {
                  id: true,
                  firstName: true,
                  lastName: true,
                },
              },
            },
          },
        },
        orderBy: { createdAt: 'desc' },
      })

      return res.json({
        data: favorites.map((favorite) => ({
          id: favorite.id,
          createdAt: favorite.createdAt,
          trip: favorite.trip,
        })),
      })
    } catch (error) {
      next(error)
    }
  }
)

// GET – whether the current user favorited this trip
favoritesRouter.get(
  '/trips/:tripId/favorites/me',
  authenticate,
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const tripId = getTripId(req.params.tripId)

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

      const favorite = await prisma.favorite.findUnique({
        where: {
          userId_tripId: {
            userId: req.user!.id,
            tripId,
          },
        },
        select: { id: true },
      })

      return res.json({ data: { favorited: favorite !== null } })
    } catch (error) {
      next(error)
    }
  }
)

// POST – add a published trip to favorites
favoritesRouter.post(
  '/trips/:tripId/favorites',
  authenticate,
  authorize('PARTICIPANT', 'ORGANIZER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const tripId = getTripId(req.params.tripId)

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

      try {
        const favorite = await prisma.favorite.create({
          data: {
            userId: req.user!.id,
            tripId,
          },
        })

        return res.status(201).json({
          message: 'Trip added to favorites.',
          data: formatFavorite(favorite),
        })
      } catch (error) {
        if (
          error instanceof Prisma.PrismaClientKnownRequestError &&
          error.code === 'P2002'
        ) {
          return res
            .status(409)
            .json({ message: 'Trip is already in favorites.' })
        }

        throw error
      }
    } catch (error) {
      next(error)
    }
  }
)

// DELETE – remove a trip from favorites (idempotent)
favoritesRouter.delete(
  '/trips/:tripId/favorites',
  authenticate,
  authorize('PARTICIPANT', 'ORGANIZER'),
  async (req: AuthenticatedRequest, res, next) => {
    try {
      const tripId = getTripId(req.params.tripId)

      if (!tripId) {
        return res.status(400).json({ message: 'Invalid trip ID.' })
      }

      await prisma.favorite.deleteMany({
        where: {
          tripId,
          userId: req.user!.id,
        },
      })

      return res.json({ message: 'Trip removed from favorites.' })
    } catch (error) {
      next(error)
    }
  }
)
