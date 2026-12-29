# Ranqr Connector

A one-click Vercel deployment that gives any website a working [Ranqr](https://ranqr.co) publish target — no database, no GitHub token, no code. Built for clients whose site isn't on WordPress or Shopify (Ranqr already has native connectors for those) and who don't have a developer to wire up a custom integration by hand.

## What it is

- A minimal `/blog` and `/blog/:slug` on your domain, styled with a clean, easily reskinned default theme.
- One endpoint, `/api/ranqr-publish`, implementing Ranqr's `custom_api` connector protocol exactly (GET to test the connection, POST to publish).
- Storage is a single Vercel Blob file — no database to provision, no separate host, no GitHub token for the function to hold.
- A third, redundant em-dash strip on every article, on top of the two Ranqr already runs upstream, since a receiving endpoint shouldn't fully trust a remote caller regardless of how solid their side is.

## Deploy it (no code required)

1. Click **Deploy**:

   [![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2Fanqoros%2Franqr-connector&project-name=ranqr-connector&repository-name=ranqr-connector&env=RANQR_API_KEY,SITE_URL,SITE_NAME&envDescription=RANQR_API_KEY%20is%20the%20key%20you%27ll%20paste%20into%20Ranqr%27s%20connect%20screen.%20SITE_URL%20and%20SITE_NAME%20control%20how%20the%20blog%20identifies%20itself.&envLink=https%3A%2F%2Fgithub.com%2Fanqoros%2Franqr-connector%23environment-variables&stores=%5B%7B%22type%22%3A%22blob%22%2C%22access%22%3A%22private%22%7D%5D)

2. Sign in with (or connect) GitHub when Vercel asks — this is Vercel's own screen, not a separate account to set up.
3. Fill in the three fields it asks for (see below). Nothing else.
4. Click **Deploy**. Vercel automatically creates the Blob store for you as part of this same step.

That's the entire setup. No token to generate, no dashboard to configure afterward.

## Environment variables

| Variable | Required | What to put |
| --- | --- | --- |
| `RANQR_API_KEY` | Yes | A long random string, at least 20 characters. Use a password generator. Shorter keys are refused. This is the password Ranqr will use to publish to your site. Save it, you'll need it again in step 2 below. |
| `SITE_URL` | Yes | Your site's full URL, e.g. `https://example.com` (no trailing slash). |
| `SITE_NAME` | Yes | The name shown in the blog header, e.g. `Acme Co`. |

`BLOB_READ_WRITE_TOKEN` is injected automatically by the Blob store this deploy creates — you never touch it.

## Connect it to Ranqr

In Ranqr's connect screen, enter:

- **Domain:** your domain, e.g. `example.com`
- **Endpoint URL:** `https://<your-vercel-domain>/api/ranqr-publish`
- **API key:** the `RANQR_API_KEY` value you set above

Ranqr will call the endpoint to test the connection, then you're ready to publish — manually or on Ranqr's daily auto-publish schedule.

## Security

- Only someone with your `RANQR_API_KEY` can publish. Keep it private. If it leaks, change it in Vercel, redeploy, and update it in Ranqr.
- Draft links carry a private code. Anyone you send the link to can open that draft.
- Posts and drafts are kept in a private Blob store. It must be private: the connector does not work with a public one.
- Your deployment is a copy. It does not update itself, so check this page for security fixes from time to time.
- Found a problem? Email ubong@anqorstudios.com. Please do not open a public issue for it.

## Good to know

A new article shows on `/blog` within about two minutes. Its own link can take a few seconds.

## Reskinning

Everything visual lives in the `:root` custom properties at the top of `api/_lib/template.js` (`--accent`, `--font-sans`, `--bg`, `--ink`, etc.). Change those, redeploy, done — no template restructuring needed for a basic brand match.

## Local development

```bash
npm install
vercel dev
```

Requires `BLOB_READ_WRITE_TOKEN` in a local `.env` (pull it with `vercel env pull` after linking the project) to exercise publish locally.

## Licence

MIT. See [LICENSE](LICENSE).
