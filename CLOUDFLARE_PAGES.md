# Skyline Glide — automatic Cloudflare Pages deployment

This is the recommended deployment for the combined website and Live World API. GitHub Actions builds the Vite app, deploys the static files and the Pages Function, and updates the Gemini key as a server-side Pages secret. The 3D Arcade source is not changed by this deployment setup.

## One-time account setup

A parent or guardian should manage the Cloudflare account and any Gemini API billing or keys.

1. Create a Cloudflare account and an API token with **Account → Cloudflare Pages → Edit** permission for the account that will host the site.
2. In the GitHub repository, open **Settings → Secrets and variables → Actions → New repository secret**.
3. Add these three repository secrets:

| Secret | Value |
|---|---|
| `CLOUDFLARE_API_TOKEN` | The Cloudflare API token |
| `CLOUDFLARE_ACCOUNT_ID` | The Cloudflare account ID |
| `GEMINI_API_KEY` | The Gemini API key used by Live World |

Never put the Gemini key in source code, a `VITE_*` variable, or a public GitHub variable. The workflow stores it as a Cloudflare Pages secret and the browser receives only a short-lived session token.

## Automatic deployment

After the three secrets exist, push to `main` or run **Actions → Deploy Skyline Glide with Live World API → Run workflow**.

The workflow:
- installs the locked dependencies and type-checks the project;
- builds with the root path required by Cloudflare Pages;
- creates the Pages project if needed;
- stores `GEMINI_API_KEY` as a server-side Pages secret;
- deploys the site and `functions/api/genie/session.ts` together.

The site URL is:

`https://skyline-glide.pages.dev`

The API health check is:

`https://skyline-glide.pages.dev/api/health`

The Live World session endpoint is:

`https://skyline-glide.pages.dev/api/genie/session`

## Important notes

- GitHub Pages remains a static-only deployment. Open the Cloudflare Pages URL above for the integrated Live World experience.
- Cloudflare Workers/Pages has a free tier, but usage limits apply. Gemini Genie access may incur separate API charges and is not made free by Cloudflare.
- The function includes a lightweight per-isolate launch throttle. It is a guardrail, not a global account quota or a substitute for authentication.
- If the deployment fails, check the GitHub Actions run. A missing or incorrectly scoped Cloudflare token, account ID, or Gemini key must be corrected in repository secrets.
- The older Cloud Run workflow and Docker setup are retained as an optional legacy deployment; this new workflow does not depend on Google Cloud Run.
