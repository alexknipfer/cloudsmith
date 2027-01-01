# eve Agent App

This project uses the eve framework. cloudsmith is a coding agent built on `eve/extensions/code` and `eve/extensions/git` that turns a Discord slash command from the owner into a draft pull request. It is not tied to one repo: `agent/lib/projects.ts` holds the project table, which is the single source of truth for the Discord picker, the repo allowlist enforced by `authorize` in `agent/extensions/git.ts`, and the `repository` auth attribute the session carries. Add a project there, not in the prompt. Read `node_modules/eve/docs/code-extension.mdx` before changing `agent/extensions/`, `agent/sandbox.ts`, or `agent/lib/github.ts`, and `node_modules/eve/docs/channels/discord/reference.mdx` before changing `agent/channels/discord.ts`.

For a content-only change to the root agent's identity, purpose, tone, or response guidelines, edit its existing authored instructions. Fresh projects use `agent/instructions.md`; a project may instead use `agent/instructions.ts` or files under `agent/instructions/`. You do not need to read the framework docs for a content-only instructions change. A fresh project already has its selected model in `agent/agent.ts`; preserve that file unless the user asks to change the model.

## TypeScript Conventions

Reference `docs/typescript-conventions.md` for detailed TypeScript conventions.

## Prefer an existing integration

When a task names an external product or service, search the registry before implementing its integration. For a generic capability, author a tool instead.

```sh
eve registry search <query> --json
eve registry view <item>
```

Prefer items whose `implementation` is `native`; use Chat SDK adapters when no native channel fits. `registry view` links the item's documentation.

Install without driving interactive prompts:

```sh
eve add <item> --non-interactive
```

Exit code 0 means setup completed, 1 failed, and 2 needs an answer or a prerequisite. On exit 2, run the `next.command` from the final NDJSON event. For a non-secret question, replace its `<JSON value>` answer placeholder with the answer you collected; string values need JSON quotes. Never pass a secret in `--answer`. See `docs/install-integrations.mdx` for setup prerequisites.
