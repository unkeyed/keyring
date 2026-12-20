import type { APIRoute } from "astro";
import { textHeaders } from "../lib/docs";
import { unkeyMcpCommand } from "../lib/prompt";
import { guides, home, origin, repo, sections } from "../lib/site";

// /llms.txt (https://llmstxt.org): what Keyring is and where each doc's
// Markdown lives, for language models and agents.
export const GET: APIRoute = () => {
  const lines = [
    "# Keyring",
    "",
    `> ${home.description}`,
    "",
    `[Keyring](${origin}/) is an open source CRM from Unkey, licensed under MIT. It runs as one container with Postgres. You can self-host it with Docker Compose or deploy it on Unkey.`,
    "",
    "Connect an auth provider or send sign-ups to `POST /v1/signups`. Keyring keeps one contact per email. Optional context.dev enrichment adds job titles, locations and company details.",
    "",
    "Your team and agents share contacts, companies, notes and stages. MCP clients use OAuth at `/mcp`. The REST API uses scoped API keys at `/v1`. Both endpoints are on your own Keyring instance.",
    "",
  ];
  for (const s of sections) {
    lines.push(`## ${s.title === "Get started" ? "Docs" : s.title}`, "");
    for (const id of s.pages) {
      const guide = guides[id];
      lines.push(`- [${guide.headline}](${origin}/docs/${id}.md): ${guide.description}`);
    }
    lines.push("");
  }
  lines.push(
    "## Optional",
    "",
    `- [Deploy Keyring on Unkey](${origin}/deploy-prompt.md): Add Unkey's MCP server (\`${unkeyMcpCommand}\`) and use this prompt. Review database costs and run migrations with a schema owner before deploying.`,
    `- [Full documentation](${origin}/llms-full.txt): Every doc above in one Markdown file.`,
    `- [Source code](${repo}): The Go server, React UI, and these docs.`,
    "- [OpenAPI spec](https://raw.githubusercontent.com/unkeyed/keyring/main/internal/httpapi/openapi.yaml): Every REST route. A running Keyring also serves it at /v1/openapi.yaml.",
    "",
  );
  return new Response(lines.join("\n"), { headers: textHeaders });
};
