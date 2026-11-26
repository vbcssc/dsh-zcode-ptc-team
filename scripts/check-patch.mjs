#!/usr/bin/env node
/**
 * check-patch.mjs — static checks on the generated patch, runnable on any machine.
 *
 * `verify-mount.mjs` needs a `dsh` installation resolvable from disk. This host runs
 * dsh from inside `app.asar`, so that gate cannot run here; these checks cover what
 * is decidable from the files themselves and fail loudly on the mistakes that make
 * the generated patch wrong rather than merely different.
 *
 * Checked, in order of how badly each one fails:
 *
 *   1. each of the six delegation rows is gated at the indent that makes `disabled:`
 *      a member of the row rather than a sibling of it;
 *   2. no provider row is gated — `spawn_teammate` would resolve with no `spawn`
 *      driver behind it;
 *   3. the preset is re-stamped with this bundle's identity, so two presets do not
 *      share one `id` and make one of them unselectable;
 *   4. neither this bundle nor the one it derives from mounts a Team prompt row;
 *   5. the persona carries the replacement delegation body and not the shipped one;
 *   6. regenerating reproduces the file byte for byte.
 */

import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'

import {
  DELEGATION_FILE,
  DISABLED_ROWS,
  PRESET,
  PRESET_PATH,
  REMOVED_TOOL_NAMES,
  TEAM_TOOL_NAMES,
  composePersona,
  render,
} from './make-preset.mjs'
import { PRESET as PTC_PRESET, composePersona as composePtcPersona } from '../../dsh-zcode-ptc/scripts/make-preset.mjs'
import { standardPlugins, standardSource } from '../../dsh-zcode/scripts/make-preset.mjs'

const patch = readFileSync(PRESET_PATH, 'utf8')
const checks = []

/**
 * Record one check.
 * @param label what was asserted
 * @param ok whether it held
 */
function check(label, ok) {
  checks.push(ok)
  process.stdout.write(`${ok ? 'PASS' : 'FAIL'} ${label}\n`)
}

/** The `id:`/`name:`/optional `disabled:` lines of one indent-14 row. */
function rowPattern(id) {
  return new RegExp(`^ {14}- id: ${id}\\n {16}name: [^\\n]*\\n(?: {16}disabled: true\\n)?`, 'm')
}

for (const id of DISABLED_ROWS) {
  const [row] = patch.match(rowPattern(id)) ?? [undefined]
  check(`\`${id}\` is gated as a member of its row`,
    row !== undefined && row.endsWith('                disabled: true\n'))
}

// The `spawn` / `fork` drivers live in the base bundle, not in this preset's child
// list, so leaving them alone means never mentioning them here. A row added by a
// future `dsh-zcode` release would appear and be gated or not; either way it must not
// be, because `tool-agent-team` is configured with `freshProvider: spawn` and
// `forkProvider: fork`.
for (const id of ['subagent-spawn-in-process', 'subagent-fork-in-process']) {
  check(`provider row \`${id}\` is not gated by this preset`, !patch.includes(`- id: ${id}\n`))
}

// The nine Team tools belong to this preset. Without this row the preset is a Team
// preset with a Team persona and no way to build a roster.
check('the Team tool row is mounted by this preset',
  patch.split('\n').filter(line => line === '          - id: agent-team-tools').length === 1
  && patch.includes("            name: 'dsh-agent-team-tools'\n"))
check(`the preset row is \`${PRESET.rowId}\``, patch.includes(`    - id: ${PRESET.rowId}\n`))
check(`the preset id is \`${PRESET.id}\``, patch.includes(`        id: ${PRESET.id}\n`))
check('ptc\'s preset identity is gone',
  !patch.includes(`        id: ${PTC_PRESET.id}\n`) && !patch.includes(`    - id: ${PTC_PRESET.rowId}\n`))
// Team prompt text comes from `dsh-agent-team-tools`, which serves the presets it
// lists. Both prompt rows this bundle used to mount are gone; a second roster rule
// beside the tools that enforce it is how the rule drifts.
check('no Team prompt row is mounted by this preset',
  !patch.includes('zcode-ptc-team-brief')
  && !patch.includes("name: 'dsh-zcode-ptc-team/brief'")
  && !patch.includes("name: 'dsh-zcode-ptc/team'"))

const body = readFileSync(DELEGATION_FILE, 'utf8').replace(/\s+$/, '')
const persona = composePersona()
check('the persona carries the replacement delegation body', persona.includes(body))
// The replacement body must keep its own last rule: when no team runtime is mounted, the
// agent does the work itself. Dropping it leaves a preset that tells the model to delegate
// and gives it no move when it cannot — and the check above cannot see that, because it
// compares the persona against the same file it reads.
check('the replacement body tells the model to do the work itself when no team is mounted',
  /没有挂载团队运行时/.test(body)
    && /自己做这件事/.test(body)
    && /根本没有委派机制/.test(body))
check('the persona no longer carries the shipped delegation body',
  !persona.includes('Two named subagents are available'))
check('the persona still carries ptc\'s own text',
  persona.includes(composePtcPersona().slice(0, 400)))

// The shipped `# Delegation` section ends with a global approval rule that upstream
// happens to place under that heading. Replacing the whole body used to delete it,
// and no other section restates it — `# Git` covers only commit/push authorization.
// Asserted verbatim and in place, so a future change to the boundary logic that
// drops it again fails here rather than in a live run that overwrites a file.
const approval = '对于难以撤回'
check('the approval paragraph survives the delegation replacement',
  persona.includes(approval))
check('the approval paragraph stays after the replacement body',
  persona.indexOf(approval) > persona.indexOf(body) - 1)
check('the approval paragraph is still inside the Delegation section',
  persona.indexOf(approval) < persona.indexOf('# Git')
  && persona.indexOf(approval) > persona.indexOf('#' + ' Delegation'))

// Every removed name must be one the shipped persona used to promise, so an entry
// that no longer appears anywhere fails here instead of silently shrinking the list.
const ptcPersona = composePtcPersona()
const unused = REMOVED_TOOL_NAMES.filter(name => !ptcPersona.includes(name) && !patch.includes(name))
check('every gated tool name still appears in ptc\'s composition', unused.length === 0)
check('the Team tools are not gated', TEAM_TOOL_NAMES.every(name => !DISABLED_ROWS.includes(`tool-${name}`)))

const { repo, file } = standardSource()
const args = {
  plugins: standardPlugins(readFileSync(file, 'utf8')),
  persona,
  sourceText: readFileSync(file, 'utf8'),
  sourceFile: file,
  repo,
}
check('regenerating reproduces the file byte for byte', render(args) === patch)

const failed = checks.filter(ok => !ok).length
process.stdout.write(`\n${checks.length - failed} passed, ${failed} failed\n`)
assert.equal(failed, 0, `${failed} check(s) failed`)
