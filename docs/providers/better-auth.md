# Better Auth

The Keyring plugin runs inside your app and sends new, updated, and deleted Better Auth users to Keyring. To let teammates sign in to Keyring with Better Auth, see [Sign in through Better Auth](../sign-in.md#sign-in-through-better-auth).

## Set up the plugin

1. In **Settings → Providers**, choose **Set up** next to **Better Auth**, then **Generate signing secret**. Copy the webhook URL and the `whsec_` secret. Keyring shows the secret only once.
2. Set `KEYRING_SECRET` to that secret in your app’s server environment.
3. Install the plugin in your app.

   ```sh
   npm install @keyring/better-auth
   ```

4. Add `keyring` to your existing `plugins` array. Replace the example URL with the webhook URL from step 1.

   ```ts
   import { betterAuth } from "better-auth";
   import { keyring } from "@keyring/better-auth";

   export const auth = betterAuth({
     // Keep your existing options and plugins.
     plugins: [
       keyring({
         url: "https://crm.example.com/webhooks/better-auth",
         secret: process.env.KEYRING_SECRET!,
       }),
     ],
   });
   ```

## Check the connection

Redeploy your app and sign up a test user. In Keyring, check **Last delivery** under **Settings → Providers**, then search for the user’s email in **Contacts**.

The [plugin guide](../../integrations/better-auth/README.md) lists the fields it sends, runtime requirements, and what happens if a delivery fails.
