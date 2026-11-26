/**
 * dsh-zcode-ptc-team — the package's content is its `dsh.bundle.patch` document.
 *
 * The preset this bundle contributes is generated into `cordis.patch.yml`; this
 * module exports no runtime API, the same way the shipped
 * `@deepseek-ai/dsh-experimental-agent-team-profile` exports none. The one plugin
 * the preset mounts is `./brief`.
 *
 * What the generated preset changes relative to `dsh-zcode-ptc`:
 *
 * - Six delegation tool rows are gated off, so `spawn_teammate` is the only way to
 *   hand work to another agent.
 * - The persona's `# Delegation` body is replaced, because the shipped one describes
 *   the four removed tools and would otherwise be the longest statement in the
 *   prompt about a capability this composition does not have.
 * - One section is added for what a teammate's brief must carry, which no other
 *   section states.
 *
 * What it keeps from `dsh-zcode-ptc`: the PTC presentation row and its
 * calling-convention section, and the `zcode-ptc:team` section. That section states
 * that the roster starts with only the Lead and that `spawn_teammate` creates the
 * rest, gated on the `agentTeams` service — the formation rule the replaced persona
 * body points at instead of restating.
 * @module dsh-zcode-ptc-team
 */

export {}
