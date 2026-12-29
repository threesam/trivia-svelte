import { test, expect } from '@playwright/test'

const categories = { trivia_categories: [{ id: 9, name: 'General Knowledge' }] }
const quiz = {
  results: Array.from({ length: 4 }, (_, i) => ({
    question: `Round ${i + 1} &amp; &lt;example&gt;`,
    correct_answer: `Answer ${i + 1}`,
    incorrect_answers: ['First', 'Second', 'Third']
  }))
}

async function openMenu(page, baseURL, failOnce = false) {
  const calls = { categories: 0, quiz: 0 }
  await page.route('**/*', route => {
    const url = new URL(route.request().url())
    if (url.origin === baseURL) return route.continue()
    if (url.hostname !== 'opentdb.com') return route.abort()
    const headers = { 'access-control-allow-origin': '*' }
    if (url.pathname === '/api_category.php') {
      calls.categories++
      if (failOnce && calls.categories === 1) return route.fulfill({ status: 429, headers })
      return route.fulfill({ json: categories, headers })
    }
    expect(url.searchParams.get('category')).toBe('9')
    calls.quiz++
    const json = failOnce && calls.quiz === 1 ? { results: [] } : quiz
    return route.fulfill({ json, headers })
  })
  await page.goto('/')
  await expect(page.getByRole('button', { name: 'Choose Category' })).toBeVisible()
  return calls
}

function select(page, name) {
  return page.getByRole('button', { name, exact: true }).click()
}

async function checkArt(page, count) {
  const canvases = page.locator('canvas')
  await expect(canvases).toHaveCount(count)
  await expect.poll(() => canvases.last().evaluate(canvas => {
    const context = canvas.getContext('2d')
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height).data
    return pixels.some((value, index) => index % 4 === 1 && value > 10)
  })).toBe(true)
}

test('one request per step, a win on three correct answers and a clean restart', async ({ page, baseURL }) => {
  await page.addInitScript(() => {
    window.events = []
    window.umami = { track: name => window.events.push(name) }
  })
  const calls = await openMenu(page, baseURL)
  await expect(page.locator('script[data-website-id]')).toHaveCount(0)
  await checkArt(page, 1)
  await select(page, 'Choose Category')
  await select(page, 'General Knowledge')
  for (const i of [1, 2, 3]) {
    await expect(page.getByText(`Round ${i} & <example>`, { exact: true })).toBeVisible()
    await select(page, `Answer ${i}`)
    if (i < 3) await select(page, 'Next Question')
  }
  await expect(page.getByText('You Won!')).toBeVisible()
  await checkArt(page, 2)
  await select(page, 'Start Over')
  await expect(page.getByRole('button', { name: 'Choose Category' })).toBeVisible()
  await checkArt(page, 1)
  expect(calls).toEqual({ categories: 1, quiz: 1 })
  expect(await page.evaluate(() => window.events)).toEqual(['Quiz started', 'Quiz won'])
})

test('retry a rejected category list and insufficient questions without a reload', async ({ page, baseURL }) => {
  const calls = await openMenu(page, baseURL, true)
  for (const action of ['Choose Category', 'Retry categories', 'General Knowledge', 'Retry questions']) {
    await select(page, action)
  }
  await select(page, 'First')
  await expect(page.getByText('3 to win')).toBeVisible()
  await select(page, 'Change Category')
  await expect(page.getByRole('button', { name: 'General Knowledge' })).toBeVisible()
  expect(calls).toEqual({ categories: 3, quiz: 2 })
})

test('artwork follows motion preferences and viewport changes', async ({ page, baseURL }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' })
  await openMenu(page, baseURL)
  await checkArt(page, 1)
  const canvas = page.locator('canvas')
  const image = () => canvas.evaluate(element => element.toDataURL())
  const still = await image()
  await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(() => resolve()))))
  expect(await image() === still).toBe(true)
  await page.emulateMedia({ reducedMotion: 'no-preference' })
  await expect.poll(async () => (await image()) !== still).toBe(true)
  await page.setViewportSize({ width: 414, height: 762 })
  await expect.poll(() => canvas.evaluate(c => [c.width, c.height])).toEqual([414, 762])
})
