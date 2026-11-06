/**
 * dsh-zcode-ptc-team — the brief-writing half of delegation, for a preset that has
 * no other way to delegate.
 *
 * `dsh-zcode-ptc` mounts six delegation tool rows, so the zcode persona's
 * `# Delegation` section spends eight paragraphs on `subagent_explore` /
 * `subagent_general` routing and on how to write a brief for a generic child. This
 * bundle gates those rows off, so the generated persona replaces that section with
 * the two sentences in `text/persona-delegation.md`.
 *
 * That leaves one real gap. `zcode-ptc`'s own `zcode-ptc:team` section states the
 * roster rule and the three calls, but it does not say what a teammate's `prompt`
 * has to contain — and a teammate is created with no history from this
 * conversation, so an underspecified prompt fails differently from an
 * underspecified `subagent` brief: the child cannot see the work, and the Lead
 * cannot correct it until the task comes back wrong.
 *
 * So this module owns exactly that: what the brief must carry. Everything about
 * forming the roster stays in the section that already states it, and the persona
 * body points at both instead of restating either.
 *
 * @module dsh-zcode-ptc-team/brief
 */

export const name = 'zcode-ptc-team-brief'

/** Section name; unique within the preset's layer. */
export const SECTION_NAME = 'zcode-ptc-team:brief'

/**
 * Placement: after `zcode-ptc:team` (-400) and before the persona (0).
 *
 * It reads as a continuation of the formation section — roster rule first, brief
 * second — and both have to arrive before the persona, which now points at them.
 */
export const SECTION_ORDER = -390

/**
 * What a teammate's `prompt` must carry, and how to steer one afterwards.
 *
 * Deliberately does not repeat the roster rule or the call list: those are
 * `zcode-ptc:team`'s subject, and a second copy would be a second thing to keep
 * true.
 */
export const SECTION_TEXT = `Briefing a teammate: a \`fresh\` teammate starts with no history from this conversation, so its \`prompt\` is the entire specification. Four parts are not optional.

1. The goal and the exact paths, stated concretely enough that the teammate never has to guess which file or which behavior you mean.
2. The acceptance condition — what has to be true for the result to be usable.
3. The constraints. A teammate inherits your tool set, so it can write, run commands, and take network actions unless you say otherwise. Name anything it must not touch or must not do; a constraint you leave out does not exist for the teammate.
4. The reporting cadence — tell it to message you the moment it finds something that changes what you should do next, instead of saving it for the final summary.

Add its write scope. The team shares one working directory and one filesystem, so edits are visible to everyone the instant they land, and two members editing one file interleave silently instead of conflicting loudly. Give disjoint scopes, record them on its shared task, and use \`blocked_by\` when one piece must land before another starts.

Delegation stays two-way while the teammate runs. When you learn something that changes what it should do — a path moved, an assumption disproved, a constraint added — \`send_message\` it immediately rather than waiting for its result; a teammate working from a premise you know is stale wastes the run. A mid-task message is not a result and does not end the sender's turn.

Route by what a teammate already knows, not by task label. A teammate keeps its whole session, and \`send_message\` resumes that session after it goes idle, so a follow-up to the one that already read the code beats a fresh member that has to read it again.`

/**
 * Register the brief section for the mounting context's scope.
 *
 * Renders only where the Team runtime is mounted. The gate reads the `agentTeams`
 * service rather than `tools.get('spawn_teammate', scope)`: `tools.get` resolves
 * against the scope's visible view, PTC collapses that view to `run_code` alone, so
 * a tool-visibility gate would be permanently false in the mode this bundle
 * provides.
 * @param ctx - the plugin context; its scope decides which presets are affected.
 */
export function apply(ctx) {
  ctx.inject(['systemPrompt'], (scope) => {
    scope.effect(() => scope.systemPrompt.section({
      name: SECTION_NAME,
      order: SECTION_ORDER,
      interpolate: false,
      text: () => scope.get('agentTeams') === undefined ? '' : SECTION_TEXT,
    }), 'zcode-ptc-team: state what a teammate brief must carry')
  })
}
