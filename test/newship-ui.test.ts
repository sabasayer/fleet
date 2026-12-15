import assert from 'node:assert/strict'
import { test } from 'node:test'

import { RUN_IN, startHint, newShipFormHtml, preselectedRepo, repoChoices, requestNewShip, startingHtml, WAIT_MS, imagesHtml, pastedImageFiles, MAX_IMAGE_BYTES } from '../web/newship.js'
import { panelHtml } from '../web/panel.js'

const ID = '11111111-2222-3333-4444-555555555555'
const mr = (repo: string, worktree: string) => ({ n: 1, repo, worktree, crew: [] })
const fleets = [
  { id: 'shop', name: 'Webshop', ships: [{ ship: 'A-1', session: { id: ID }, mrs: [mr('/main/shop', '/wt/a'), mr('/main/shop', '/wt/b')] }] },
  { id: 'gallery', name: 'Gallery', ships: [{ ship: 'V-1', session: null, mrs: [mr('/main/gallery', '/wt/v')] }] },
]

test('repo choices come from the typed fleet, once each, main checkout first', () => {
  assert.deepEqual(repoChoices(fleets, 'Webshop'), ['/main/shop'])
  assert.deepEqual(repoChoices(fleets, 'shop'), ['/main/shop'])
})

test('a new fleet name offers every known repo', () => {
  assert.deepEqual(repoChoices(fleets, 'brand new'), ['/main/shop', '/main/gallery'])
})

test('a missing repo falls back to the worktree', () => {
  const only = [{ id: 'x', name: 'x', ships: [{ ship: 'S', mrs: [mr('', '/wt/only')] }] }]
  assert.deepEqual(repoChoices(only, 'x'), ['/wt/only'])
})

test('configured repos come first, then past repos, without duplicates or relative paths', () => {
  const configured = [{ ...fleets[0], repos: ['/main/extra', 'relative/path', '/main/shop', '/main/extra', 7] }]
  assert.deepEqual(repoChoices(configured, 'shop'), ['/main/extra', '/main/shop'])
})

test('a fleet with exactly one choice is preselected', () => {
  assert.equal(preselectedRepo(fleets, 'shop'), '/main/shop')
  assert.equal(preselectedRepo([{ id: 'n', name: 'n', repos: ['/a'], ships: [] }], 'n'), '/a')
})

test('no preselect with several choices, no choices or a typed new fleet', () => {
  assert.equal(preselectedRepo([{ ...fleets[0], repos: ['/main/extra'] }], 'shop'), '')
  assert.equal(preselectedRepo([{ id: 'n', name: 'n', ships: [] }], 'n'), '')
  assert.equal(preselectedRepo(fleets.slice(0, 1), 'brand new'), '')
})

test('the form escapes values and shows the copy command for a fallback', () => {
  const html = newShipFormHtml({
    fleets,
    form: { fleet: '"><script>', folder: '', task: "<b>'", copied: false },
    busy: false,
    result: { status: 'fallback', message: 'down', command: "cd '/a' && <i>" },
  })
  assert.doesNotMatch(html, /<script>|<b>|<i>/)
  assert.match(html, /data-copy-new=/)
  assert.match(html, /<textarea name="task" required maxlength="4000" rows="\d+">&#60;b&#62;&#39;<\/textarea>/)
})

test('the task keeps its line breaks in the form and in the copy button', () => {
  const html = newShipFormHtml({
    fleets,
    form: { fleet: 'f', folder: '', task: 'one\ntwo', copied: false },
    busy: false,
    result: { status: 'fallback', message: 'down', command: "claude 'one\ntwo'" },
  })
  assert.ok(html.includes('>one\ntwo</textarea>'))
  assert.ok(html.includes(`data-copy-new="claude &#39;one\ntwo&#39;"`))
})

test('the start button is disabled while busy', () => {
  assert.match(newShipFormHtml({ fleets, form: { fleet: '', folder: '', task: '' }, busy: true, result: null }), /type="submit" disabled/)
})

test('the starting note shows the ship', () => {
  const starting = [{ ship: 'fix-abcd', sessionId: ID, startedAt: 1000 }]
  assert.match(startingHtml(starting, 2000), /starting fix-abcd…/)
  assert.doesNotMatch(startingHtml(starting, 2000), /not seen yet/)
  assert.equal(startingHtml([], 2000), '')
})

test('after three minutes the note says not seen yet and to jump back', () => {
  const starting = [{ ship: 'fix-abcd', sessionId: ID, startedAt: 1000 }]
  assert.match(startingHtml(starting, 1000 + WAIT_MS), /not seen yet\. Jump back to check\./)
})

test('the panel shows the starting note even with no ships yet', () => {
  const starting = [{ ship: 'fix-abcd', sessionId: ID, startedAt: 1000 }]
  assert.match(panelHtml({ fleets: [], view: { level: 'armada' }, now: 2000, jump: null, starting }), /starting fix-abcd…/)
  assert.equal(panelHtml({ fleets: [], view: { level: 'armada' }, now: 2000, jump: null }), '')
})

test('the request sends the token and the form fields only', async () => {
  let seen: any
  const ok = await requestNewShip({ fleet: 'f', folder: '/r', task: 't', copied: true }, 'tok', (async (url: string, init: any) => ((seen = [url, init]), { status: 200, json: async () => ({ status: 'started' }) })) as any)
  assert.equal(ok.status, 'started')
  assert.equal(seen[0], '/api/ships/new')
  assert.equal(seen[1].headers['x-fleet-token'], 'tok')
  assert.deepEqual(JSON.parse(seen[1].body), { fleet: 'f', folder: '/r', task: 't', start: 'crew', skipPermissions: false, images: [], agent: 'claude', model: '' })
  assert.equal((await requestNewShip({}, 't', (async () => ({ status: 403 })) as any)).status, 'error')
  assert.equal((await requestNewShip({}, 't', (async () => { throw new Error('x') }) as any)).status, 'error')
})

test('the form has a Start as choice after the task field, with four options', () => {
  const html = newShipFormHtml({ fleets, form: { fleet: '', folder: '', task: '', start: 'crew' }, busy: false, result: null })
  assert.match(html, /<select name="start">/)
  for (const text of ['Crew', 'Crew, auto plan', 'Scout first', 'Admiral: plan the work']) assert.ok(html.includes(`>${text}</option>`), text)
  assert.ok(html.indexOf('name="task"') < html.indexOf('name="start"'))
  assert.ok(html.includes(startHint('crew')))
})

test('Admiral invites a goal and explains how ships can be scheduled', () => {
  const html = newShipFormHtml({ fleets, form: { fleet: 'fleet', folder: '/r', task: '', start: 'admiral' }, busy: false, result: null })
  const hint = startHint('admiral')
  assert.ok(html.includes(hint))
  assert.match(hint, /goal|outcome/i)
  assert.match(hint, /(one|single) ship/i)
  assert.match(hint, /parallel/i)
  assert.match(hint, /in order|in sequence|sequential|one after another/i)
})

test('the chosen start is kept, with its hint, when the form is drawn again', () => {
  const html = newShipFormHtml({ fleets, form: { fleet: '', folder: '', task: '', start: 'auto' }, busy: false, result: null })
  assert.match(html, /value="auto" selected/)
  assert.ok(html.includes('captain test still waits'))
})

test('the request sends the chosen start', async () => {
  let seen: any
  await requestNewShip({ fleet: 'f', folder: '/r', task: 't', start: 'admiral' }, 'tok', (async (_url: string, init: any) => ((seen = init), { status: 200, json: async () => ({ status: 'started' }) })) as any)
  assert.equal(JSON.parse(seen.body).start, 'admiral')
})

test('the form has a skip permissions box, kept when drawn again, and the request sends it', async () => {
  const fleets = [{ id: 'f', name: 'F', ships: [], repos: [] }]
  const html = newShipFormHtml({ fleets, form: { fleet: 'F', folder: '/r', task: 't', start: 'crew', skipPermissions: true }, busy: false, result: null })
  assert.match(html, /<input type="checkbox" name="skipPermissions" checked>/)
  let body: any
  await requestNewShip({ fleet: 'f', folder: '/r', task: 't', skipPermissions: true }, 'tok', (async (_: string, init: any) => ((body = JSON.parse(init.body)), { status: 200, json: async () => ({}) })) as any)
  assert.equal(body.skipPermissions, true)
})

const item = (type: string, size = 10) => ({ kind: type.startsWith('image/') ? 'file' : 'string', type, getAsFile: () => ({ size, type }) })

test('a pasted screenshot becomes an image file', () => {
  const { files, message } = pastedImageFiles([item('image/png')], 0)
  assert.equal(files.length, 1)
  assert.equal(message, '')
})

test('a paste with plain text stays a text paste, even with an image beside it', () => {
  assert.deepEqual(pastedImageFiles([item('text/plain'), item('text/html'), item('image/png')], 0), { files: [], message: '' })
})

test('too many or too large images give a message and no files', () => {
  assert.match(pastedImageFiles([item('image/png'), item('image/png')], 3).message, /at most 4/)
  assert.match(pastedImageFiles([item('image/png', MAX_IMAGE_BYTES + 1)], 0).message, /larger than 5 MB/)
  assert.equal(pastedImageFiles([item('image/svg+xml')], 0).files.length, 0)
})

test('image previews escape the data URL and each has a remove button', () => {
  const html = imagesHtml(['data:image/png;base64,AA"><script>'])
  assert.ok(!html.includes('<script>'))
  assert.match(html, /data-remove-image="0"/)
})

test('the new ship request sends the pasted images', async () => {
  let sent: any
  await requestNewShip({ fleet: 'f', folder: '/r', task: 't', images: ['data:image/png;base64,AA'] }, 'tok', async (_url: string, init: any) => {
    sent = JSON.parse(init.body)
    return { status: 200, json: async () => ({ status: 'started' }) } as any
  })
  assert.deepEqual(sent.images, ['data:image/png;base64,AA'])
})

test('the form offers Claude and Cursor, and sends the choice', async () => {
  const html = newShipFormHtml({ fleets: [], form: { fleet: '', folder: '', task: '', agent: 'cursor' }, busy: false, result: null })
  assert.match(html, /<option value="cursor" selected>Cursor<\/option>/)
  let sent: any
  await requestNewShip({ fleet: 'f', folder: '/r', task: 't', agent: 'cursor' }, 'tok', async (_url: string, init: any) => {
    sent = JSON.parse(init.body)
    return { status: 200, json: async () => ({ status: 'started' }) } as any
  })
  assert.equal(sent.agent, 'cursor')
})

test('Run in lists Claude, Codex, Cursor in that order', () => {
  assert.deepEqual(RUN_IN.map(([value, text]: string[]) => [value, text]), [['claude', 'Claude'], ['codex', 'Codex'], ['cursor', 'Cursor']])
  const html = newShipFormHtml({ fleets: [], form: { fleet: '', folder: '', task: '', agent: 'codex' }, busy: false, result: null })
  assert.match(html, /<option value="codex" selected>Codex<\/option>/)
  assert.ok(html.indexOf('value="claude"') < html.indexOf('value="codex"') && html.indexOf('value="codex"') < html.indexOf('value="cursor"'))
})

const datalists = (html: string) => [...html.matchAll(/<datalist id="([^"]*)">(.*?)<\/datalist>/gs)].map(m => ({ id: m[1], values: [...m[2].matchAll(/value="([^"]*)"/g)].map(v => v[1]) }))
const modelList = (html: string) => {
  const input = /<input[^>]*name="model"[^>]*>/.exec(html)?.[0] ?? ''
  const id = /list="([^"]*)"/.exec(input)?.[1]

  return datalists(html).find(d => d.id === id)?.values
}
const modelForm = (agent: string, model = '') => newShipFormHtml({ fleets: [], form: { fleet: '', folder: '', task: '', agent, model }, busy: false, result: null })

test('the form has a Model text input after Run in, wired to a datalist', () => {
  const html = modelForm('claude')
  assert.match(html, /<input[^>]*name="model"/)
  assert.match(html, /<input[^>]*name="model"[^>]*list="/)
  assert.ok(html.indexOf('name="agent"') < html.indexOf('name="model"'))
  assert.doesNotMatch(/<input[^>]*name="model"[^>]*>/.exec(html)![0], /required/)
})

test('the model datalist depends on the chosen agent', () => {
  assert.deepEqual(modelList(modelForm('claude')), ['opus', 'sonnet', 'haiku', 'claude-opus-5-5', 'claude-sonnet-5-5', 'claude-haiku-5-5'])
  assert.deepEqual(modelList(modelForm('cursor')), ['sonnet-4-thinking', 'gpt-5'])
  assert.deepEqual(modelList(modelForm('codex')), ['gpt-6.3-astra', 'gpt-6.2-astra', 'gpt-6.2-sol', 'gpt-6.1-terra', 'gpt-5.6-sol'])
})

test('the typed model is kept and escaped when the form is drawn again', () => {
  assert.match(modelForm('codex', 'gpt-6.3-astra'), /<input[^>]*name="model"[^>]*value="gpt-6.3-astra"/)
  assert.doesNotMatch(modelForm('claude', '"><script>'), /<script>/)
})

test('the skip permissions hint mentions codex and its bypass flag', () => {
  const html = newShipFormHtml({ fleets: [], form: { fleet: '', folder: '', task: '', agent: 'claude' }, busy: false, result: null })
  assert.ok(html.includes('--dangerously-bypass-approvals-and-sandbox'))
  assert.match(html, /codex/i)
})

test('the request sends the model, empty when none', async () => {
  const send = async (form: object) => {
    let sent: any
    await requestNewShip({ fleet: 'f', folder: '/r', task: 't', ...form }, 'tok', async (_url: string, init: any) => {
      sent = JSON.parse(init.body)
      return { status: 200, json: async () => ({ status: 'started' }) } as any
    })

    return sent
  }
  assert.equal((await send({ agent: 'codex', model: 'gpt-6.3-astra' })).model, 'gpt-6.3-astra')
  assert.equal((await send({})).model, '')
})
