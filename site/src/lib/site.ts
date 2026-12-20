// Facts the whole site shares: where it lives, the repository, and the
// order of the docs.
export const origin = "https://kyring.dev";
export const repo = "https://github.com/unkeyed/keyring";

export interface Page {
  path: string;
  title: string;
  description: string;
  headline: string;
  section: string;
  artwork: "cards" | "tag" | "lock" | "workspace";
}

export const home: Page = {
  path: "/",
  title: "Keyring · Open source, self-hosted CRM for product sign-ups",
  description: "Keyring turns product sign-ups into contacts in a CRM you host yourself. See where people work and follow up with your team or an AI agent via MCP.",
  headline: "Know who signs up",
  section: "Open source CRM",
  artwork: "cards",
};

export const docsIndex: Page = {
  path: "/docs/",
  title: "Keyring documentation · Setup, auth providers and API",
  description: "Run Keyring with Docker and Postgres or deploy on Unkey. Connect your auth provider, manage contacts and give agents access through MCP or the REST API.",
  headline: "Documentation",
  section: "Guides & reference",
  artwork: "tag",
};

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

// Short summaries fit the directory. Full descriptions are shared by search,
// social previews and the Markdown index, without truncating the first paragraph.
export const guides: Record<string, {
  headline: string;
  summary: string;
  description: string;
  artwork?: Page["artwork"];
}> = {
  "self-hosting": {
    headline: "Self-host with Docker Compose",
    summary: "Run Keyring and Postgres with Docker Compose.",
    description: "Run Keyring and Postgres with Docker Compose, register your first passkey and set up HTTPS, backups and upgrades on your own server.",
  },
  "deploy-unkey": {
    headline: "Deploy on Unkey",
    summary: "Deploy the container and connect a Postgres database.",
    description: "Deploy Keyring on Unkey Compute, connect PlanetScale or your own Postgres database, run migrations and register your first account.",
  },
  workspace: {
    headline: "Manage contacts and companies",
    summary: "Find contacts, update stages, and leave notes.",
    description: "Find recent sign-ups in Keyring, filter contacts by company or stage, share a filtered view and leave a note for the next person who follows up.",
    artwork: "workspace",
  },
  configuration: {
    headline: "Environment variables",
    summary: "Set environment variables and enrichment limits.",
    description: "Configure Keyring with environment variables for Postgres, encryption, sign-in and the public URL. Set a daily limit for optional contact enrichment.",
  },
  "sign-in": {
    headline: "Sign-in and account recovery",
    summary: "Set up passkeys, SSO, and account recovery.",
    description: "Sign in to Keyring with a passkey, Google, GitHub or an OIDC provider. Set up two-factor authentication, backup sign-in methods and recovery codes.",
    artwork: "lock",
  },
  agents: {
    headline: "MCP tools and REST API",
    summary: "Connect an MCP client or use the REST API.",
    description: "Connect Claude Code or Cursor to Keyring’s MCP server with OAuth. Use scoped REST API keys to send sign-ups, search contacts and add notes.",
  },
  "providers/clerk": {
    headline: "Clerk webhooks",
    summary: "Subscribe to user events with a Clerk webhook.",
    description: "Connect Clerk to Keyring with a signed webhook. Subscribe to user creation, update and deletion events and check that new sign-ups appear in Contacts.",
  },
  "providers/workos": {
    headline: "WorkOS AuthKit webhooks",
    summary: "Send signed webhooks from your WorkOS environment.",
    description: "Sync WorkOS AuthKit users with Keyring. Set up a signed webhook in your WorkOS environment, select user events and verify the first delivery.",
  },
  "providers/better-auth": {
    headline: "Better Auth plugin",
    summary: "Add the Keyring plugin to your app.",
    description: "Install the Keyring plugin for Better Auth, configure a webhook URL and signing secret, then send a test sign-up from your app to the CRM.",
  },
  "providers/supabase": {
    headline: "Supabase Auth triggers",
    summary: "Sync users with Postgres triggers.",
    description: "Sync Supabase Auth users with Keyring using Postgres triggers and pg_net. Import existing users and see which fields leave your database.",
  },
  "providers/auth0": {
    headline: "Auth0 Event Streams",
    summary: "Use Event Streams or a Post-Login Action.",
    description: "Send Auth0 sign-ups to Keyring with an Event Streams webhook. If your tenant lacks Event Streams, set up a Post-Login Action instead.",
  },
  "providers/stytch": {
    headline: "Stytch webhooks",
    summary: "Connect Consumer or B2B webhooks.",
    description: "Connect a Stytch Consumer or B2B project to Keyring. Choose user or member events, add the webhook signing secret and verify delivery.",
  },
};

export function guidePage(id: string): Page {
  const { headline, description, artwork = "tag" } = guides[id];
  return {
    path: `/docs/${id}`,
    title: `${headline} · Keyring docs`,
    description,
    headline,
    section: sections.find((s) => s.pages.includes(id))!.title,
    artwork,
  };
}

export function publicPages(): Page[] {
  return [home, docsIndex, ...sections.flatMap((section) => section.pages.map(guidePage))];
}

// Keep the original PNG URL working for existing shares. Use smaller JPEGs
// for the individual docs cards. scripts/render-social.mjs writes these files.
export function socialImage(page: Page) {
  const art = {
    cards: "Maya Reyes’s contact card on a steel key ring",
    tag: "An orange Keyring tag on a steel ring",
    lock: "An orange padlock",
    workspace: "The Keyring workspace showing recent sign-ups",
  };
  const png = page.path === "/";
  const path = png ? "/og.png" : `/og${page.path.replace(/\/$/, "")}.jpg`;
  return {
    path,
    type: png ? "image/png" : "image/jpeg",
    alt: `Keyring · ${page.headline}. ${art[page.artwork]}.`,
  };
}
