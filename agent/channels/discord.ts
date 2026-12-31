import { connectDiscordCredentials } from "@vercel/connect/eve";
import { discordChannel } from "eve/channels/discord";

import { isAllowedRepo, PROJECTS } from "../lib/projects";

// Slash-command only. There is no `gateway` block, no relay, and no Message
// Content intent, so the bot never reads ordinary Discord messages.
//
// Credentials come from Vercel Connect: no bot token or public key lives in the
// environment. Connect verifies each interaction's signature and mints the bot
// token per request. The connector UID defaults to discord/lisaknipfer-agent.
//
// Only the owner may drive this agent. Returning null ignores the interaction.
const OWNER_ID = process.env.DISCORD_OWNER_ID;
const isOwner = (userId: string) => Boolean(OWNER_ID && userId === OWNER_ID);

/** The slice of the interaction this hook reads. */
type CommandInteraction = {
  user: { id: string };
  data?: { options?: ReadonlyArray<{ name: string; value?: unknown }> };
};

function option(interaction: CommandInteraction, name: string): string | undefined {
  const value = interaction.data?.options?.find((entry) => entry.name === name)?.value;
  return typeof value === "string" ? value : undefined;
}

// One identity mapping, so requester-only approvals match the person who asked.
// `attributes` carries the project the turn is scoped to.
function identity(
  interaction: { user: { id: string } },
  attributes: Record<string, string> = {},
) {
  return {
    auth: {
      principalId: `user:${interaction.user.id}`,
      principalType: "user" as const,
      authenticator: "discord",
      attributes,
    },
  };
}

export default discordChannel({
  credentials: connectDiscordCredentials(
    process.env.DISCORD_CONNECTOR ?? "discord/lisaknipfer-agent",
  ),

  onCommand: (_ctx, interaction) => {
    if (!isOwner(interaction.user.id)) return null;

    // Without a `project` option, a single-project setup needs no picker.
    const requested = option(interaction, "project") ?? (PROJECTS.length === 1 ? PROJECTS[0].repo : undefined);

    // Fail closed: an unknown project ignores the command rather than letting
    // the model choose a repo for itself.
    if (!requested || !isAllowedRepo(requested)) return null;

    const repo = requested.trim().toLowerCase();
    return {
      auth: identity(interaction, { repository: repo }).auth,
      title: `Build: ${repo}`,
    };
  },

  // MUST use the same allowlist as onCommand. If you set onCommand without a
  // matching onAnswers, eve drops every button press and approvals stop working.
  onAnswers: (_ctx, interaction) => (isOwner(interaction.user.id) ? identity(interaction) : null),
});
