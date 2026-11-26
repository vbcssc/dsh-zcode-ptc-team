#!/usr/bin/env node
/**
 * make-preset.mjs — the ONLY writer of `dsh-zcode-ptc-team/cordis.patch.yml`.
 *
 * This bundle is `dsh-zcode-ptc` with two changes:
 *
 *   1. The four delegation tool rows and the two named subagent rows are gated off,
 *      so `spawn_teammate` is the only way to hand work to another agent.
 *   2. The persona's `# Delegation` body is replaced with `text/persona-delegation.md`,
 *      because the shipped paragraph describes a `subagent_explore` /
 *      `subagent_general` pair this composition does not mount and names
 *      `subagent` / `subagent_fork` as callable tools.
 *
 * Everything else is inherited by REUSING `dsh-zcode-ptc`'s render, which in turn
 * reuses `dsh-zcode`'s. Their assertions therefore still run against this bundle's
 * input — the persona substitution confined to `prefix:`, the shell gates confined
 * to the two `disabled:` lines, the loader-tag count, the top-level id set — instead
 * of being restated a third time.
 *
 * ## Why the rows are gated rather than deleted
 *
 * `disabled: true` is the gate form `dsh-zcode` already uses for `tool-schedule`, and
 * it keeps the row present. Deleting rows instead would make this child list diverge
 * from standard's in a way the id-set assertion cannot distinguish from upstream
 * drift, so a dsh release that renames or adds a delegation row would leave a stale
 * list behind while the generator kept reporting success.
 *
 * ## Why the gates are applied after rendering
 *
 * The two named subagent rows do not exist in standard's child list: `dsh-zcode`
 * inserts them while rendering. A pre-render gate would have to reproduce that
 * insertion order and then hand the result back to the render that inserts them
 * again. Gating the rendered text instead is safe because it is proven confined —
 * every row is located by its `id:`/`name:` pair at indent 14, and removing the
 * added lines must reproduce the ungated render byte for byte.
 *
 * ## What the gates must not touch
 *
 * The provider rows (`subagent-spawn-in-process`, `subagent-fork-in-process`) stay.
 * They register the `spawn` / `fork` drivers, and `tool-agent-team` is configured
 * with `freshProvider: spawn` / `forkProvider: fork`, so `spawn_teammate` would fail
 * at call time if the drivers went with the tools. In the base bundle the tools and
 * the drivers are separate rows; only tools are gated here.
 *
 * ## What this bundle does not mount
 *
 * The Team runtime itself. `agent-team` / `tool-agent-team` / `ui-agent-team` come
 * from `@deepseek-ai/dsh-experimental-agent-team-profile`, which the profile selects
 * as a bundle. Restating them here would register a second `agentTeams` service in
 * any profile that already selects that bundle. `src/index.js` gates its prompt
 * section on the service, so a profile without the runtime states that no delegation
 * mechanism is mounted rather than promising one.
 */

import { readFileSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

import {
  PRESET as PTC_PRESET,
  composePersona as composePtcPersona,
  render as renderPtc,
} from '../../dsh-zcode-ptc/scripts/make-preset.mjs'
import { standardPlugins, standardSource } from '../../dsh-zcode/scripts/make-preset.mjs'

export const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..')
export const PRESET_PATH = join(ROOT, 'cordis.patch.yml')
/** The Team delegation body that replaces the persona's shipped one. */
export const DELEGATION_FILE = join(ROOT, 'text', 'persona-delegation.md')

/** Preset identity this bundle contributes. */
export const PRESET = {
  rowId: 'preset-zcode-ptc-team',
  id: 'zcode-ptc-team',
  order: PTC_PRESET.order,
  name: 'ZCode PTC Team 模式',
  description: 'ZCode PTC 呈现 + 只有一条委派通道：subagent 系列工具在本 preset 里全部关闭，分派工作只能用 Agent Team 的 spawn_teammate；不改动 Harness 源码。',
}

/**
 * Delegation tool rows this mode gates off.
 *
 * `tool-subagent-control` and `tool-subagent-list-agents` are included because the
 * Team tool row registers `send_message`, `interrupt_agent`, and `list_agents` too:
 * leaving the shipped pair mounted would register those names twice, and the second
 * registration throws at load.
 */
export const DISABLED_ROWS = [
  'tool-subagent-control',
  'tool-subagent-list-agents',
  'tool-subagent',
  'tool-subagent-fork',
  'tool-subagent-zcode-explore',
  'tool-subagent-zcode-general',
]

/**
 * The tool names the gated rows registered that no other row replaces.
 *
 * These must be absent from the model-visible declaration block. Verification
 * asserts their absence by name rather than trusting row ids, so a row that starts
 * registering a different tool fails a match instead of silently changing the roster.
 */
export const REMOVED_TOOL_NAMES = [
  'subagent',
  'subagent_fork',
  'subagent_explore',
  'subagent_general',
]

/**
 * The tool names two gated rows also registered, and that `tool-agent-team` supplies.
 *
 * `tool-subagent-control` registered `send_message` / `interrupt_agent` and
 * `tool-subagent-list-agents` registered `list_agents`; the Team row registers all
 * three itself, which is why those rows are gated rather than left mounted — the
 * second registration of a name throws. They must be present exactly once, so
 * verification checks presence, not absence.
 */
export const TEAM_TOOL_NAMES = [
  'spawn_teammate',
  'send_message',
  'list_agents',
  'wait_agent',
  'interrupt_agent',
]

/** The persona heading whose body {@link DELEGATION_FILE} replaces, and its successor. */
export const DELEGATION_HEADING = '# Delegation'
const NEXT_HEADING = '# Git'

/**
 * Start of the policy paragraph that closes the shipped `# Delegation` section.
 *
 * It is not about delegation — it is the global rule for hard-to-reverse and
 * outward-facing actions — but upstream places it under that heading. Replacing the
 * whole body would delete it, and nothing else in the prompt re-states it: the
 * `# Git` section that follows covers only commit/push authorization. So the
 * replacement body owns the text *before* this anchor and this paragraph survives
 * verbatim.
 */
const APPROVAL_ANCHOR = 'For actions that are hard to reverse'

/**
 * Column the delegation group's rows start at, and the column their `disabled:` line
 * must start at — one level deeper, as siblings of `id:`/`name:` inside the row map.
 */
const ROW_INDENT = 14
const GATE_INDENT = 16

/**
 * Replace the persona's `# Delegation` body, keeping the policy paragraph that closes it.
 *
 * The section is delimited by its own heading and the next one rather than by line
 * count, so a change to the shipped section surfaces as a failed match instead of a
 * silently truncated persona. The heading stays and the replacement owns only the
 * text before {@link APPROVAL_ANCHOR}; everything from that anchor to the next
 * heading is carried through untouched, because it is a global approval rule that
 * upstream happens to place under this heading and nothing else in the prompt
 * restates it.
 * @param persona - the complete persona text.
 * @param body - the replacement body, without the heading.
 * @returns the persona with the delegation prose replaced and the policy paragraph kept.
 * @throws when either heading is missing or out of order, {@link APPROVAL_ANCHOR} is
 *   missing, the body is empty, or the body repeats the heading.
 */
export function replaceDelegationSection(persona, body) {
  const replacement = body.replace(/\s+$/, '')
  if (replacement.trim().length === 0) throw new Error('text/persona-delegation.md is empty')
  if (replacement.startsWith(`${DELEGATION_HEADING}\n`) || replacement === DELEGATION_HEADING) {
    throw new Error(`text/persona-delegation.md must not repeat the "${DELEGATION_HEADING}" heading`)
  }
  if (replacement.includes(APPROVAL_ANCHOR)) {
    throw new Error('text/persona-delegation.md must not restate the approval paragraph; it is carried through')
  }
  const start = persona.indexOf(`${DELEGATION_HEADING}\n`)
  if (start === -1) throw new Error(`persona has no "${DELEGATION_HEADING}" heading`)
  const end = persona.indexOf(`${NEXT_HEADING}\n`, start)
  if (end === -1) throw new Error(`persona has no "${NEXT_HEADING}" heading after "${DELEGATION_HEADING}"`)

  const original = persona.slice(start, end)
  const heading = original.slice(0, original.indexOf('\n\n') + 2)
  // The retained tail starts at the anchor, so the paragraph and its trailing
  // blank line survive byte for byte. A missing anchor means upstream moved the
  // paragraph out of this section, and silently replacing it would then be safe —
  // but silently *keeping* a delegation paragraph would not, so fail instead of
  // guessing which happened.
  const tailAt = original.indexOf(APPROVAL_ANCHOR)
  if (tailAt === -1) {
    throw new Error(`"${APPROVAL_ANCHOR}" not found inside the "${DELEGATION_HEADING}" section; `
      + 'the shipped persona changed layout and the retained tail must be re-derived, not assumed')
  }
  const tail = original.slice(tailAt)
  const swapped = `${heading}${replacement}\n\n${tail}`
  const next = `${persona.slice(0, start)}${swapped}${persona.slice(end)}`
  // Fold back: restoring the original section must recover the input exactly.
  if (next.replace(swapped, original) !== persona) {
    throw new Error('delegation replacement touched bytes outside the section body')
  }
  return next
}

/** Compose the persona this preset ships: ptc's persona, Team delegation body. */
export function composePersona() {
  return replaceDelegationSection(composePtcPersona(), readFileSync(DELEGATION_FILE, 'utf8'))
}

/**
 * Re-stamp ptc's rendered patch with this bundle's preset identity.
 *
 * Line-anchored so a ptc layout change fails loudly instead of leaving two presets
 * sharing one `id`, which would make one of them unselectable.
 * @param text - ptc's rendered patch.
 * @returns the same patch under this bundle's identity.
 * @throws when any identity line is not found verbatim.
 */
export function renamePreset(text) {
  const substitutions = [
    [`    - id: ${PTC_PRESET.rowId}\n`, `    - id: ${PRESET.rowId}\n`],
    [`        id: ${PTC_PRESET.id}\n`, `        id: ${PRESET.id}\n`],
    [`        name: '${PTC_PRESET.name}'\n`, `        name: '${PRESET.name}'\n`],
    [`        description: '${PTC_PRESET.description}'\n`, `        description: '${PRESET.description}'\n`],
  ]
  let out = text
  for (const [from, to] of substitutions) {
    if (!out.includes(from)) {
      throw new Error(`preset identity line not found in ptc render output: ${JSON.stringify(from)}`)
    }
    out = out.replace(from, to)
  }
  return out
}

/**
 * Add `disabled: true` to each row in {@link DISABLED_ROWS}.
 *
 * Rows are located by their `id:`/`name:` pair at indent 14, the depth the delegation
 * group's `config:` uses. The result is folded back by removing every added line, and
 * the folded text must equal the input — that is the whole proof that gating reached
 * nothing outside these rows.
 * @param text - the rendered patch, already carrying the named subagent rows.
 * @param ids - row ids to gate; defaults to {@link DISABLED_ROWS}.
 * @returns the gated patch and the lines that were added.
 * @throws when a row is missing, ambiguous, or already carries a gate.
 */
export function disableDelegationRows(text, ids = DISABLED_ROWS) {
  let patched = text
  const added = []
  for (const id of ids) {
    const pattern = new RegExp(`^ {${ROW_INDENT}}- id: ${id}\\n {${GATE_INDENT}}name: [^\\n]*\\n`, 'gm')
    const matches = patched.match(pattern)
    if (matches === null) {
      throw new Error(`delegation row \`${id}\` not found at indent 14 in its id/name form`)
    }
    if (matches.length !== 1) {
      throw new Error(`delegation row \`${id}\` appears ${matches.length} times; expected one`)
    }
    const [row] = matches
    const after = patched.slice(patched.indexOf(row) + row.length)
    if (after.startsWith(`${' '.repeat(GATE_INDENT)}disabled:`)) {
      throw new Error(`delegation row \`${id}\` already carries a disabled gate; set it there instead`)
    }
    const line = `${' '.repeat(GATE_INDENT)}disabled: true\n`
    patched = patched.replace(row, `${row}${line}`)
    added.push(line)
  }
  let folded = patched
  for (const line of added) folded = folded.replace(line, '')
  if (folded !== text) throw new Error('delegation gates touched bytes outside the gated rows')
  if (added.length !== ids.length) throw new Error(`expected ${ids.length} gates, added ${added.length}`)
  return { patched, added }
}

/**
 * Add the header lines that say what the gates are for.
 *
 * `dsh-zcode`'s header describes the named subagent rows as inserted and says nothing
 * about them being switched off, which would leave a reader of the generated file
 * believing this preset delegates through `subagent`. Inserted right after the
 * sentence it qualifies, so it cannot float away from its subject.
 * @param text - the rendered patch.
 * @returns the patch with two extra header lines.
 * @throws when the anchor sentence is not found verbatim.
 */
export function annotateHeader(text) {
  const anchor = "# the delegation group, and this bundle's own plugin rows are appended at the end.\n"
  if (!text.includes(anchor)) throw new Error('header anchor sentence not found in render output')
  const note = [
    `# The ${DISABLED_ROWS.length} subagent tool rows are then disabled (see DISABLED_ROWS):`,
    '# `spawn_teammate` is the only delegation path this preset leaves open.',
  ].join('\n')
  return text.replace(`${anchor}#\n`, `${anchor}#\n${note}\n`)
}

/**
 * Append this bundle's own plugin row after the last row `dsh-zcode-ptc` appends.
 *
 * `ptc`'s render fixes its own row group, so this row cannot be passed in. It is
 * inserted directly after the `zcode-ptc-team` row, which keeps the three PTC rows
 * together and puts the brief section's row last in the preset's plugin list — the
 * order sections register in does not matter, since each declares its own `order`.
 * @param text - the rendered patch.
 * @returns the patch with one more indent-10 row.
 * @throws when the anchor row is not found verbatim.
 */
export function appendBriefRow(text) {
  const anchor = [
    "          - id: zcode-ptc-team",
    "            name: 'dsh-zcode-ptc/team'",
    '',
  ].join('\n')
  if (!text.includes(anchor)) throw new Error('anchor row `zcode-ptc-team` not found in render output')
  const row = [
    '          - id: zcode-ptc-team-brief',
    "            name: 'dsh-zcode-ptc-team/brief'",
    '',
  ].join('\n')
  return text.replace(anchor, `${anchor}${row}`)
}

/**
 * Render the bundle patch.
 * @param args - the derived child list, persona, source text, and its location.
 * @returns the complete patch file text.
 */
export function render(args) {
  const { patched } = disableDelegationRows(renderPtc(args))
  return annotateHeader(renamePreset(appendBriefRow(patched)))
}

const isMain = process.argv[1] !== undefined && resolve(process.argv[1]) === resolve(import.meta.filename)
if (isMain) {
  const { repo, file } = standardSource()
  const sourceText = readFileSync(file, 'utf8')
  const args = { plugins: standardPlugins(sourceText), persona: composePersona(), sourceText, sourceFile: file, repo }
  const out = render(args)
  writeFileSync(PRESET_PATH, out)
  if (render(args) !== out) process.stdout.write('WARNING: generator is not byte-idempotent\n')
  process.stdout.write(`wrote cordis.patch.yml (${out.length} chars) from ${file}\n`)
}
