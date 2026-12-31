import { connectDiscordCredentials } from "@vercel/connect/eve";
import { discordChannel } from "eve/channels/discord";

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

// One identity mapping for commands and answers, so requester-only approvals
// match the person who asked.
const auth = (interaction: { user: { id: string } }) => ({
  auth: {
    principalId: `user:${interaction.user.id}`,
    principalType: "user" as const,
    authenticator: "discord",
    attributes: {},
  },
});

export default discordChannel({
  credentials: connectDiscordCredentials(
    process.env.DISCORD_CONNECTOR ?? "discord/lisaknipfer-agent",
  ),
  onCommand: (_ctx, interaction) => (isOwner(interaction.user.id) ? auth(interaction) : null),
  // MUST use the same allowlist as onCommand. If you set onCommand without a
  // matching onAnswers, eve drops every button press and approvals stop working.
  onAnswers: (_ctx, interaction) => (isOwner(interaction.user.id) ? auth(interaction) : null),
});
