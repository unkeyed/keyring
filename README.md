<h1 align="center">
  <img src="web/public/keyring.svg" width="60" height="60" alt="" /><br />
  Keyring
</h1>

<p align="center">
  <strong>A self-hosted CRM for product sign-ups.</strong><br />
  See who joined, where they work, and what your team should follow up on.
</p>

<p align="center">
  <a href="#quick-start">Quick start</a> ·
  <a href="https://kyring.dev/#deploy">Deploy</a> ·
  <a href="https://kyring.dev/docs/">Docs</a> ·
  <a href="https://kyring.dev/">Website</a>
</p>

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset=".github/images/contacts-mobile-dark.png" />
  <source media="(max-width: 600px)" srcset=".github/images/contacts-mobile.png" />
  <source media="(prefers-color-scheme: dark)" srcset=".github/images/contacts-dark.png" />
  <img src=".github/images/contacts.png" alt="Keyring’s contact list with sample sign-ups, their companies, and their stages" />
</picture>

Connect your auth provider and Keyring turns each sign-up into a contact. Switch between lists and cards, then filter by stage, tag, source, or sign-up date. Open a company to see everyone who signed up from the same domain.

Your team and your agents work with the same records through the web app, [MCP](#connect-an-agent), and the [REST API](#send-a-sign-up-with-the-api). Keyring runs in one container backed by Postgres.

## Quick start

### Run locally with Docker

You’ll need Git, OpenSSL, and Docker Compose v2 or later.

```sh
git clone https://github.com/unkeyed/keyring.git
cd keyring
echo "ENCRYPTION_KEY=$(openssl rand -base64 32)" >> .env
docker compose up -d --build --wait
docker compose logs app | grep -A2 'Open this link'
```

Open the one-time setup link in the logs and register a passkey. Choose **New contact** to try Keyring with just an email address. Keep the encryption key in `.env` when you upgrade.

Already have Postgres? Run the prebuilt image `ghcr.io/unkeyed/keyring:0.2.0` on Linux (amd64 or arm64). The [self-hosting guide](https://kyring.dev/docs/self-hosting) covers HTTPS, backups, and upgrades.

### Deploy on Unkey

With an Unkey Compute plan, your agent can create or connect PlanetScale Postgres through Unkey. You can also use your own Postgres. To get started with Claude Code, add Unkey’s MCP server from your terminal.

```sh
claude mcp add --transport http unkey https://mcp.unkey.com
```

Authorize Unkey in `/mcp` and paste the [deployment prompt](https://kyring.dev/#deploy). Your agent checks the database cost with you and guides you through migrations. Unkey supplies the app’s database credentials on each deployment. Open the private setup link in the runtime logs to register a passkey. The [deployment guide](https://kyring.dev/docs/deploy-unkey) covers manual setup and upgrades.

## Connect your auth provider

In **Settings → Providers**, choose **Set up** and follow the guide for your provider. Send a test sign-up and check the last delivery on the same page.

| Provider | How sign-ups reach Keyring |
| --- | --- |
| [Clerk](https://kyring.dev/docs/providers/clerk) | Signed webhooks |
| [WorkOS AuthKit](https://kyring.dev/docs/providers/workos) | Signed webhooks |
| [Better Auth](https://kyring.dev/docs/providers/better-auth) | The [Keyring plugin](integrations/better-auth) in your app |
| [Supabase Auth](https://kyring.dev/docs/providers/supabase) | Database triggers on `auth.users` |
| [Auth0](https://kyring.dev/docs/providers/auth0) | Event Streams or a Post-Login Action |
| [Stytch](https://kyring.dev/docs/providers/stytch) | Consumer or B2B webhooks |

A hosted provider needs a public webhook URL. For local testing, use an HTTPS tunnel or send a sign-up directly with the API.

### Send a sign-up with the API

Create a **Read and edit** key in **Settings → API keys** and set `KEYRING_API_KEY` in your shell. For a local instance, try sending this request twice.

```sh
curl -i http://localhost:8080/v1/signups \
  -H "Authorization: Bearer $KEYRING_API_KEY" \
  -H "Content-Type: application/json" \
  -d '{"email":"ada@example.com","name":"Ada Lovelace"}'
```

A new sign-up returns `201`. The retry returns `200` with `"duplicate": true`. Search for Ada in **Contacts** and you’ll see one record.

## Follow up with a contact

Press <kbd>⌘</kbd> + <kbd>K</kbd> or <kbd>Ctrl</kbd> + <kbd>K</kbd> to find a person, company, or settings page. In the sample below, Maya signed up through Clerk. Alex moved her to **Qualified** and left a note about the next rollout.

<picture>
  <source media="(max-width: 600px) and (prefers-color-scheme: dark)" srcset=".github/images/profile-mobile-dark.png" />
  <source media="(max-width: 600px)" srcset=".github/images/profile-mobile.png" />
  <source media="(prefers-color-scheme: dark)" srcset=".github/images/profile-dark.png" />
  <img src=".github/images/profile.png" alt="Maya Reyes at Northwind with a teammate’s note and a timeline of her sign-up and stage change" />
</picture>

The [workspace guide](https://kyring.dev/docs/workspace) covers filters, notes, keyboard shortcuts, and working on a phone.

[Optional enrichment](https://kyring.dev/docs/configuration#context_dev_api_key) uses context.dev to look up job titles, locations, and company details. Fields your team edits take precedence over automatic updates.

## Connect an agent

For Claude Code, replace `https://crm.example.com` with your Keyring URL.

```sh
claude mcp add --transport http keyring https://crm.example.com/mcp
```

Run `/mcp`, choose **keyring**, and select **Authenticate**. Approve the connection in your browser. The agent acts as you, and changes appear on the contact’s timeline.

> Who signed up in the last seven days? Group them by company and show the latest note for each person.

The [agent guide](https://kyring.dev/docs/agents) covers Cursor, Claude Desktop, MCP tools, and REST endpoints.

## Project

[Configuration](https://kyring.dev/docs/configuration) · [Sign-in and recovery](https://kyring.dev/docs/sign-in) · [Contributing](CONTRIBUTING.md) · [MIT license](LICENSE)

Built by [Unkey](https://www.unkey.com).
