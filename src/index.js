/**
 * dsh-zcode-ptc-team — the package's content is its `dsh.bundle.patch` document.
 *
 * The preset this bundle contributes is generated into `cordis.patch.yml`; this
 * module exports no runtime API, the same way the shipped
 * `@deepseek-ai/dsh-experimental-agent-team-profile` exports none. The preset mounts
 * no plugin from this package: its Team prompt text comes from `dsh-agent-team-tools`,
 * which serves the presets named in that row's `activePresets`.
 *
 * What the generated preset changes relative to `dsh-zcode-ptc`:
 *
 * - Six delegation tool rows are gated off, so `spawn_teammate` is the only way to
 *   hand work to another agent.
 * - The persona's `# Delegation` body is replaced, because the shipped one describes
 *   the four removed tools and would otherwise be the longest statement in the
 *   prompt about a capability this composition does not have.
 *
 * What it keeps from `dsh-zcode-ptc`: the PTC presentation row and its
 * calling-convention section.
 *
 * What it does not contribute: prompt text. `team:formation` and `team:brief` come
 * from `dsh-agent-team-tools`, which serves the presets named in its `activePresets`;
 * the formation rule the replaced persona body points at is that row's, not a second
 * copy here.
 * @module dsh-zcode-ptc-team
 */

export {}
