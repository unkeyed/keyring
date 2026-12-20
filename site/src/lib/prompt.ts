import { origin, repo } from "./site";

export const unkeyMcpCommand = "claude mcp add --transport http unkey https://mcp.unkey.com";

// The landing page, clipboard and /deploy-prompt.md share one set of instructions.
export const deployPrompt = `Deploy Keyring on Unkey. Use Unkey’s MCP tools to create or connect PlanetScale Postgres unless I choose my own Postgres. Follow ${origin}/docs/deploy-unkey.md.

1. Connect to Unkey
Check for unkey_v2_projects_list_projects. If missing, help me add Unkey. For Claude Code, run the following in a terminal and have me authorize unkey in /mcp. For other agents, use https://mcp.unkey.com/install.
    ${unkeyMcpCommand}
Confirm the workspace, Compute plan, database choice and region. Ask before incurring charges. Keep credentials and setup links out of chat, source control and command history.

2. Prepare the app
Inspect existing projects, apps, connections and variable names. Reuse only a matching installation I approve. Preserve existing data, settings and secrets.
Pin the latest stable release at ${repo}/releases/latest. Set IMAGE to ghcr.io/unkeyed/keyring:<version> without the leading v. Use this exact image for migrations and deployment.
For a fresh install, create project keyring and app default (name Keyring, oci.image set to IMAGE). Configure production for public ingress, port 8080, GET /healthz and one replica near the database. Leave PORT to Unkey.

3. Connect Postgres
For external Postgres, have me set DATABASE_URL as a sensitive production variable and skip to step 4. Otherwise, use Unkey’s PlanetScale integration.
List project databases and linked organizations. If needed, use unkey_v2_integrations_planetscale_connect_account and give me the authorization URL for a workspace admin. Recheck access. If the integration is unavailable, offer the Databases page or my own Postgres.
Existing database — confirm it is dedicated to Keyring. Reuse its project entry or find it with unkey_v2_integrations_planetscale_list_organization_databases and attach it with unkey_v2_databases_connect_database.
New database — list regions and cluster sizes for engine postgresql. Show the organization, database name, region, non-development size, single or HA and monthly price or pricing link. PlanetScale bills immediately. Get my approval before calling unkey_v2_databases_create_database. On an uncertain result, check both inventories before retrying. Connect any database already created for this request.
Wait for a ready database and production branch via unkey_v2_databases_list_databases and unkey_v2_databases_list_branches. Check for an existing connection or variable conflict. Never disconnect or overwrite one without approval.
Call unkey_v2_connections_create_connection with project, app, environment "production", resourceType "planetscale_database" and the returned psdb_ ID as resourceId. Use the actual branch ID in config.
    {"planetscaleDatabase":{"branch":"<branch-id>","envVars":{"url":"DATABASE_URL"}}}
Unkey injects DATABASE_URL for each deployment. Never set it manually for a connected database. Keep preview off the production branch.

4. Run migrations
Unkey’s pooled and direct credentials cannot create tables. Use a separate direct credential with schema privileges on the same branch. Load it privately into MIGRATION_DATABASE_URL. Run the command below or guide me through running it privately. Wait for success.
    docker run --rm -e MIGRATION_DATABASE_URL "$IMAGE" migrate
Unset the variable and revoke the temporary credential. Keep it off the app. Repeat for upgrades with new migrations. Skip this step only if my external Postgres role can migrate on startup.

5. Configure production
For a new install, generate ENCRYPTION_KEY with openssl rand -base64 32 and have me back it up in my password manager. Ask if I want context.dev enrichment before adding CONTEXT_DEV_API_KEY. Use writeonly secrets. If secure input is unavailable, have me enter them in Unkey. Never prune variables or rotate existing keys.
Set CLIENT_IP_HEADER to X-Forwarded-For and PUBLIC_URL to the stable HTTPS origin if known. Let Keyring generate the setup link.
Inspect gateway policies and preserve existing rules. On a fresh gateway, deny common dotfile, backup, PHP and WordPress probes. Keep /.well-known/, /v1/openapi.yaml, /setup/ and /invite/ accessible. Rate limit by remote IP per minute on /oauth/register and /oauth/authorize (30), /auth/ (120) and /webhooks/ (600).

6. Deploy and verify
Start production with unkey_v2_deployments_create_deployment_v3 and the pinned image. Follow unkey_v2_deployments_get_deployment until ready and isCurrent. Report failures without sharing secrets.
Check PUBLIC_URL against the live domain. Avoid deployment-specific hostnames. If missing or incorrect, set it and redeploy before registration. Verify GET /healthz returns 200.
Report the URL, project, image version, database, branch and checks. For a fresh install, direct me to the private setup link in the current deployment’s runtime logs. I’ll register a passkey, add a backup in Settings > Account and connect my auth provider in Settings > Providers.`;
