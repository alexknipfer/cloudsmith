# lisaknipfer-agent

An [eve](https://eve.dev) coding agent that runs as a Discord bot. A person types a feature
request in Discord with `/build`; the agent clones `alexknipfer/lisaknipfer.com` into a
disposable [Vercel Sandbox](https://vercel.com/docs/vercel-sandbox), implements the feature on a
branch off `develop`, runs the repo's checks, opens a **draft** pull request, and replies with
the link.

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
  channels/discord.ts    owner-only /build slash command, commands and button answers
  extensions/code.ts     mounts eve/extensions/code
  extensions/git.ts      mounts eve/extensions/git with Connect-brokered GitHub access
  lib/github.ts          Connect connector UID and the firewall credential broker
package.json             eve 1.32.0, ai, zod, @vercel/connect
```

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
