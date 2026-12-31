# coding-agent

An [eve](https://eve.dev) coding agent that runs as a Discord bot. A person types a feature
request in Discord with `/build`; the agent clones the requested project into a disposable
[Vercel Sandbox](https://vercel.com/docs/vercel-sandbox), implements the feature on a branch off
that repo's default branch, runs the repo's checks, opens a **draft** pull request, and replies
with the link.

It works across several repos, not one: `agent/lib/projects.ts` lists the projects it may build,
and it refuses anything outside that list.

- Slash command only. No Gateway relay, no Message Content intent, no DMs or mentions.
- Only the account in `DISCORD_OWNER_ID` can drive the agent.
- Discord credentials come from a [Vercel Connect](https://vercel.com/connect/discord) connector,
  so no bot token or public key lives in the environment.
- GitHub access comes from a GitHub App minted through Vercel Connect; the sandbox only ever holds
  a placeholder token.

Read [SETUP.md](./SETUP.md) for everything a human has to do before this works.

## Layout

```txt
agent/
  agent.ts               model and reasoning
  instructions.md        identity, repository, workflow, rules
  sandbox.ts             Vercel Sandbox with gh and git tooling
  channels/discord.ts    owner-only /build, optional project picker, commands and button answers
  extensions/code.ts     mounts eve/extensions/code
  extensions/git.ts      mounts eve/extensions/git with Connect-brokered GitHub access
  lib/github.ts          Connect connector UID and the firewall credential broker
  lib/projects.ts        the projects it may build and push to; the repo allowlist
package.json             eve 1.32.0, ai, zod, @vercel/connect
```

Adding a project is one entry in `agent/lib/projects.ts` plus a matching slash-command choice. The
repo allowlist, the Discord picker, and the session's `repository` attribute all read from that
table, so there is no second place to keep in sync. Everything repo-specific — base branch,
package manager, verification commands — is read from the repo itself: the clone supplies the
default branch, and `eve/extensions/code` loads that repo's `AGENTS.md` into the conversation.

The coding capabilities come from eve's built-in [code extension](https://eve.dev/docs/code-extension);
the git extension adds `git__gh` and the `git__pr` skill.

## Local development

Requires Node.js 26 and pnpm. See [SETUP.md](./SETUP.md) for credentials.

```bash
pnpm install
pnpm typecheck
pnpm dev
```

`pnpm dev` serves the agent at `http://localhost:3000`, including the Discord route at
`/eve/v1/discord`. Discord can't reach a local port, so the slash command only works from a
public deployment.
