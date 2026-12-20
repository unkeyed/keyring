// Facts the whole site shares: where it lives, the repository, and the
// order of the docs.
export const origin = "https://kyring.dev";
export const repo = "https://github.com/unkeyed/keyring";

export const title = "Keyring · Open source CRM for product sign-ups";
export const summary =
  "Keyring turns sign-ups from your auth provider into contacts. Add job titles and company details for your team and AI agents in a CRM you run yourself.";

// The docs sidebar, in reading order. scripts/check-docs.mjs fails the build
// when a file under docs/ is missing here or a listed page does not exist.
export const sections = [
  { title: "Get started", pages: ["self-hosting", "deploy-unkey", "workspace", "configuration", "sign-in", "agents"] },
  {
    title: "Auth providers",
    pages: ["providers/clerk", "providers/workos", "providers/better-auth", "providers/supabase", "providers/auth0", "providers/stytch"],
  },
];

// Short sidebar labels where a page's title is long.
export const labels: Record<string, string> = {
  "deploy-unkey": "Deploy on Unkey",
  workspace: "Workspace",
  agents: "Agents & API",
};

// Compact, task-oriented descriptions for the guide directory.
export const summaries: Record<string, string> = {
  "self-hosting": "Run Keyring and Postgres with Docker Compose.",
  "deploy-unkey": "Deploy the container and connect a Postgres database.",
  workspace: "Find contacts, update stages, and leave notes.",
  configuration: "Set environment variables and enrichment limits.",
  "sign-in": "Set up passkeys, SSO, and account recovery.",
  agents: "Connect an MCP client or use the REST API.",
  "providers/clerk": "Subscribe to user events with a Clerk webhook.",
  "providers/workos": "Send signed webhooks from your WorkOS environment.",
  "providers/better-auth": "Add the Keyring plugin to your app.",
  "providers/supabase": "Sync users with Postgres triggers.",
  "providers/auth0": "Use Event Streams or a Post-Login Action.",
  "providers/stytch": "Connect Consumer or B2B webhooks.",
};
