const { patchCoordinates } = require('@mattbusel/throng-review/coordinates')

// Derive targets under the deployed project root, never from an absolute URL
// in the diff. Only inspect headers before the first hunk in each file.
function changedPages(pageUrl, diff) {
  const pages = []
  const base = new URL(pageUrl)
  for (const file of diff.split(/^diff --git /m).slice(1)) {
    const firstHunk = file.indexOf('\n@@ ')
    if (firstHunk < 0) continue
    const header = file.slice(0, firstHunk)
    const name = /^\+\+\+ b\/([^\r\n\t]+\.html)\t?\r?$/m.exec(header)?.[1]
    if (!name || name.includes('\\')) continue
    const parts = name.split('/')
    if (parts.some(part => !part || part === '.' || part === '..')) continue
    for (const row of patchCoordinates(file.slice(firstHunk + 1))) {
      if (row.type !== 'added') continue
      if (parts[parts.length - 1] === 'index.html') parts.pop()
      const target = new URL(base)
      target.pathname =
        base.pathname.replace(/\/?$/, '/') +
        parts.map(encodeURIComponent).join('/') +
        (name.endsWith('/index.html') ? '/' : '')
      pages.push({ url: target.href, line: row.newLine })
      break
    }
  }
  return pages
}

module.exports = { changedPages }
