import bcrypt from 'bcrypt'
import jwt from 'jsonwebtoken'
import request from 'supertest'
import { afterAll, beforeEach, describe, expect, it } from 'vitest'
import { app } from '../src/app'
import { prisma } from '../src/lib/prisma'
import { TEST_JWT_SECRET } from './test-env'

type Role = 'PARTICIPANT' | 'ORGANIZER' | 'ADMIN'

const password = 'Password123!'
let userSequence = 0

async function cleanDatabase() {
  await prisma.tripExpense.deleteMany()
  await prisma.favorite.deleteMany()
  await prisma.organizerRequest.deleteMany()
  await prisma.registration.deleteMany()
  await prisma.tripActivity.deleteMany()
  await prisma.trip.deleteMany()
  await prisma.destination.deleteMany()
  await prisma.user.deleteMany()
}

async function createUser(role: Role = 'PARTICIPANT', email?: string) {
  userSequence += 1

  return prisma.user.create({
    data: {
      firstName: 'Test',
      lastName: role,
      email: email ?? `${role.toLowerCase()}-${userSequence}@example.com`,
      passwordHash: await bcrypt.hash(password, 4),
      role,
    },
  })
}

function authToken(user: { id: string; role: Role }) {
  return jwt.sign(
    { sub: user.id, role: user.role },
    TEST_JWT_SECRET,
    { expiresIn: '1h' }
  )
}

async function createDestination(name = 'Barcelona') {
  return prisma.destination.create({
    data: {
      name,
      country: 'Spain',
      latitude: 41.3874,
      longitude: 2.1686,
      externalPlaceId: `test:${name}`,
    },
  })
}

async function createTrip(
  organizerId: string,
  destinationId: string,
  overrides: Record<string, unknown> = {}
) {
  const startDate = new Date()
  startDate.setUTCDate(startDate.getUTCDate() + 30)
  startDate.setUTCHours(0, 0, 0, 0)

  const endDate = new Date(startDate)
  endDate.setUTCDate(endDate.getUTCDate() + 2)

  return prisma.trip.create({
    data: {
      organizerId,
      destinationId,
      title: 'Test Adventure',
      description: 'A detailed test adventure description.',
      category: 'City Break',
      difficulty: 'Easy',
      startDate,
      endDate,
      maxParticipants: 4,
      meetingPoint: 'Main square',
      status: 'PUBLISHED',
      ...overrides,
    },
  })
}

beforeEach(cleanDatabase)
afterAll(async () => prisma.$disconnect())

describe('health and authentication', () => {
  it('reports service health', async () => {
    const response = await request(app).get('/api/health')

    expect(response.status).toBe(200)
    expect(response.body.status).toBe('ok')
  })

  it('registers a participant', async () => {
    const response = await request(app).post('/api/auth/register').send({
      firstName: 'New',
      lastName: 'User',
      email: 'new@example.com',
      password,
    })

    expect(response.status).toBe(201)
    expect(response.body.user).toMatchObject({
      email: 'new@example.com',
      role: 'PARTICIPANT',
    })
  })

  it('rejects invalid registration data', async () => {
    const response = await request(app).post('/api/auth/register').send({
      firstName: 'X',
      lastName: 'Y',
      email: 'not-an-email',
      password: 'short',
    })

    expect(response.status).toBe(400)
    expect(response.body.message).toBe('Invalid registration data.')
  })

  it('rejects duplicate email addresses', async () => {
    await createUser('PARTICIPANT', 'duplicate@example.com')

    const response = await request(app).post('/api/auth/register').send({
      firstName: 'Another',
      lastName: 'User',
      email: 'duplicate@example.com',
      password,
    })

    expect(response.status).toBe(409)
  })

  it('logs in and returns the current user', async () => {
    await createUser('PARTICIPANT', 'login@example.com')

    const login = await request(app).post('/api/auth/login').send({
      email: 'login@example.com',
      password,
    })

    expect(login.status).toBe(200)
    expect(login.body.token).toBeTruthy()

    const me = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${login.body.token}`)

    expect(me.status).toBe(200)
    expect(me.body.user.email).toBe('login@example.com')
  })

  it('rejects an invalid password', async () => {
    await createUser('PARTICIPANT', 'wrong@example.com')

    const response = await request(app).post('/api/auth/login').send({
      email: 'wrong@example.com',
      password: 'WrongPassword123!',
    })

    expect(response.status).toBe(401)
  })
})

describe('trip search', () => {
  it('returns only published trips', async () => {
    const organizer = await createUser('ORGANIZER')
    const destination = await createDestination()
    await createTrip(organizer.id, destination.id)
    await createTrip(organizer.id, destination.id, {
      title: 'Hidden Draft',
      status: 'DRAFT',
    })

    const response = await request(app).get('/api/trips')

    expect(response.status).toBe(200)
    expect(response.body.data).toHaveLength(1)
    expect(response.body.data[0].title).toBe('Test Adventure')
  })

  it('combines search, category, difficulty and date filters', async () => {
    const organizer = await createUser('ORGANIZER')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id)

    const matching = await request(app).get('/api/trips').query({
      search: 'Barcelona',
      category: 'city break',
      difficulty: 'easy',
      startDate: trip.startDate.toISOString().slice(0, 10),
      endDate: trip.endDate.toISOString().slice(0, 10),
    })

    expect(matching.status).toBe(200)
    expect(matching.body.data).toHaveLength(1)

    const nonMatching = await request(app)
      .get('/api/trips')
      .query({ category: 'Hiking' })

    expect(nonMatching.body.data).toHaveLength(0)
  })
})

describe('itinerary validation', () => {
  it('warns about duplicate start times', async () => {
    const organizer = await createUser('ORGANIZER')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id)

    await prisma.tripActivity.createMany({
      data: [
        {
          tripId: trip.id,
          title: 'Museum',
          activityDate: trip.startDate,
          startTime: new Date('1970-01-01T10:00:00.000Z'),
          locationName: 'Museum',
          sortOrder: 1,
        },
        {
          tripId: trip.id,
          title: 'Lunch',
          activityDate: trip.startDate,
          startTime: new Date('1970-01-01T10:00:00.000Z'),
          locationName: 'Cafe',
          sortOrder: 2,
        },
      ],
    })

    const response = await request(app)
      .get(`/api/trips/${trip.id}/activities/warnings`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)

    expect(response.status).toBe(200)
    expect(response.body.warnings).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ code: 'DUPLICATE_TIME' }),
      ])
    )
  })

  it('rejects an activity outside the trip dates', async () => {
    const organizer = await createUser('ORGANIZER')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id, {
      status: 'DRAFT',
    })
    const outside = new Date(trip.endDate)
    outside.setUTCDate(outside.getUTCDate() + 2)

    const response = await request(app)
      .post(`/api/trips/${trip.id}/activities`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({
        title: 'Too late',
        activityDate: outside.toISOString().slice(0, 10),
        locationName: 'Somewhere',
        sortOrder: 1,
      })

    expect(response.status).toBe(400)
    expect(response.body.message).toBe(
      'Activity date must be within the trip dates.'
    )
  })
})

describe('trip registration and capacity', () => {
  it('joins, cancels and rejoins a published trip', async () => {
    const organizer = await createUser('ORGANIZER')
    const participant = await createUser('PARTICIPANT')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id)

    const join = await request(app)
      .post(`/api/trips/${trip.id}/registrations`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(join.status).toBe(201)
    expect(join.body.data.status).toBe('PENDING')

    const duplicate = await request(app)
      .post(`/api/trips/${trip.id}/registrations`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(duplicate.status).toBe(409)

    const cancel = await request(app)
      .patch(`/api/trips/${trip.id}/registrations/cancel`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(cancel.status).toBe(200)
    expect(cancel.body.data.status).toBe('CANCELLED')

    const rejoin = await request(app)
      .post(`/api/trips/${trip.id}/registrations`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(rejoin.status).toBe(201)
    expect(rejoin.body.data.status).toBe('PENDING')
  })

  it('prevents accepting more participants than capacity', async () => {
    const organizer = await createUser('ORGANIZER')
    const first = await createUser('PARTICIPANT')
    const second = await createUser('PARTICIPANT')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id, {
      maxParticipants: 1,
    })

    for (const user of [first, second]) {
      const response = await request(app)
        .post(`/api/trips/${trip.id}/registrations`)
        .set('Authorization', `Bearer ${authToken(user)}`)

      expect(response.status).toBe(201)
    }

    const registrations = await prisma.registration.findMany({
      where: { tripId: trip.id },
      orderBy: { registeredAt: 'asc' },
    })

    const firstAccept = await request(app)
      .patch(
        `/api/trips/${trip.id}/registrations/${registrations[0].id}/status`
      )
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ status: 'ACCEPTED' })

    expect(firstAccept.status).toBe(200)

    const secondAccept = await request(app)
      .patch(
        `/api/trips/${trip.id}/registrations/${registrations[1].id}/status`
      )
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ status: 'ACCEPTED' })

    expect(secondAccept.status).toBe(409)
    expect(secondAccept.body.message).toBe('This trip is fully booked.')
  })

  it('prevents an organizer from managing another organizer trip', async () => {
    const owner = await createUser('ORGANIZER')
    const other = await createUser('ORGANIZER')
    const destination = await createDestination()
    const trip = await createTrip(owner.id, destination.id)

    const response = await request(app)
      .get(`/api/trips/${trip.id}/registrations`)
      .set('Authorization', `Bearer ${authToken(other)}`)

    expect(response.status).toBe(403)
  })
})

describe('admin approval', () => {
  it('publishes a pending trip when approved', async () => {
    const organizer = await createUser('ORGANIZER')
    const admin = await createUser('ADMIN')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id, {
      status: 'PENDING',
    })

    const response = await request(app)
      .patch(`/api/admin/trips/${trip.id}/review`)
      .set('Authorization', `Bearer ${authToken(admin)}`)
      .send({ decision: 'APPROVE' })

    expect(response.status).toBe(200)

    const updated = await prisma.trip.findUniqueOrThrow({
      where: { id: trip.id },
    })

    expect(updated.status).toBe('PUBLISHED')
  })

  it('blocks non-admin users from approving trips', async () => {
    const organizer = await createUser('ORGANIZER')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id, {
      status: 'PENDING',
    })

    const response = await request(app)
      .patch(`/api/admin/trips/${trip.id}/review`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ decision: 'APPROVE' })

    expect(response.status).toBe(403)
  })

  it('requires a reason when rejecting a trip', async () => {
    const organizer = await createUser('ORGANIZER')
    const admin = await createUser('ADMIN')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id, {
      status: 'PENDING',
    })

    const response = await request(app)
      .patch(`/api/admin/trips/${trip.id}/review`)
      .set('Authorization', `Bearer ${authToken(admin)}`)
      .send({ decision: 'REJECT' })

    expect(response.status).toBe(400)
  })
})

describe('trip expenses', () => {
  it('adds, groups, updates and removes estimated costs', async () => {
    const organizer = await createUser('ORGANIZER')
    const participant = await createUser('PARTICIPANT')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id)

    const bus = await request(app)
      .post(`/api/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Bus', amount: 100.5, currency: 'eur' })

    expect(bus.status).toBe(201)
    expect(bus.body.data.amount).toBe(100.5)
    expect(bus.body.data.currency).toBe('EUR')

    await request(app)
      .post(`/api/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Food', amount: 49.5, currency: 'EUR' })

    const museum = await request(app)
      .post(`/api/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Museum', amount: 20, currency: 'USD' })

    expect(museum.status).toBe(201)

    const read = await request(app).get(`/api/trips/${trip.id}/expenses`)

    expect(read.status).toBe(200)
    expect(read.body.data.expenses).toHaveLength(3)

    const totals = read.body.data.totals as {
      currency: string
      total: number
    }[]

    expect(totals.find((item) => item.currency === 'EUR')?.total).toBe(150)
    expect(totals.find((item) => item.currency === 'USD')?.total).toBe(20)

    const update = await request(app)
      .patch(`/api/trips/${trip.id}/expenses/${bus.body.data.id}`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Bus tickets', amount: 120.5 })

    expect(update.status).toBe(200)
    expect(update.body.data.description).toBe('Bus tickets')

    const afterUpdate = await request(app).get(
      `/api/trips/${trip.id}/expenses`
    )

    expect(
      (afterUpdate.body.data.totals as { currency: string; total: number }[])
        .find((item) => item.currency === 'EUR')?.total
    ).toBe(170)

    const remove = await request(app)
      .delete(`/api/trips/${trip.id}/expenses/${museum.body.data.id}`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)

    expect(remove.status).toBe(200)

    const afterRemove = await request(app).get(
      `/api/trips/${trip.id}/expenses`
    )

    expect(afterRemove.body.data.expenses).toHaveLength(2)
    expect(
      (afterRemove.body.data.totals as { currency: string }[]).find(
        (item) => item.currency === 'USD'
      )
    ).toBeUndefined()

    const participantRead = await request(app)
      .get(`/api/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(participantRead.status).toBe(200)
  })

  it('blocks non-owners and participants from managing expenses', async () => {
    const owner = await createUser('ORGANIZER')
    const other = await createUser('ORGANIZER')
    const participant = await createUser('PARTICIPANT')
    const destination = await createDestination()
    const trip = await createTrip(owner.id, destination.id)

    const create = await request(app)
      .post(`/api/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(owner)}`)
      .send({ description: 'Bus', amount: 50, currency: 'EUR' })

    const expenseId = create.body.data.id

    const participantCreate = await request(app)
      .post(`/api/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(participant)}`)
      .send({ description: 'Food', amount: 10, currency: 'EUR' })

    expect(participantCreate.status).toBe(403)

    const otherCreate = await request(app)
      .post(`/api/trips/${trip.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(other)}`)
      .send({ description: 'Food', amount: 10, currency: 'EUR' })

    expect(otherCreate.status).toBe(403)

    const otherUpdate = await request(app)
      .patch(`/api/trips/${trip.id}/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${authToken(other)}`)
      .send({ amount: 60 })

    expect(otherUpdate.status).toBe(403)

    const otherDelete = await request(app)
      .delete(`/api/trips/${trip.id}/expenses/${expenseId}`)
      .set('Authorization', `Bearer ${authToken(other)}`)

    expect(otherDelete.status).toBe(403)
  })

  it('validates expenses and hides unpublished trips', async () => {
    const organizer = await createUser('ORGANIZER')
    const destination = await createDestination()
    const draft = await createTrip(organizer.id, destination.id, {
      status: 'DRAFT',
    })

    const invalidAmount = await request(app)
      .post(`/api/trips/${draft.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Bus', amount: -5, currency: 'EUR' })

    expect(invalidAmount.status).toBe(400)

    const zeroAmount = await request(app)
      .post(`/api/trips/${draft.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Bus', amount: 0, currency: 'EUR' })

    expect(zeroAmount.status).toBe(400)

    const invalidCurrency = await request(app)
      .post(`/api/trips/${draft.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Bus', amount: 10, currency: 'EURO' })

    expect(invalidCurrency.status).toBe(400)

    const tooManyDecimals = await request(app)
      .post(`/api/trips/${draft.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: 'Bus', amount: 10.123, currency: 'EUR' })

    expect(tooManyDecimals.status).toBe(400)

    const emptyDescription = await request(app)
      .post(`/api/trips/${draft.id}/expenses`)
      .set('Authorization', `Bearer ${authToken(organizer)}`)
      .send({ description: '   ', amount: 10, currency: 'EUR' })

    expect(emptyDescription.status).toBe(400)

    const publicRead = await request(app).get(
      `/api/trips/${draft.id}/expenses`
    )

    expect(publicRead.status).toBe(404)

    const missingTrip = await request(app).get(
      '/api/trips/00000000-0000-4000-8000-000000000000/expenses'
    )

    expect(missingTrip.status).toBe(404)
  })
})

describe('favorite trips', () => {
  it('adds, lists, checks and removes a favorite trip', async () => {
    const organizer = await createUser('ORGANIZER')
    const participant = await createUser('PARTICIPANT')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id)

    const add = await request(app)
      .post(`/api/trips/${trip.id}/favorites`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(add.status).toBe(201)
    expect(add.body.data.tripId).toBe(trip.id)

    const status = await request(app)
      .get(`/api/trips/${trip.id}/favorites/me`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(status.status).toBe(200)
    expect(status.body.data.favorited).toBe(true)

    const list = await request(app)
      .get('/api/users/me/favorites')
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(list.status).toBe(200)
    expect(list.body.data).toHaveLength(1)
    expect(list.body.data[0].trip.title).toBe(trip.title)

    const duplicate = await request(app)
      .post(`/api/trips/${trip.id}/favorites`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(duplicate.status).toBe(409)

    const remove = await request(app)
      .delete(`/api/trips/${trip.id}/favorites`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(remove.status).toBe(200)

    const emptyList = await request(app)
      .get('/api/users/me/favorites')
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(emptyList.body.data).toHaveLength(0)

    const removeAgain = await request(app)
      .delete(`/api/trips/${trip.id}/favorites`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(removeAgain.status).toBe(200)
  })

  it('does not expose favorites of another user', async () => {
    const organizer = await createUser('ORGANIZER')
    const first = await createUser('PARTICIPANT')
    const second = await createUser('PARTICIPANT')
    const destination = await createDestination()
    const trip = await createTrip(organizer.id, destination.id)

    await request(app)
      .post(`/api/trips/${trip.id}/favorites`)
      .set('Authorization', `Bearer ${authToken(first)}`)

    const list = await request(app)
      .get('/api/users/me/favorites')
      .set('Authorization', `Bearer ${authToken(second)}`)

    expect(list.status).toBe(200)
    expect(list.body.data).toHaveLength(0)
  })

  it('rejects unpublished trips and unauthenticated access', async () => {
    const organizer = await createUser('ORGANIZER')
    const participant = await createUser('PARTICIPANT')
    const destination = await createDestination()
    const draft = await createTrip(organizer.id, destination.id, {
      status: 'DRAFT',
    })

    const addDraft = await request(app)
      .post(`/api/trips/${draft.id}/favorites`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(addDraft.status).toBe(404)

    const statusDraft = await request(app)
      .get(`/api/trips/${draft.id}/favorites/me`)
      .set('Authorization', `Bearer ${authToken(participant)}`)

    expect(statusDraft.status).toBe(404)

    const unauthenticated = await request(app)
      .post(`/api/trips/${draft.id}/favorites`)

    expect(unauthenticated.status).toBe(401)

    const admin = await createUser('ADMIN')
    const adminAdd = await request(app)
      .post(`/api/trips/${draft.id}/favorites`)
      .set('Authorization', `Bearer ${authToken(admin)}`)

    expect(adminAdd.status).toBe(403)
  })
})
