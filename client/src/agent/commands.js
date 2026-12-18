// Dangerous-command password verification is enforced on the local Python agent
// via DANGER_PASSWORD in agent/.env rather than exposed in client-side JS.
export const AGENT_COMMAND_CHANNEL = "execute_intent";
