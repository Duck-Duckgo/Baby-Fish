import { existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

const root = join(import.meta.dirname, '..')
const dist = join(root, 'dist')
const builtHtml = join(dist, 'index.vite.html')
if (!existsSync(builtHtml)) {
  throw new Error(`missing ${builtHtml}; vite build may have failed`)
}

function copyFile(source, destination) {
  writeFileSync(destination, readFileSync(source))
}

function copyDirectory(source, destination) {
  mkdirSync(destination, { recursive: true })
  for (const entry of readdirSync(source, { withFileTypes: true })) {
    const from = join(source, entry.name)
    const to = join(destination, entry.name)
    if (entry.isDirectory()) copyDirectory(from, to)
    else copyFile(from, to)
  }
}

const html = readFileSync(builtHtml, 'utf8').replace(/\r\n/g, '\n')

// Publish static site at repo root for GitHub Pages (branch main, path /).
writeFileSync(join(root, 'index.html'), html)
// Also normalize dist/ so the Actions artifact has index.html.
writeFileSync(join(dist, 'index.html'), html)
rmSync(join(root, 'assets'), { recursive: true, force: true })
copyDirectory(join(dist, 'assets'), join(root, 'assets'))
copyFile(join(dist, 'favicon.svg'), join(root, 'favicon.svg'))
rmSync(join(root, 'pokemon'), { recursive: true, force: true })
copyDirectory(join(dist, 'pokemon'), join(root, 'pokemon'))
rmSync(join(root, 'characters'), { recursive: true, force: true })
copyDirectory(join(dist, 'characters'), join(root, 'characters'))
copyFile(join(dist, 'CNAME'), join(root, 'CNAME'))
writeFileSync(join(root, '.nojekyll'), '')
writeFileSync(join(dist, '.nojekyll'), '')
console.log('Published dist/ to repository root for GitHub Pages')
