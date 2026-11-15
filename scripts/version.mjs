#!/usr/bin/env node
/**
 * The version stamp, kept in one step instead of by hand.
 *
 * The number lives in THREE places, and they drifted the moment a person had to
 * remember all of them (package.json sat at 1.0.2 while the site said 1.0.3):
 *
 *   - package.json            "version"
 *   - package-lock.json       "version" and packages[""].version
 *   - src/data/site.ts        SITE.version - what the bottom of BON VOYAGE shows,
 *                             rendered as "V x.x.x" by VoyageSection
 *
 * Commands:
 *
 *   node scripts/version.mjs bump [patch|minor|major]
 *       Raise all three. When they disagree it starts from the HIGHEST, so a
 *       drift heals instead of going backwards.
 *
 *   node scripts/version.mjs push [git push args...]      (npm run push)
 *       Bump (BUMP=minor|major to choose, default patch), commit only those
 *       three files as "chore: bump the version stamp to X", then `git push`
 *       with the given args. Refuses a dirty tree, so the bump commit carries
 *       the bump and nothing else.
 *
 *   node scripts/version.mjs check                        (.githooks/pre-push)
 *       Pass only when HEAD is a bump commit and all three files agree.
 *
 * Why a command rather than a hook that bumps: git has already resolved WHAT it
 * is pushing by the time pre-push runs, so a commit made inside the hook would be
 * left behind, and pushed by the NEXT push instead. The hook therefore only
 * guards, and `npm run push` does the work. `git push --no-verify` is the escape
 * hatch (deleting a branch, pushing a tag).
 */
import { execFileSync } from 'node:child_process'
import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const PKG = resolve(ROOT, 'package.json')
const LOCK = resolve(ROOT, 'package-lock.json')
const SITE = resolve(ROOT, 'src/data/site.ts')
const FILES = ['package.json', 'package-lock.json', 'src/data/site.ts']

/** The commit subject, and how the hook recognises one. Matches the history. */
const SUBJECT_PREFIX = 'chore: bump the version stamp to '

// `  version: '1.0.3',` inside the SITE object. Anchored on the indentation and
// the key so no other `version` in that file's comments can match.
const SITE_RE = /^(\s+version: ')(\d+\.\d+\.\d+)(',)$/m

const git = (...args) => execFileSync('git', args, { cwd: ROOT, encoding: 'utf8' }).trim()

function fail(message) {
  console.error(`version: ${message}`)
  process.exit(1)
}

function read() {
  const pkg = JSON.parse(readFileSync(PKG, 'utf8'))
  const lock = JSON.parse(readFileSync(LOCK, 'utf8'))
  const match = readFileSync(SITE, 'utf8').match(SITE_RE)
  if (!match) fail(`no \`version: 'x.y.z'\` line found in src/data/site.ts`)
  return { pkg: pkg.version, lock: lock.version, site: match[2] }
}

const parse = (v) => v.split('.').map(Number)
const compare = (a, b) => {
  const [x, y] = [parse(a), parse(b)]
  for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] - y[i]
  return 0
}

function next(version, level) {
  const [major, minor, patch] = parse(version)
  if (level === 'major') return `${major + 1}.0.0`
  if (level === 'minor') return `${major}.${minor + 1}.0`
  if (level === 'patch') return `${major}.${minor}.${patch + 1}`
  fail(`unknown bump level "${level}" - use patch, minor or major`)
}

/** Write as text and touch only the number, so the files' formatting survives. */
function write(version) {
  const pkg = readFileSync(PKG, 'utf8').replace(/^(  "version": ")[^"]+(")/m, `$1${version}$2`)
  writeFileSync(PKG, pkg)

  // The lockfile carries it twice: top level, and the root package's entry. Both
  // are the FIRST two `"version"` keys in the file; JSON round-tripping would
  // reflow the whole lockfile, so replace exactly those two.
  let count = 0
  const lock = readFileSync(LOCK, 'utf8').replace(/("version": ")[^"]+(")/g, (all, a, b) =>
    count++ < 2 ? `${a}${version}${b}` : all,
  )
  writeFileSync(LOCK, lock)

  writeFileSync(SITE, readFileSync(SITE, 'utf8').replace(SITE_RE, `$1${version}$3`))

  const after = read()
  if (after.pkg !== version || after.lock !== version || after.site !== version) {
    fail(`write did not land: ${JSON.stringify(after)}`)
  }
}

function bump(level = 'patch') {
  const current = Object.values(read()).sort(compare).at(-1)
  const version = next(current, level)
  write(version)
  console.log(`version: ${current} -> ${version}`)
  return version
}

const [command, ...rest] = process.argv.slice(2)

if (command === 'bump') {
  bump(rest[0])
} else if (command === 'push') {
  if (git('status', '--porcelain')) {
    fail('working tree is not clean - commit or stash first, so the bump commit holds only the bump')
  }
  const version = bump(process.env.BUMP || 'patch')
  git('add', ...FILES)
  git('commit', '-m', `${SUBJECT_PREFIX}${version}`)
  console.log(`version: committed "${SUBJECT_PREFIX}${version}"`)
  execFileSync('git', ['push', ...rest], { cwd: ROOT, stdio: 'inherit' })
} else if (command === 'check') {
  const subject = git('log', '-1', '--format=%s')
  const { pkg, lock, site } = read()
  if (!subject.startsWith(SUBJECT_PREFIX)) {
    fail(
      'HEAD is not a version bump, so this push would ship an unchanged stamp.\n' +
        '  Push with `npm run push` (BUMP=minor|major npm run push to choose the level).\n' +
        '  `git push --no-verify` skips this check (branch deletes, tags).',
    )
  }
  if (pkg !== site || lock !== site) {
    fail(`stamps disagree: package.json ${pkg}, package-lock.json ${lock}, site.ts ${site}`)
  }
} else {
  fail('usage: node scripts/version.mjs <bump [patch|minor|major] | push [git args] | check>')
}
