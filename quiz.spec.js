import { test, expect } from '@playwright/test'
import { advance } from './src/components/particles.js'

const categories = { trivia_categories: [{ id: 9, name: 'General Knowledge' }] }
const quiz = {
  results: Array.from({ length: 4 }, (_, i) => ({
    question: `Round ${i + 1} &amp; &lt;example&gt;`,
    correct_answer: `Answer ${i + 1}`,
    incorrect_answers: ['First', 'Second', 'Third']
  }))
}

const demo = 'https://trivia-art.threesam.com'

async function openMenu(page, baseURL, { failOnce = false, tracker } = {}) {
  const calls = { categories: 0, quiz: 0 }
  await page.route('**/*', async route => {
    const url = new URL(route.request().url())
    if (url.origin === baseURL) return route.continue()
    if (tracker && url.origin === demo) {
      const response = await route.fetch({ url: baseURL + url.pathname + url.search })
      return route.fulfill({ response })
    }
    if (tracker && url.href === 'https://analytics.sixtom.com/script.js') {
      await tracker
      return route.fulfill({
        contentType: 'application/javascript',
        body: 'window.quizEvents = []; window.umami = { track: name => window.quizEvents.push(name) }'
      })
    }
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
  await page.goto(tracker ? demo : '/', { waitUntil: 'domcontentloaded' })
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
  const tracker = Promise.withResolvers()
  const calls = await openMenu(page, baseURL, { tracker: tracker.promise })
  await checkArt(page, 1)
  await select(page, 'Choose Category')
  await select(page, 'General Knowledge')
  for (const i of [1, 2, 3]) {
    await expect(page.getByText(`Round ${i} & <example>`, { exact: true })).toBeVisible()
    await select(page, `Answer ${i}`)
    await expect(page.getByRole('status')).toHaveText(`Correct. The correct answer is Answer ${i}.`)
    if (i < 3) await select(page, 'Next Question')
  }
  await expect(page.getByText('You Won!')).toBeVisible()
  await checkArt(page, 2)
  tracker.resolve()
  await expect.poll(() => page.evaluate(() => window.quizEvents)).toEqual(['Quiz started', 'Quiz won'])
  await select(page, 'Start Over')
  await expect(page.getByRole('button', { name: 'Choose Category' })).toBeVisible()
  await checkArt(page, 1)
  expect(calls).toEqual({ categories: 1, quiz: 1 })
  expect(await page.evaluate(() => window.quizEvents)).toEqual(['Quiz started', 'Quiz won'])
})

test('retry a rejected category list and insufficient questions without a reload', async ({ page, baseURL }) => {
  const calls = await openMenu(page, baseURL, { failOnce: true })
  for (const action of ['Choose Category', 'Retry categories', 'General Knowledge', 'Retry questions']) {
    await select(page, action)
  }
  await expect(page.locator('script[data-website-id]')).toHaveCount(0)
  await select(page, 'First')
  await expect(page.getByRole('status')).toHaveText('Incorrect. The correct answer is Answer 1.')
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

test('particles bounce inward after a slow frame followed by a fast frame', () => {
  const points = [
    { x: 9.9, y: 0.1, dx: 0.5, dy: -0.5 },
    { x: 0.1, y: 9.9, dx: -0.5, dy: 0.5 }
  ]
  advance(points, 10, 10, 2)
  advance(points, 10, 10, 0.5)
  expect(points).toEqual([
    { x: 9.75, y: 0.25, dx: -0.5, dy: 0.5 },
    { x: 0.25, y: 9.75, dx: 0.5, dy: -0.5 }
  ])
})
