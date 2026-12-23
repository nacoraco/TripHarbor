import { expect, test, type Page } from '@playwright/test'

const PASSWORD = 'E2ePassword123!'

const BLED_TRIP_ID = '77777777-7777-4777-8777-777777777777'
const BARCELONA_TRIP_ID = '88888888-8888-4888-8888-888888888888'

async function login(page: Page, email: string) {
  await page.goto('/login')
  await page.getByLabel('Email Address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Log In' }).click()
  await expect(page.getByRole('button', { name: 'Log Out' })).toBeVisible()
}

test('visitor registers, logs in, filters trips and opens trip details', async ({
  page,
}) => {
  const email = `e2e.newuser.${Date.now()}@example.com`

  await page.goto('/register')
  await page.getByLabel('First Name', { exact: true }).fill('E2E')
  await page.getByLabel('Last Name', { exact: true }).fill('Newcomer')
  await page.getByLabel('Email Address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByLabel('Confirm Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Create Account' }).click()
  await expect(page).toHaveURL(/\/login$/)

  await page.getByLabel('Email Address', { exact: true }).fill(email)
  await page.getByLabel('Password', { exact: true }).fill(PASSWORD)
  await page.getByRole('button', { name: 'Log In' }).click()
  await expect(page.getByRole('button', { name: 'Log Out' })).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'Explore Trips' }).click()
  await expect(page).toHaveURL(/\/trips$/)
  await page.getByRole('button', { name: 'Grid View' }).click()

  await page
    .getByRole('searchbox', { name: 'Search trips' })
    .fill('Bled')
  await page.getByLabel('Category').selectOption('Nature')
  await page.getByLabel('Difficulty').selectOption('Easy')

  await expect(
    page.getByRole('heading', { name: 'E2E Bled Lake Escape' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'E2E Barcelona City Break' })
  ).toHaveCount(0)

  await page
    .getByRole('article')
    .filter({ hasText: 'E2E Bled Lake Escape' })
    .getByRole('link', { name: /View Details/i })
    .click()

  await expect(page).toHaveURL(new RegExp(`/trips/${BLED_TRIP_ID}$`))
  await expect(
    page.getByRole('heading', { name: 'E2E Bled Lake Escape' })
  ).toBeVisible()
  await expect(page.getByText('Bled, Slovenia').first()).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'E2E Bled Lake Escape' })
  ).toBeVisible()
  await expect(page.getByRole('button', { name: 'Log Out' })).toBeVisible()
})

test('participant saves a trip to favorites, persists it and removes it', async ({
  page,
}) => {
  await login(page, 'e2e.participant@example.com')

  await page.goto(`/trips/${BLED_TRIP_ID}`)
  await expect(
    page.getByRole('heading', { name: 'E2E Bled Lake Escape' })
  ).toBeVisible()

  await page.getByRole('button', { name: 'Save trip to favorites' }).click()
  await expect(
    page.getByRole('button', { name: 'Remove trip from favorites' })
  ).toBeVisible()
  await expect(page.getByText('Saved to Favorites')).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('button', { name: 'Remove trip from favorites' })
  ).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'Favorites' }).click()
  await expect(
    page.getByRole('heading', { name: 'Favorite Trips' })
  ).toBeVisible()
  const favoriteCard = page
    .getByRole('article')
    .filter({ hasText: 'E2E Bled Lake Escape' })
  await expect(favoriteCard).toBeVisible()

  await favoriteCard.getByRole('link', { name: /View Trip/i }).click()
  await expect(page).toHaveURL(new RegExp(`/trips/${BLED_TRIP_ID}$`))
  await expect(
    page.getByRole('heading', { name: 'E2E Bled Lake Escape' })
  ).toBeVisible()

  await page.goto('/favorites')
  const cardToRemove = page
    .getByRole('article')
    .filter({ hasText: 'E2E Bled Lake Escape' })
  await cardToRemove.getByRole('button', { name: 'Remove' }).click()
  await expect(
    page.getByRole('heading', { name: 'No favorite trips yet' })
  ).toBeVisible()

  await page.reload()
  await expect(
    page.getByRole('heading', { name: 'No favorite trips yet' })
  ).toBeVisible()
})

test('participant joins a trip, sees it in My Trips and cancels the registration', async ({
  page,
}) => {
  await login(page, 'e2e.participant@example.com')

  await page.goto(`/trips/${BARCELONA_TRIP_ID}`)
  await expect(
    page.getByRole('heading', { name: 'E2E Barcelona City Break' })
  ).toBeVisible()

  await page.getByRole('button', { name: 'Join Trip' }).click()
  await expect(page.getByText('Pending Approval')).toBeVisible()
  await expect(page.getByText('Registration submitted successfully.')).toBeVisible()

  await page.reload()
  await expect(page.getByText('Pending Approval')).toBeVisible()
  await expect(
    page.getByRole('button', { name: 'Cancel Registration' })
  ).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'My Trips' }).click()
  await expect(page.getByRole('heading', { name: 'My Trips' })).toBeVisible()
  const pendingCard = page
    .getByRole('article')
    .filter({ hasText: 'E2E Barcelona City Break' })
  await expect(pendingCard).toBeVisible()
  await expect(pendingCard.getByText('PENDING')).toBeVisible()

  await page.goto(`/trips/${BARCELONA_TRIP_ID}`)
  await expect(page.getByText('Pending Approval')).toBeVisible()
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Cancel Registration' }).click()
  await expect(page.getByText('Registration cancelled successfully.')).toBeVisible()
  await expect(page.getByRole('button', { name: 'Join Trip' })).toBeVisible()

  await page.reload()
  await expect(page.getByRole('button', { name: 'Join Trip' })).toBeVisible()
  await expect(
    page.getByText('You cancelled your previous registration.')
  ).toBeVisible()

  await page.getByRole('navigation').getByRole('link', { name: 'My Trips' }).click()
  await page.getByRole('button', { name: 'History', exact: true }).click()
  const historyCard = page
    .getByRole('article')
    .filter({ hasText: 'E2E Barcelona City Break' })
  await expect(historyCard).toBeVisible()
  await expect(historyCard.getByText('CANCELLED')).toBeVisible()

  await page.reload()
  await expect(
    page
      .getByRole('article')
      .filter({ hasText: 'E2E Barcelona City Break' })
      .getByText('CANCELLED')
  ).toBeVisible()
})

test('organizer approves a pending registration and the applicant sees it after refresh', async ({
  page,
  browser,
}) => {
  await login(page, 'e2e.organizer@example.com')
  await expect(page).toHaveURL(/\/organizer$/)
  await expect(page.getByText('Organizer Workspace').first()).toBeVisible()

  const tripCard = page
    .getByRole('article')
    .filter({ hasText: 'E2E Approval Adventure' })
  await expect(tripCard).toBeVisible()
  await tripCard
    .getByRole('link', { name: /Manage Registrations/i })
    .click()

  await expect(
    page.getByRole('heading', { name: 'Trip Registrations' })
  ).toBeVisible()
  await expect(page.getByText('E2E Approval Adventure').first()).toBeVisible()

  const applicantCard = page
    .getByRole('article')
    .filter({ hasText: 'E2E Applicant' })
  await expect(applicantCard).toBeVisible()
  await expect(applicantCard.getByText('PENDING')).toBeVisible()

  page.once('dialog', (dialog) => dialog.accept())
  await applicantCard.getByRole('button', { name: 'Accept' }).click()
  await expect(
    page.getByText('Registration accepted successfully.')
  ).toBeVisible()
  await expect(applicantCard.getByText('ACCEPTED')).toBeVisible()

  await page.reload()
  const reloadedApplicantCard = page
    .getByRole('article')
    .filter({ hasText: 'E2E Applicant' })
  await expect(reloadedApplicantCard.getByText('ACCEPTED')).toBeVisible()
  await expect(
    reloadedApplicantCard.getByRole('button', { name: 'Accept' })
  ).toHaveCount(0)

  const applicantContext = await browser.newContext({
    baseURL: 'http://localhost:4173',
  })
  const applicantPage = await applicantContext.newPage()
  await login(applicantPage, 'e2e.applicant@example.com')
  await applicantPage.getByRole('navigation').getByRole('link', { name: 'My Trips' }).click()
  await expect(
    applicantPage.getByRole('heading', { name: 'My Trips' })
  ).toBeVisible()
  const approvedCard = applicantPage
    .getByRole('article')
    .filter({ hasText: 'E2E Approval Adventure' })
  await expect(approvedCard).toBeVisible()
  await expect(approvedCard.getByText('ACCEPTED')).toBeVisible()

  await approvedCard
    .getByRole('link', { name: /View Trip Details/i })
    .click()
  await expect(applicantPage.getByText('Registration Accepted')).toBeVisible()
  await applicantPage.reload()
  await expect(applicantPage.getByText('Registration Accepted')).toBeVisible()
  await expect(
    applicantPage.getByRole('button', { name: 'Cancel Registration' })
  ).toBeVisible()

  await applicantContext.close()
})

test('organizer adds, edits and removes an estimated cost item', async ({
  page,
}) => {
  await login(page, 'e2e.organizer@example.com')
  await expect(page).toHaveURL(/\/organizer$/)

  const tripCard = page
    .getByRole('article')
    .filter({ hasText: 'E2E Bled Lake Escape' })
  await expect(tripCard).toBeVisible()
  await tripCard.getByRole('link', { name: /View Trip/i }).click()

  await expect(
    page.getByRole('heading', { name: 'E2E Bled Lake Escape' })
  ).toBeVisible()
  await expect(
    page.getByRole('heading', { name: 'Estimated Costs' })
  ).toBeVisible()
  await expect(page.getByText('No estimated costs yet.')).toBeVisible()

  await page.getByLabel('Description', { exact: true }).fill('Cable car tickets')
  await page.getByLabel('Amount', { exact: true }).fill('42.50')
  await page.getByLabel('Currency', { exact: true }).fill('EUR')
  await page.getByRole('button', { name: 'Add Cost Item' }).click()

  const expenseItem = page
    .getByRole('listitem')
    .filter({ hasText: 'Cable car tickets' })
  await expect(expenseItem).toBeVisible()
  await expect(
    page.getByText('EUR total').locator('..')
  ).toContainText('€42.50')

  await page.reload()
  await expect(
    page.getByRole('listitem').filter({ hasText: 'Cable car tickets' })
  ).toBeVisible()
  await expect(
    page.getByText('EUR total').locator('..')
  ).toContainText('€42.50')

  await page
    .getByRole('button', { name: 'Edit Cable car tickets' })
    .click()
  await page.getByLabel('Amount', { exact: true }).fill('50')
  await page.getByRole('button', { name: 'Save Changes' }).click()
  await expect(
    page.getByText('EUR total').locator('..')
  ).toContainText('€50.00')

  await page.reload()
  await expect(
    page.getByText('EUR total').locator('..')
  ).toContainText('€50.00')

  await page
    .getByRole('button', { name: 'Remove Cable car tickets' })
    .click()
  await expect(page.getByText('No estimated costs yet.')).toBeVisible()
  await expect(page.getByText('EUR total')).toHaveCount(0)

  await page.reload()
  await expect(page.getByText('No estimated costs yet.')).toBeVisible()
  await expect(page.getByText('EUR total')).toHaveCount(0)
})
