#!/usr/bin/env node
/**
 * verify-mount.mjs — does a real dsh boot ACCEPT this bundle, ACTIVATE the preset,
 * and actually offer the Agent Team tools instead of the subagent ones?
 *
 * The brief section moved to `dsh-agent-team-tools`, so this bundle mounts no prompt
 * row of its own; what it contributes is the composition. Checking the composition is
 * necessary and not sufficient: the gate can be right while the composition is wrong.
 * Four failure modes are invisible to it —
 *
 *   1. the six gated rows are still mounted, because `disabled: true` landed at the
 *      wrong indent or on a row id the preset does not have;
 *   2. the gates took the provider rows with them, so `spawn_teammate` resolves but
 *      has no `spawn` driver behind it;
 *   3. `tool-agent-team` never mounted, because the Team bundle was not selected by
 *      the profile this preset is installed into;
 *   4. the persona still describes the four removed tools.
 *
 * The home is BUILT HERE, not borrowed: it starts empty, gets this package and the
 * Team profile laid into its own `node_modules`, and lives under `scripts/.verify-home`.
 * Nothing is read from an installed profile and nothing is written outside this
 * directory, so a run cannot mutate the user's `desktop` profile.
 *
 * What it proves:
 *   1. the bundle installs and the composed tree carries this preset's row, its brief
 *      row, and all six gates;
 *   2. the preset is in the live roster and activated without diagnostics;
 *   3. an Agent under it is offered `run_code` alone, and the SDK map behind that
 *      view declares the Team tools and none of the four subagent tools;
 *   4. the persona carries the replacement delegation body and not the shipped one.
 */

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  assertDetached,
  bootProfile,
  copyTree,
  discoverInstallAnchor,
  loadLauncher,
  presetList,
  readPresetLive,
} from '../../dsh-zcode/scripts/lib/real-channel.mjs'

import { DELEGATION_FILE, DISABLED_ROWS, PRESET, PRESET_PATH, REMOVED_TOOL_NAMES, TEAM_TOOL_NAMES } from './make-preset.mjs'

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
const HOME = join(ROOT, 'scripts', '.verify-home')

/** The Team bundle, which supplies `agentTeams` and the tool row behind it. */
const TEAM_BUNDLE = '@deepseek-ai/dsh-experimental-agent-team-profile'

const passed = []
const failures = []

/**
 * Record one check.
 * @param {string} label what was asserted
 * @param {boolean} ok whether it held
 * @param {string} [detail] evidence shown on failure
 */
function check(label, ok, detail) {
  if (ok) {
    passed.push(label)
    process.stdout.write(`PASS ${label}\n`)
  } else {
    const line = `FAIL ${label}${detail === undefined ? '' : ` — ${detail}`}`
    failures.push(line)
    process.stdout.write(`${line}\n`)
  }
}

/**
 * Read the tool names out of the `interface ToolArgsMap` block in the assembled prompt.
 *
 * That block is the SDK declaration section: one member per tool the model can reach
 * through `tools.<name>`. Parsing it is reading the artifact the model receives,
 * which is stronger evidence than asking a service what it would have offered.
 *
 * A tool WITH parameters renders as `name: {`; a tool WITHOUT any renders as
 * `name: JsonValue;`. Matching only the first form silently drops every zero-argument
 * tool from the roster — `list_agents` was reported missing for exactly that reason,
 * while `send_message` next to it parsed fine. Both forms are therefore accepted,
 * and the index-signature line `[K in ToolName]:` is excluded by requiring the member
 * to start with a lowercase identifier.
 * @param text - the concatenated section text.
 * @returns the declared tool names, or an empty list when the block is absent.
 */
function declaredToolNames(text) {
  const start = text.indexOf('interface ToolArgsMap {')
  if (start === -1) return []
  const rest = text.slice(start)
  return [...rest.matchAll(/^ {2}([a-z_][a-z0-9_]*): /gm)].map(match => match[1])
}

/**
 * Lay this package into a profile directory's own `node_modules`.
 *
 * `node_modules` is excluded on purpose: it is a junction to a dependency store, and
 * recursing into it would copy the whole installation.
 * @param dir - the profile directory.
 * @returns the installed package directory.
 */
function installInto(dir) {
  const target = join(dir, 'node_modules', 'dsh-zcode-ptc-team')
  rmSync(target, { recursive: true, force: true })
  // `cordis.patch.yml` is part of the installed package: `package.json`'s
  // `dsh.bundle.patch` points at it, so a copy without it is not the package a real
  // install would produce.
  for (const entry of ['package.json', 'src', 'text', 'cordis.patch.yml']) {
    copyTree(join(ROOT, entry), join(target, entry))
  }
  return target
}

async function main() {
  rmSync(HOME, { recursive: true, force: true })
  const dir = join(HOME, 'profiles', 'web')
  mkdirSync(dir, { recursive: true })

  const anchor = discoverInstallAnchor()
  const launcher = await loadLauncher(anchor)

  writeFileSync(join(dir, 'package.json'), `${JSON.stringify({
    name: 'dsh-profile-web',
    private: true,
    dependencies: { 'dsh-zcode-ptc-team': `file:${ROOT}` },
    dsh: {
      profile: {
        // `dsh-zcode-ptc` and `dsh-zcode` are selected too: their rows are what this
        // preset greps for, and their generators are what produced this patch.
        bundles: ['@deepseek-ai/dsh-base', '@deepseek-ai/dsh-web-app', 'dsh-zcode-mode', 'dsh-zcode-ptc', 'dsh-zcode-ptc-team', TEAM_BUNDLE],
      },
    },
  }, null, 2)}\n`)
  writeFileSync(join(dir, 'cordis.yml'), '[]\n')
  writeFileSync(join(dir, 'cordis.patch.yml'), '[]\n')
  writeFileSync(join(dir, 'pnpm-workspace.yaml'), 'packages:\n  - .\n\nnodeLinker: hoisted\nautoInstallPeers: false\n')

  // The sibling bundles must be laid in as PACKAGES: this preset names their rows by
  // package specifier (`dsh-zcode-mode/situation`, `dsh-zcode-ptc/lead`), and ESM
  // resolution ignores `NODE_PATH`, so a link anywhere else does not help — the row
  // stays pending and the only symptom is `never started`.
  //
  // Copied, not symlinked: a Windows symlink needs a privilege this runner does not
  // have (EPERM), while a copy needs none. Only the entries a package needs are
  // copied — `node_modules` is a junction to the shared dependency store and
  // recursing into it would clone the whole install.
  for (const [name, from] of [
    ['dsh-zcode-mode', 'dsh-zcode'],
    ['dsh-zcode', 'dsh-zcode'],
    ['dsh-zcode-ptc', 'dsh-zcode-ptc'],
  ]) {
    const link = join(dir, 'node_modules', name)
    rmSync(link, { recursive: true, force: true })
    for (const entry of ['package.json', 'src', 'text', 'cordis.patch.yml']) {
      const source = join(resolve(ROOT, '..', from), entry)
      if (existsSync(source)) copyTree(source, join(link, entry))
    }
  }

  // The gates are only in the patch; a row whose `disabled:` landed at the wrong
  // indent parses as a sibling of the row instead of a member of it, and the boot
  // then mounts the tool anyway.
  const patch = readFileSync(PRESET_PATH, 'utf8')
  const ungated = DISABLED_ROWS.filter((id) => {
    const row = patch.match(new RegExp(`^ {14}- id: ${id}\n {16}name: [^\n]*\n( {16}disabled: true\n)`, 'm'))
    return row === null
  })
  check(`all ${DISABLED_ROWS.length} delegation rows carry a disabled gate`, ungated.length === 0,
    `ungated: ${ungated.join(', ')}`)

  const target = installInto(dir)
  check('the bundle is laid into the profile as an installed package',
    existsSync(join(target, 'cordis.patch.yml')), join(target, 'cordis.patch.yml'))
  // The generated patch is replayed as the profile layer, which is the composition
  // the boot reads — the same layer a `dsh plugin` install would apply.
  //
  // Appended to it: the PTC runtime implementation. Nothing in the base or web-app
  // bundle provides `ptcRuntime`, and the PTC executor row injects it — without this
  // row the executor stays pending, the scope silently keeps the deployment's native
  // executor, and the only symptom is a native tool list where `run_code` was
  // expected. The real `web` profile mounts the same package as row `ptc-runtime`.
  writeFileSync(join(dir, 'cordis.patch.yml'), [
    readFileSync(PRESET_PATH, 'utf8').replace(/\s+$/, ''),
    '- id: ptc-runtime',
    "  name: '@deepseek-ai/dsh-ptc-runtime-node'",
    '',
  ].join('\n'))
  // The install above is a COPY; a future change that restored a hard link would
  // otherwise silently write into this checkout.
  assertDetached(join(target, 'cordis.patch.yml'), join(ROOT, 'cordis.patch.yml'))

  const { ctx } = await bootProfile({ launcher, dir, home: HOME, anchor, cwd: ROOT })

  const presets = await presetList(ctx)
  const row = presets.find(entry => entry.id === PRESET.id)
  check(`the preset "${PRESET.id}" is in the live roster`, row !== undefined,
    `roster: ${presets.map(entry => entry.id).join(', ')}`)
  check('the preset activated without diagnostics', row?.broken === undefined, row?.broken)

  const live = await readPresetLive(ctx, PRESET.id)
  // `offeredTools` is the assembly, i.e. what the model is handed; `live.tools` is
  // `tools.schemas()`, the raw registry projection, which since 0.2.2 never contains
  // the transport because it lives on the selected executor rather than in the
  // registry.
  check('an Agent under this preset is offered run_code alone',
    live.offeredTools.length === 1 && live.offeredTools[0] === 'run_code',
    `offered: ${live.offeredTools.join(', ')} / registered: ${live.tools.join(', ')}`)

  // The visible tool view is `run_code` alone, so `schemas()` cannot show the
  // roster and the model-visible declaration block is where the gates become
  // observable — it is also exactly what the model reads, which is the fact that
  // matters. `ctx.get('tools').get(name)` cannot be used: it resolves against the
  // same collapsed view.
  const declared = declaredToolNames(live.assembly.text)
  const missing = TEAM_TOOL_NAMES.filter(name => !declared.includes(name))
  check('the prompt declares every Team tool', missing.length === 0,
    `missing: ${missing.join(', ')} — declared: ${declared.join(', ')}`)
  const leaked = REMOVED_TOOL_NAMES.filter(name => declared.includes(name))
  check('none of the gated tools is declared', leaked.length === 0,
    `still declared: ${leaked.join(', ')}`)

  const sectionNames = live.assembly.sections.map(section => section.name)
  // The brief section now arrives with `dsh-agent-team-tools`, which this verify
  // profile does not install; what this bundle must not do is bring its own copy.
  check('no Team prompt section is mounted by this bundle',
    !sectionNames.some(name => name.endsWith(':brief')), `sections: ${sectionNames.join(', ')}`)
  check('the PTC calling-convention section is still there',
    sectionNames.some(name => name.includes('ptc')), `sections: ${sectionNames.join(', ')}`)

  const body = readFileSync(DELEGATION_FILE, 'utf8').replace(/\s+$/, '')
  check('the persona carries the replacement delegation body',
    live.persona !== undefined && live.persona.includes(body.slice(0, 200)),
    'the first 200 characters of text/persona-delegation.md were not found in the assembled persona')
  check('the persona no longer describes the four removed tools',
    live.persona !== undefined && !live.persona.includes('Two named subagents are available'),
    'the shipped `# Delegation` body is still present')

  try { rmSync(HOME, { recursive: true, force: true }) } catch { /* best effort */ }
  process.stdout.write(`\n${passed.length} passed, ${failures.length} failed\n`)
  // The booted composition leaves a listening web server and its workers behind, so
  // the checks finishing is not the process finishing: without an explicit exit this
  // gate prints its verdict and then hangs, which every runner reports as a timeout.
  process.exit(failures.length === 0 ? 0 : 1)
}

await main()
