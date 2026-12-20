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
  { title: "Get started", pages: ["self-hosting", "deploy-unkey", "configuration", "sign-in", "agents"] },
  {
    title: "Auth providers",
    pages: ["providers/clerk", "providers/workos", "providers/better-auth", "providers/supabase", "providers/auth0", "providers/stytch"],
  },
];

// Short sidebar labels where a page's title is long.
export const labels: Record<string, string> = {
  "self-hosting": "Self-host",
  "deploy-unkey": "Deploy on Unkey",
  agents: "Agents",
};
