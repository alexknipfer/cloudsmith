# cloudsmith

An [eve](https://eve.dev) coding agent that runs as a Discord bot. A person types a feature
request in Discord with `/build`; the agent clones the requested project into a disposable
[Vercel Sandbox](https://vercel.com/docs/vercel-sandbox), implements the feature on a branch off
that repo's default branch, runs the repo's checks, opens a **draft** pull request, and replies
with the link.

It works across several repos, not one: `agent/lib/projects.ts` lists the projects it may build,
and it refuses anything outside that list.

- Slash command only. No Gateway relay, no Message Content intent, no DMs or mentions.
- Anyone who can run the slash command can drive the agent; the repo allowlist is what stays closed.
- Discord credentials come from a [Vercel Connect](https://vercel.com/connect/discord) connector,
  so no bot token or public key lives in the environment.
- GitHub access comes from a GitHub App minted through Vercel Connect; the sandbox only ever holds
  a placeholder token.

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
