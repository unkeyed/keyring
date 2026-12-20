# Deploy Keyring to Unkey

Run Keyring on Unkey Compute and create or connect a PlanetScale Postgres database in the same project. You can also bring an existing Postgres database from another provider.

For a guided setup, [copy the deploy prompt](https://kyring.dev/#deploy) into an agent connected to [Unkey’s MCP server](https://mcp.unkey.com/install). It asks you to review costs before creating a database and guides you through the migration. Keep credentials and setup links out of chat.

The steps below use the [published container image](https://www.unkey.com/docs/compute/get-started/deploy-an-image). You’ll need a workspace with a Compute plan. For [Unkey’s PlanetScale integration](https://www.unkey.com/docs/compute/integrations/planetscale/overview), you’ll also need databases enabled in that workspace and access to a PlanetScale organization. A workspace admin can link the account and create a new database.

## 1. Create the app

Install the [Unkey CLI](https://www.unkey.com/docs/platform/cli/install) and sign in. These commands create the project and app without starting a deployment. If you already have a Keyring project or app, reuse its slug and skip the corresponding create command.

```sh
npm install -g unkey
unkey login
unkey projects create --name=Keyring --slug=keyring
unkey apps create --project=keyring --name=Keyring --slug=default \
  --oci='{"image":"ghcr.io/unkeyed/keyring:0.2.0"}'
unkey environments settings update --project=keyring --app=default \
  --environment=production --port=8080 \
  --healthcheck='{"method":"GET","path":"/healthz"}'
```

The app gets separate production and preview environments. In the [Unkey dashboard](https://app.unkey.com), check the production region and choose a database region close to it. The examples use version `0.2.0`. If you choose a [newer release](https://github.com/unkeyed/keyring/releases/latest), use that version for both the migration and the app.

## 2. Choose your Postgres database

### Use PlanetScale through Unkey

1. Open **Databases** in your project. [Connect PlanetScale](https://www.unkey.com/docs/compute/integrations/planetscale/connect) if needed and authorize access to the correct organization.
2. Choose **Create database** and select **Postgres**, a region and a cluster size. Review the price first. PlanetScale starts billing when it creates the database. To reuse a dedicated Keyring database, choose **Connect database** instead. If creation times out, check PlanetScale for the database before retrying.
3. Once the database and branch are ready, choose **Connect app** and select your Keyring app. Map **production** to the production branch. Leave **preview** disconnected or give it a separate branch. Check both selections before saving.
4. Name the read/write URL `DATABASE_URL`. If the dashboard offers a direct URL, name it `DATABASE_UNPOOLED_URL`. Save the connection.

Unkey [injects a fresh connection URL](https://www.unkey.com/docs/compute/integrations/planetscale/environment-variables) into each deployment. Leave `DATABASE_URL` out of the variables you enter by hand. The direct URL bypasses PgBouncer but has the same permissions as the pooled URL. Neither can create tables.

### Use another Postgres provider

Set `DATABASE_URL` as a sensitive variable in the app’s **production** environment. Use a dedicated database and keep the provider’s TLS settings. If this role can create and alter the schema, Keyring migrates on startup and you can skip step 3. With a read/write role, follow step 3.

## 3. Apply migrations

For an Unkey database connection, [create a migration credential in PlanetScale](https://www.unkey.com/docs/compute/integrations/planetscale/migrations) on the **same branch** you selected for production. Use a direct connection with permission to create and alter Keyring’s tables.

Load its URL into `MIGRATION_DATABASE_URL` in a private shell using your secret manager. Run the following before the first deployment and before upgrading to a release that adds migrations.

```sh
docker run --rm -e MIGRATION_DATABASE_URL ghcr.io/unkeyed/keyring:0.2.0 migrate
unset MIGRATION_DATABASE_URL
```

Check for `migrations applied` before continuing. Revoke the temporary credential when finished. Keep it out of the app’s environment. It’s safe to rerun the command because Keyring tracks completed migrations. See [migration configuration](configuration.md#migration_database_url) for other ways to run them.

## 4. Set production variables

Open the app’s **production** environment. Mark secrets as **Sensitive** and keep a backup of your encryption key. Unkey cannot show a write-only value again.

| Variable | What to enter |
|---|---|
| `ENCRYPTION_KEY` | For a new installation, generate once with `openssl rand -base64 32`. Save it in your password manager. Keep the same key on upgrades. Sensitive. |
| `CLIENT_IP_HEADER` | `X-Forwarded-For`. [Unkey’s gateway](https://www.unkey.com/docs/compute/networking/request-lifecycle) replaces this header with the client address so Keyring can throttle each client separately. |
| `PUBLIC_URL` | The stable HTTPS origin you’ll use to sign in, without a path. If you don’t know it yet, set it after the first deployment in step 5. |
| `CONTEXT_DEV_API_KEY` | Optional [context.dev](https://context.dev) key for enrichment. Sensitive. |
| `ENRICHMENT_DAILY_LIMIT` | Optional daily lookup limit. Defaults to `200`. |

Unkey supplies `PORT`. Keyring generates a one-time setup link automatically. If you need a fixed `SETUP_TOKEN`, generate it with `openssl rand -hex 32` and store it as sensitive. [Configuration](configuration.md) covers all other settings.

## 5. Deploy and register a passkey

Deploy the configured image to **production**.

```sh
unkey deployments create --project=keyring --app=default --environment=production
```

Wait for the deployment to be **Ready** and current. Copy the [live domain](https://www.unkey.com/docs/compute/networking/automatic-domains) from the deployment page. For example, a project named `keyring` with app slug `default` in workspace `acme` uses `https://keyring-acme.unkey.app`. Deployment-specific domains change on each rollout.

1. Confirm `PUBLIC_URL` matches the stable HTTPS origin. If you set or changed it, run the deployment command again. Variable and policy changes take effect on the next deployment.
2. Visit `<PUBLIC_URL>/healthz` and check for HTTP 200. This checks the process only. If startup fails, check the runtime logs for a missing variable or a pending migration.
3. Open the setup link from the current deployment’s **runtime logs**. Keep it private. Whoever uses it first creates the first account. Register your passkey at the final domain, then add a backup under **Settings → Account**. [Sign-in](sign-in.md) covers other options.

## 6. Connect your auth provider

Open **Settings → Providers**, choose **Set up** for your provider and follow its guide.

| Provider | Webhook URL | Guide |
|---|---|---|
| Clerk | `https://<your-domain>/webhooks/clerk` | [Clerk](providers/clerk.md) |
| WorkOS AuthKit | `https://<your-domain>/webhooks/workos` | [WorkOS AuthKit](providers/workos.md) |
| Better Auth | `https://<your-domain>/webhooks/better-auth` | [Better Auth](providers/better-auth.md) |
| Supabase Auth | `https://<your-domain>/webhooks/supabase` | [Supabase Auth](providers/supabase.md) |
| Auth0 | `https://<your-domain>/webhooks/auth0` | [Auth0](providers/auth0.md) |
| Stytch | `https://<your-domain>/webhooks/stytch` | [Stytch](providers/stytch.md) |

Send a test event from the provider. **Settings → Providers** shows the delivery, or the reason it failed, within a few seconds.

## Upgrades and GitHub deployments

For an image upgrade, back up Postgres, apply any new migrations from the target image, then update the app’s default image and deploy it. Keep the same `ENCRYPTION_KEY` and `PUBLIC_URL`.

To [deploy from GitHub](https://www.unkey.com/docs/compute/get-started/deploy-from-github) on each push, fork [Keyring](https://github.com/unkeyed/keyring) and create a GitHub app in Unkey instead of an image app. Select your fork, use the repository root and set the Dockerfile path to `Dockerfile`. Apply any pending migrations from that revision with `go run ./cmd/keyring migrate` and a private `MIGRATION_DATABASE_URL` before deploying. Keep production credentials out of preview. [Fork pull requests](https://www.unkey.com/docs/compute/integrations/planetscale/credentials-and-security#pull-requests-from-forks) receive no database credentials.

## Recover a locked-out account

Use a separate read/write credential on the same production branch. Unkey never displays a deployment’s database password. In a private shell, load the URL into `DATABASE_URL` and set `PUBLIC_URL` to your live HTTPS origin. Replace the email address below.

```sh
docker run --rm -e DATABASE_URL -e PUBLIC_URL ghcr.io/unkeyed/keyring:0.2.0 recover ada@example.com
unset DATABASE_URL
```

Send the one-time recovery link privately to the account owner. It expires in one hour. Revoke the temporary database credential.

## Store API keys in Unkey

Keyring stores agent and script API keys in Postgres by default. To use Unkey’s API key service, create an API and set both `UNKEY_API_ID` and a sensitive `UNKEY_ROOT_KEY` with the [required permissions](configuration.md#unkey_root_key-and-unkey_api_id). Redeploy and issue new keys in **Settings → API keys**. Keys from the previous store stop working.
