import 'dotenv/config'
import bcrypt from 'bcrypt'
import { PrismaClient } from '@prisma/client'

const prisma = new PrismaClient()

const PASSWORD = 'E2ePassword123!'

const USER_IDS = [
  '11111111-1111-4111-8111-111111111111',
  '22222222-2222-4222-8222-222222222222',
  '33333333-3333-4333-8333-333333333333',
  '44444444-4444-4444-8444-444444444444',
]

const EMAILS = [
  'e2e.newuser@example.com',
  'e2e.participant@example.com',
  'e2e.applicant@example.com',
  'e2e.organizer@example.com',
  'e2e.admin@example.com',
]

const DESTINATION_IDS = [
  '55555555-5555-4555-8555-555555555555',
  '66666666-6666-4666-8666-666666666666',
]

const TRIP_IDS = [
  '77777777-7777-4777-8777-777777777777',
  '88888888-8888-4888-8888-888888888888',
  '99999999-9999-4999-8999-999999999999',
]

async function main() {
  const passwordHash = await bcrypt.hash(PASSWORD, 4)

  await prisma.$transaction([
    prisma.tripExpense.deleteMany({ where: { tripId: { in: TRIP_IDS } } }),
    prisma.favorite.deleteMany({
      where: {
        OR: [
          { tripId: { in: TRIP_IDS } },
          { userId: { in: USER_IDS } },
        ],
      },
    }),
    prisma.registration.deleteMany({
      where: {
        OR: [
          { tripId: { in: TRIP_IDS } },
          { userId: { in: USER_IDS } },
        ],
      },
    }),
    prisma.tripActivity.deleteMany({ where: { tripId: { in: TRIP_IDS } } }),
    prisma.trip.deleteMany({ where: { id: { in: TRIP_IDS } } }),
    prisma.destination.deleteMany({ where: { id: { in: DESTINATION_IDS } } }),
    prisma.organizerRequest.deleteMany({
      where: {
        OR: [
          { userId: { in: USER_IDS } },
          { reviewedById: { in: USER_IDS } },
        ],
      },
    }),
    prisma.user.deleteMany({
      where: {
        OR: [{ id: { in: USER_IDS } }, { email: { in: EMAILS } }],
      },
    }),
  ])

  await prisma.user.createMany({
    data: [
      {
        id: USER_IDS[0],
        firstName: 'E2E',
        lastName: 'Participant',
        email: 'e2e.participant@example.com',
        passwordHash,
        role: 'PARTICIPANT',
      },
      {
        id: USER_IDS[1],
        firstName: 'E2E',
        lastName: 'Applicant',
        email: 'e2e.applicant@example.com',
        passwordHash,
        role: 'PARTICIPANT',
      },
      {
        id: USER_IDS[2],
        firstName: 'E2E',
        lastName: 'Organizer',
        email: 'e2e.organizer@example.com',
        passwordHash,
        role: 'ORGANIZER',
      },
      {
        id: USER_IDS[3],
        firstName: 'E2E',
        lastName: 'Admin',
        email: 'e2e.admin@example.com',
        passwordHash,
        role: 'ADMIN',
      },
    ],
  })

  await prisma.destination.createMany({
    data: [
      {
        id: DESTINATION_IDS[0],
        name: 'Bled',
        country: 'Slovenia',
        latitude: 46.3683,
        longitude: 14.1146,
        externalPlaceId: 'e2e:bled',
      },
      {
        id: DESTINATION_IDS[1],
        name: 'Barcelona',
        country: 'Spain',
        latitude: 41.3874,
        longitude: 2.1686,
        externalPlaceId: 'e2e:barcelona',
      },
    ],
  })

  await prisma.trip.createMany({
    data: [
      {
        id: TRIP_IDS[0],
        organizerId: USER_IDS[2],
        destinationId: DESTINATION_IDS[0],
        title: 'E2E Bled Lake Escape',
        description:
          'A relaxed E2E weekend by Lake Bled with hiking, local food and a boat ride.',
        category: 'Nature',
        difficulty: 'Easy',
        startDate: new Date('2027-06-10T00:00:00.000Z'),
        endDate: new Date('2027-06-12T00:00:00.000Z'),
        maxParticipants: 5,
        status: 'PUBLISHED',
        meetingPoint: 'Bled bus station',
      },
      {
        id: TRIP_IDS[1],
        organizerId: USER_IDS[2],
        destinationId: DESTINATION_IDS[1],
        title: 'E2E Barcelona City Break',
        description:
          'An E2E city break exploring Barcelona architecture, food and beaches.',
        category: 'City Break',
        difficulty: 'Easy',
        startDate: new Date('2027-07-05T00:00:00.000Z'),
        endDate: new Date('2027-07-08T00:00:00.000Z'),
        maxParticipants: 4,
        status: 'PUBLISHED',
        meetingPoint: 'Plaça de Catalunya',
      },
      {
        id: TRIP_IDS[2],
        organizerId: USER_IDS[2],
        destinationId: DESTINATION_IDS[0],
        title: 'E2E Approval Adventure',
        description:
          'An E2E hiking trip used to verify organizer registration approval.',
        category: 'Hiking',
        difficulty: 'Moderate',
        startDate: new Date('2027-08-10T00:00:00.000Z'),
        endDate: new Date('2027-08-12T00:00:00.000Z'),
        maxParticipants: 2,
        status: 'PUBLISHED',
        meetingPoint: 'Bled railway station',
      },
    ],
  })

  await prisma.registration.create({
    data: {
      id: 'aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa',
      tripId: TRIP_IDS[2],
      userId: USER_IDS[1],
      status: 'PENDING',
    },
  })

  console.log('E2E seed complete.')
}

main()
  .catch((error) => {
    console.error(error)
    process.exitCode = 1
  })
  .finally(async () => {
    await prisma.$disconnect()
  })
