# Setup

Everything a human has to do before `/build` works. Steps 1–7 are prerequisites, 8–11 turn it
on, 12 is the first real test.

Items marked **UNVERIFIED** were written from Vercel/eve documentation but not executed here —
expect to check the exact prompt or flag name when you run them.

---

## 0. What this thing does

A Discord slash command, run only by the account in `DISCORD_OWNER_ID`, starts an eve session.
The session gets a disposable Vercel Sandbox, clones the project you named, makes a feature branch
off that repo's default branch, implements the request, runs the repo's own checks, pushes, and
opens a **draft** pull request. It replies in Discord with the PR link.

The projects it can build live in `agent/lib/projects.ts`. Anything not listed there is refused,
and `alexknipfer/lisaknipfer.com` is the one entry today — steps 4–7 below use it as the example.

It cannot merge, cannot push to a default branch, and never sees a real GitHub token:
`git__gh` leases a repository-scoped token at the sandbox firewall, and the sandbox only holds a
placeholder.

---

## 1. Local prerequisites

```bash
node -v     # must be 26.x  (engines field pins "26.x")
pnpm -v     # 12.x
```

Node 26 is pinned in `package.json`. Node 24 or 25 will install but may fail at build.

---

## 2. Install and typecheck

```bash
cd ~/Projects/coding-agent
pnpm install
pnpm typecheck      # must pass before you touch Vercel
```

---

## 3. Link the Vercel project

```bash
npx eve link --non-interactive --project coding-agent
```

This creates (or attaches to) the Vercel project that will host the agent. If it asks for a team,
add `--team <team-id-or-slug>`.

---

## 4. Create the Discord application

In <https://discord.com/developers/applications>:

1. **New Application** → name it (e.g. `coding-agent`).
2. **General Information** → copy **Application ID** and **Public Key**.
3. **Bot** → **Reset Token** → copy the **bot token**. You will not see it again; store it in your
   password manager, because Vercel Connect needs it in the next step.
4. **Installation** → Guild install, scopes `applications.commands` and `bot`. No privileged
   intents are needed (this agent is slash-command only, no Message Content intent).
5. Do **not** set the Interactions Endpoint URL yet — you need the Connect trigger URL from step 6.

---

## 5. Create the Vercel Connect Discord connector

```bash
vercel connect create discord --name coding-agent
```

It prompts for the application id, bot token, and public key from step 4 **UNVERIFIED** (the CLI
flow may differ; the dashboard equivalent is Vercel → Connect → Create Connector → Discord).
The result is a connector UID of `discord/coding-agent`, which is the default in
`agent/channels/discord.ts`. If Connect gives you a different UID, set `DISCORD_CONNECTOR`.

## 6. Attach the connector to the project with a trigger

```bash
vercel connect attach discord/coding-agent \
  --project coding-agent \
  --environment production \
  --triggers \
  --trigger-path /eve/v1/discord
```

The trigger is what makes Discord able to reach the agent: Discord posts interactions to the
Connect intake endpoint, Connect verifies the signature, then forwards the verified event to
`https://<your-production-domain>/eve/v1/discord`. Copy the Connect intake URL from the dashboard
(**Connect → the connector → Triggers**) — that is the URL for the next step.

---

## 7. Point Discord at the trigger, and register the command

Set **General Information → Interactions Endpoint URL** to the Connect trigger URL from step 6.

Then register the slash command. This is the one step that needs the bot token, so do it from your
machine with the token from step 4:

```bash
export DISCORD_APPLICATION_ID=...
export DISCORD_BOT_TOKEN=...

curl -X PUT "https://discord.com/api/v10/applications/$DISCORD_APPLICATION_ID/commands" \
  -H "Authorization: Bot $DISCORD_BOT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '[{"name":"build","description":"Build a feature and open a draft PR","type":1,
    "options":[
      {"name":"request","description":"What should be built?","type":3,"required":true},
      {"name":"project","description":"Which project","type":3,"required":false,
       "choices":[{"name":"Personal site","value":"alexknipfer/lisaknipfer.com"}]}]}]'
```

`type: 1` is a slash command, `type: 3` is a string option. `request` is what the agent works on;
`project` is optional and, with a single project configured, defaults to it — so `/build request:…`
works without a picker. The choice values must be repos listed in `agent/lib/projects.ts`;
`agent/channels/discord.ts` ignores any other value.

`choices` is capped at 25 by Discord, which is the practical ceiling on projects per picker.

Global commands can take up to an hour to appear. Install the bot to your server with the URL from
**Installation** before trying the command.

> Alternative shortcut: `npx eve add channel/discord` runs a guided setup that does steps 4–7 for
> you and registers `/ask`. It may rewrite `agent/channels/discord.ts`; if it does, copy the
> `onCommand` and `onAnswers` hooks back in, because the owner allowlist is the whole point.

---

## 8. Create the GitHub connector (Vercel Connect)

In Vercel → Connect → **Create Connector → GitHub**:

- Create/install a GitHub App on **only** `alexknipfer/lisaknipfer.com`.
- Permissions: **Contents: read & write**, **Pull requests: read & write**. Nothing else.
- CLI equivalent **UNVERIFIED** for this provider: `vercel connect create github --name coding-agent`.

This produces the connector UID `github/coding-agent`, which is the default in
`agent/lib/github.ts`. Set `GITHUB_CONNECTOR` if yours differs.

The repos the agent may push to come from `agent/lib/projects.ts`, not from this step. The
`authorize` hook in `agent/extensions/git.ts` allows a `gh`/`git` call only when the repo appears
in that table, so the App installation and the table are two independent gates and both have to
name the repo.

---

## 9. Set the environment variables in Vercel

Only one is required:

```bash
vercel env add DISCORD_OWNER_ID production     # your Discord user id
```

Optional:

```bash
vercel env add DISCORD_CONNECTOR production    # default discord/coding-agent
vercel env add GITHUB_CONNECTOR production     # default github/coding-agent
vercel env add GITHUB_REPOS production         # comma-separated allowlist override
```

Projects are configured in `agent/lib/projects.ts`, not in the environment. `GITHUB_REPOS` exists
only to allow a repo that should not appear in the Discord picker.

Your Discord user id: Discord → Settings → Advanced → **Developer Mode** on → right-click your own
name → **Copy User ID**. If this is wrong or unset, the bot ignores every command — `isOwner`
returns false and `onCommand` returns `null`.

---

## 10. Protect the default branch

In GitHub → each repo → Settings → Branches, require a pull request before merging on the branch
the agent branches from (`develop` for the site). The agent is instructed never to commit to it,
but instructions are not a security control; branch protection is.

---

## Adding a project

1. Append to `PROJECTS` in `agent/lib/projects.ts`:

   ```ts
   { label: "API", repo: "alexknipfer/some-api" },
   ```

2. Add the matching choice to the registered slash command (edit the command JSON from step 7 and
   `PUT` it again, or edit it in the Developer Portal).
3. Install the GitHub App on the new repo, or leave it off and the `authorize` allowlist will still
   refuse pushes there.
4. Redeploy.

Nothing else is project-specific: the base branch comes from the clone, and the verification
commands come from that repo's own `AGENTS.md` and `package.json`. A repo with no `AGENTS.md` puts
more weight on the model's judgement, so write one if the conventions are not obvious.

---

## 11. Deploy

```bash
npx eve deploy --non-interactive --yes
```

Then verify the service is up:

```bash
curl https://<your-production-domain>/eve/v1/health
```

If the deploy fails during sandbox preparation, it needs a linked Vercel project (step 3) —
`VercelSandbox.environment()` creates hosted sandboxes and cannot fall back to Docker or local
bash the way `DefaultSandbox` does.

---

## 12. First run

In your Discord server:

```
/build request: add a "back to top" link to the footer
```

What you should see: the deferred "thinking" response, then a reply with a branch name and a draft
PR link. Expect 3–10 minutes depending on `pnpm install`.

Approve nothing — there is no approval gate on the publish step in this version. If you want one,
wrap the publish tool with `approval: always()` from `eve/tools/approval`; it renders as a Discord
button that only the requester can press.

---

## What this costs and where it can break

- **Model tokens** go to the Vercel AI Gateway; the agent is `anthropic/claude-opus-5.5` at
  `reasoning: "medium"`. Change it in `agent/agent.ts`.
- **Sandbox minutes** are billed per session. Every `/build` pays a `pnpm install` on a fresh
  clone (the repo is ~600 KB, so roughly 20–40s).
- **A long build exceeds the Discord interaction token.** eve handles this: the first reply
  replaces the deferred response and later replies post as follow-ups; if Discord rejects the
  token, the bot posts a normal channel message instead. Nothing is lost, but the PR link may
  arrive as an unthreaded message.
- **Commands not appearing** after an hour usually means the bot was never installed on the server
  with the `applications.commands` scope.
- **Every command ignored** means `DISCORD_OWNER_ID` is wrong, or the Connect trigger is pointed at
  a preview deployment instead of production.
