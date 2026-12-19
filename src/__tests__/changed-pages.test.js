const { execFileSync } = require('child_process')

// Run the CommonJS/ESM boundary in the action's Node runtime, outside Jest's module loader.
function targets(diff) {
  const path = require.resolve('../internal/changed-pages')
  const run =
    "const {changedPages}=require(process.argv[1]); process.stdout.write(JSON.stringify(changedPages('https://example.org/project',require('fs').readFileSync(0,'utf8'))))"
  return JSON.parse(execFileSync(process.execPath, ['-e', run, path], { input: diff, encoding: 'utf8' }))
}

function file(name, body) {
  return `diff --git a/${name} b/${name}\n--- a/${name}\n+++ b/${name}\n${body}\n`
}

it('returns the first addition per HTML page, including index pages under a project prefix', () => {
  const patch =
    file('index.html', '@@ -0,0 +1 @@\n+home') +
    file('guide/index.html', '@@ -4,2 +4,2 @@\n\n-old\n+new') +
    file('a #.html', '@@ -1 +7,2 @@\n-old\n+++ b/fake.html\n+again')
  expect(targets(patch)).toEqual([
    { url: 'https://example.org/project/', line: 1 },
    { url: 'https://example.org/project/guide/', line: 5 },
    { url: 'https://example.org/project/a%20%23.html', line: 7 }
  ])
})

it('skips traversal, non-HTML, missing hunks and deletion-only edits', () => {
  const body = '@@ -0,0 +1 @@\n+new'
  const patch =
    ['../outside.html', '/host.html', 'dir/../path.html', 'app.js'].map(name => file(name, body)).join('') +
    file('no-hunk.html', '') +
    file('old.html', '@@ -1 +0,0 @@\n-old')
  expect(targets(patch)).toEqual([])
})
