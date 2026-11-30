// Renders resume/resume.html to public/Orig_Keanu_Resume.pdf with headless Chrome (or Edge).
// Usage: npm run resume
import { execFileSync } from 'node:child_process'
import { existsSync, copyFileSync, statSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { resolve, dirname } from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const input = pathToFileURL(resolve(root, 'resume/resume.html')).href
const output = resolve(root, 'public/Orig_Keanu_Resume.pdf')

const candidates = [
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean)
const browser = candidates.find((p) => existsSync(p))
if (!browser) throw new Error('No Chrome/Edge found; set CHROME_PATH')

// Print to a temp file first: Chrome reports success even when it cannot
// overwrite a PDF that a viewer has open, which leaves a stale resume behind.
const tmp = resolve(tmpdir(), `resume-${Date.now()}.pdf`)
execFileSync(browser, [
  '--headless=new',
  '--disable-gpu',
  '--no-pdf-header-footer',
  '--virtual-time-budget=10000', // let web fonts load before printing
  `--print-to-pdf=${tmp}`,
  input,
], { stdio: 'inherit' })

if (!existsSync(tmp) || statSync(tmp).size === 0) throw new Error('Chrome did not produce a PDF')
try {
  copyFileSync(tmp, output)
} catch (e) {
  throw new Error(`Could not overwrite ${output} — close it in your PDF viewer and rerun. (${e.code})`)
} finally {
  rmSync(tmp, { force: true })
}
console.log(`Wrote ${output}`)
