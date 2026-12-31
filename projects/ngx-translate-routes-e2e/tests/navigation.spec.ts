import { Page, expect, test as base } from '@playwright/test'

const STORAGE_KEY = 'lastLocationPath'

// Every test also fails on anything the app logs as an error, hydration problems included.
const test = base.extend<{ failOnErrors: void }>({
  failOnErrors: [
    async ({ page }, use) => {
      const errors: string[] = []
      page.on('pageerror', (error) => errors.push(error.message))
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text())
      })
      await use()
      expect(errors).toEqual([])
    },
    { auto: true },
  ],
})

const expectPage = async (page: Page, text: string, url: string) => {
  await expect(page.getByTestId('page')).toHaveText(text)
  await expect
    .poll(() => {
      const { pathname, search, hash } = new URL(page.url())
      return decodeURI(pathname + search + hash)
    })
    .toBe(url)
}
const link = (page: Page, name: string) =>
  page.getByRole('link', { name, exact: true })
const historyState = (page: Page) => page.evaluate(() => history.state)

test.describe('translated URLs opened directly', () => {
  const cases = [
    ['/es/inicio', 'home', '/es/inicio', 'Inicio'],
    ['/es/compañía/42', 'team 42', '/es/compañía/42', 'Equipo 42'],
    [
      '/es/compañía/42?tab=1#top',
      'team 42',
      '/es/compañía/42?tab=1#top',
      'Equipo 42',
    ],
    ['/compañía/42', 'team 42', '/es/compañía/42', 'Equipo 42'],
    ['/en/company/42', 'team 42', '/en/company/42', 'Team 42'],
    ['/team/42', 'team 42', '/en/company/42', 'Team 42'],
    ['/es/usuarios/perfil/1', 'member 1', '/es/usuarios/perfil/1', 'Miembro 1'],
    // Param values that read like a translation stay as they are, in lazy routes too.
    ['/es/compañía/home', 'team home', '/es/compañía/home', 'Equipo home'],
    ['/team/home', 'team home', '/en/company/home', 'Team home'],
    [
      '/es/usuarios/perfil/home',
      'member home',
      '/es/usuarios/perfil/home',
      'Miembro home',
    ],
    // Only the query params with a translation are renamed.
    [
      '/team/42?tab=1&page=2',
      'team 42',
      '/en/company/42?tab=1&page=2',
      'Team 42',
    ],
    [
      '/es/search?term=a&page=2',
      'home',
      '/es/buscar?termino=a&page=2',
      'Inicio',
    ],
    [
      '/es/buscar?termino=a&page=2',
      'home',
      '/es/buscar?termino=a&page=2',
      'Inicio',
    ],
    ['/nothing-here', 'not found', '/nothing-here', 'Not found'],
  ]
  for (const [url, content, finalUrl, title] of cases) {
    test(url, async ({ page }) => {
      await page.goto(encodeURI(url))

      await expectPage(page, content, finalUrl)
      await expect(page).toHaveTitle(title)
    })
  }
})

test.describe('the server renders the page of', () => {
  const cases = [
    ['/es/compañía/42', 'Equipo 42', 'team 42'],
    ['/en/company/42', 'Team 42', 'team 42'],
    // The language with a path that is not translated.
    ['/es/team/42', 'Equipo 42', 'team 42'],
    ['/en/team/42', 'Team 42', 'team 42'],
    ['/es/home', 'Inicio', 'home'],
    ['/es/users/profile/1', 'Miembro 1', 'member 1'],
    // Without the language, the translation tells which one it is.
    ['/compañía/42', 'Equipo 42', 'team 42'],
    ['/usuarios/perfil/1', 'Miembro 1', 'member 1'],
    ['/company/42', 'Team 42', 'team 42'],
    ['/team/42', 'Team 42', 'team 42'],
  ]
  for (const [url, title, content] of cases) {
    test(url, async ({ request }, { project }) => {
      test.skip(project.name !== 'ssr', 'there is no server render')

      const response = await request.get(encodeURI(url), { maxRedirects: 0 })

      expect(response.status()).toBe(200)
      const html = await response.text()
      expect(html).toContain(`<title>${title}</title>`)
      expect(html).toMatch(new RegExp(`>\\s*${content}\\s*</h1>`))
    })
  }

  test('a bare language', async ({ request }, { project }) => {
    test.skip(project.name !== 'ssr', 'there is no server render')

    const html = await (await request.get('/es')).text()
    expect(html).toContain('<title>Inicio</title>')
  })
})

test.describe('SEO links', () => {
  const linksOf = (canonical: string, en: string, es: string) => [
    ['canonical', null, canonical],
    ['en', en],
    ['es', es],
    ['x-default', en],
  ]
  const team = ['/en/company/42', '/es/compañía/42']
  const cases: [string, unknown[][]][] = [
    ['/es/compañía/42', linksOf(team[1], team[0], team[1])],
    ['/en/company/42', linksOf(team[0], team[0], team[1])],
    ['/compañía/42', linksOf(team[1], team[0], team[1])],
    [
      '/es/usuarios/perfil/1',
      linksOf(
        '/es/usuarios/perfil/1',
        '/en/users/profile/1',
        '/es/usuarios/perfil/1',
      ),
    ],
    // Only the query params that make another page are kept.
    [
      '/es/compañía/42?tab=1&page=2',
      linksOf(`${team[1]}?page=2`, `${team[0]}?page=2`, `${team[1]}?page=2`),
    ],
    ['/plain', [['canonical', null, '/plain']]],
    ['/nothing-here', []],
  ]
  const normalize = (links: unknown[][]) =>
    links
      .map((link) => (link[0] === 'canonical' ? link : ['alternate', ...link]))
      .map((link) => link.join(' '))
      .sort()
  const read = (page: Page) =>
    page.evaluate(() =>
      [
        ...document.head.querySelectorAll(
          'link[rel="canonical"], link[rel="alternate"]',
        ),
      ]
        .map((link) => {
          const url = new URL(link.getAttribute('href')!)
          if (url.origin !== location.origin) return `wrong origin ${url}`
          return [
            link.getAttribute('rel'),
            link.getAttribute('hreflang'),
            decodeURI(url.pathname + url.search),
          ].join(' ')
        })
        .sort(),
    )

  for (const [url, links] of cases) {
    test(`of ${url}`, async ({ page }) => {
      await page.goto(encodeURI(url))
      await expect.poll(() => read(page)).toEqual(normalize(links))
    })

    test(`of ${url} without JavaScript`, async ({ browser }, { project }) => {
      test.skip(project.name !== 'ssr', 'there is no server render')
      const page = await browser.newPage({
        baseURL: project.use.baseURL,
        javaScriptEnabled: false,
      })
      await page.goto(encodeURI(url))
      expect(await read(page)).toEqual(normalize(links))
      await page.close()
    })
  }

  test('follow the navigation and the language', async ({ page }) => {
    await page.goto('/es/inicio')
    await link(page, 'team 42').click()
    await expect
      .poll(() => read(page))
      .toEqual(normalize(linksOf(team[1], team[0], team[1])))

    await page.getByRole('button', { name: 'en', exact: true }).click()
    await expect
      .poll(() => read(page))
      .toEqual(normalize(linksOf(team[0], team[0], team[1])))

    await link(page, 'plain').click()
    await expect.poll(() => read(page)).toEqual(['canonical  /plain'])
  })
})

test('keeps the query, fragment and state of a link', async ({ page }) => {
  await page.goto('/es/inicio')
  await expectPage(page, 'home', '/es/inicio')
  await link(page, 'team 42').click()

  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')
  await expect(page.getByTestId('state')).toHaveText('{"from":"list"}')
  expect(await historyState(page)).toMatchObject({
    from: 'list',
    navigationId: expect.any(Number),
  })

  await page.reload()
  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')
  await expect(page.getByTestId('state')).toHaveText('{"from":"list"}')
})

test('translates the current URL when the language changes', async ({
  page,
}) => {
  await page.goto('/es/inicio')
  await expectPage(page, 'home', '/es/inicio')
  await link(page, 'team 42').click()
  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')

  await page.getByRole('button', { name: 'en', exact: true }).click()
  await expectPage(page, 'team 42', '/en/company/42?tab=1#top')
  await expect(page).toHaveTitle('Team 42')
  expect(await historyState(page)).toMatchObject({ from: 'list' })

  await page.getByRole('button', { name: 'es', exact: true }).click()
  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')
  await expect(page).toHaveTitle('Equipo 42')
})

test.describe('the original URL of', () => {
  const cases = [
    ['/es/compañía/42?tab=1#top', '/team/42?tab=1#top'],
    ['/compañía/42', '/team/42'],
    ['/es/usuarios/perfil/home', '/users/profile/home'],
    ['/es/buscar?termino=a&page=2', '/search?term=a&page=2'],
    ['/team/42', '/team/42'],
  ]
  for (const [url, original] of cases) {
    test(url, async ({ page }) => {
      await page.goto(encodeURI(url))
      await expect(page.getByTestId('original-url')).toHaveText(original)
    })

    test(`${url} on the server`, async ({ request }, { project }) => {
      test.skip(project.name !== 'ssr', 'there is no server render')

      const html = await (await request.get(encodeURI(url))).text()
      // The fragment never gets to the server.
      expect(html).toContain(
        `data-testid="original-url">${original.split('#')[0].replace('&', '&amp;')}</output>`,
      )
    })
  }

  test('a page visited in the app', async ({ page }) => {
    await page.goto('/es/inicio')
    await expect(page.getByTestId('original-url')).toHaveText('/home')
    await link(page, 'member 1').click()
    await expectPage(page, 'member 1', '/es/usuarios/perfil/1')
    await expect(page.getByTestId('original-url')).toHaveText(
      '/users/profile/1',
    )

    await page.getByRole('button', { name: 'en', exact: true }).click()
    await expect(page).toHaveURL(/\/en\//)
    await expect(page.getByTestId('original-url')).toHaveText(
      '/users/profile/1',
    )
  })
})

test('links to the current page in another language', async ({ page }) => {
  await page.goto(encodeURI('/es/compañía/42?tab=1#top'))
  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')
  const english = page.getByTestId('english')
  await expect(english).toHaveAttribute('href', '/en/company/42?tab=1#top')

  await english.click()
  await expectPage(page, 'team 42', '/en/company/42?tab=1#top')
  await expect(page).toHaveTitle('Team 42')
})

test('goes back and forward through translated URLs', async ({ page }) => {
  await page.goto('/es/inicio')
  await expectPage(page, 'home', '/es/inicio')
  await link(page, 'team 42').click()
  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')
  await link(page, 'team 7').click()
  await expectPage(page, 'team 7', '/es/compañía/7')
  await link(page, 'member 1').click()
  await expectPage(page, 'member 1', '/es/usuarios/perfil/1')
  await link(page, 'plain').click()
  await expectPage(page, 'plain', '/plain')

  await page.goBack()
  await expectPage(page, 'member 1', '/es/usuarios/perfil/1')
  await page.goBack()
  await expectPage(page, 'team 7', '/es/compañía/7')
  await page.goBack()
  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')
  await page.goBack()
  await expectPage(page, 'home', '/es/inicio')
  await page.goForward()
  await expectPage(page, 'team 42', '/es/compañía/42?tab=1#top')
  await expect(page.getByTestId('state')).toHaveText('{"from":"list"}')
})

test('restores the scroll position when going back', async ({ page }) => {
  await page.goto('/es/inicio')
  await expectPage(page, 'home', '/es/inicio')
  await link(page, 'team 7').click()
  await expectPage(page, 'team 7', '/es/compañía/7')
  // The router scrolls a new page to the top a frame after the navigation, let it go first.
  await page.evaluate(async () => {
    await new Promise((resolve) =>
      requestAnimationFrame(() => setTimeout(resolve)),
    )
    scrollTo(0, 900)
  })
  await link(page, 'member 1').click()
  await expectPage(page, 'member 1', '/es/usuarios/perfil/1')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0)

  await page.goBack()
  await expectPage(page, 'team 7', '/es/compañía/7')
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(900)
})

for (const storage of ['localStorage', 'cookies']) {
  test(`keeps the latest history in ${storage}`, async ({ page, context }) => {
    if (storage === 'cookies') {
      await page.addInitScript(() =>
        Object.assign(globalThis, { E2E_COOKIES: true }),
      )
    }
    await page.goto('/es/inicio')
    await expectPage(page, 'home', '/es/inicio')
    await page.getByRole('button', { name: 'visit many' }).click()
    await expectPage(page, 'team 1249', '/es/compañía/1249')

    const cookie = (await context.cookies()).find(
      ({ name }) => name === STORAGE_KEY,
    )
    const inLocalStorage = await page.evaluate(
      (key) => localStorage.getItem(key),
      STORAGE_KEY,
    )
    const stored =
      storage === 'cookies'
        ? decodeURIComponent(cookie?.value ?? '[]')
        : (inLocalStorage ?? '[]')
    const entries: { originalPath: string }[] = JSON.parse(stored)

    expect(entries.at(-1)?.originalPath).toBe('/team/1249')
    expect(entries.length).toBeGreaterThan(10)
    expect(entries.length).toBeLessThanOrEqual(200)
    expect(!!cookie).toBe(storage === 'cookies')

    // The mapping is what takes the browser back to the right page.
    await page.goBack()
    await expectPage(page, 'team 1248', '/es/compañía/1248')
  })
}
