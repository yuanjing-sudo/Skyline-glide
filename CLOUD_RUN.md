# Skyline Glide — Google Cloud Run deployment

This deploys the **whole Skyline Glide web app** to Cloud Run, including the Live World session API. The existing GitHub Pages deployment remains separate and unchanged. The Cloud Run build sets the Vite base path to `/`, so the app works from its Cloud Run service URL.

## 1. Google Cloud setup (one-time)

Create or select a Google Cloud project and enable billing. Cloud Run itself can scale to zero, but Google Cloud services and Gemini API usage may incur charges.

Enable these APIs:

- Cloud Run
- Artifact Registry
- Cloud Build
- IAM Service Account Credentials
- Secret Manager

Create a Secret Manager secret named `skyline-glide-gemini-api-key` and add your Gemini API key as its latest version. Do not put the key in source code, a Vite variable, or a GitHub commit.

Grant the deployment service account these roles (scope them to the project where possible):

- Cloud Run Admin
- Artifact Registry Writer
- Service Account User
- Service Usage Admin (only if the workflow needs to enable APIs)

The service account also needs permission to build/push container images. The Cloud Build service account may need the standard Cloud Build service-agent permissions for your project.

The Cloud Run runtime identity must be a dedicated service account. Create it and grant it access to the Gemini secret:

```bash
PROJECT_ID="your-project-id"
RUNTIME_SA="skyline-glide-runtime"
gcloud iam service-accounts create "$RUNTIME_SA" --project "$PROJECT_ID" --display-name="Skyline Glide Cloud Run runtime"
gcloud secrets add-iam-policy-binding skyline-glide-gemini-api-key \\
  --project "$PROJECT_ID" \\
  --member="serviceAccount:$RUNTIME_SA@$PROJECT_ID.iam.gserviceaccount.com" \\
  --role="roles/secretmanager.secretAccessor"
```

If your project uses a custom Cloud Run runtime service account, grant `roles/secretmanager.secretAccessor` on the secret to that identity instead.

## 2. Configure GitHub Actions authentication

Use Workload Identity Federation (recommended; no downloadable service-account key). Create a Workload Identity Pool and GitHub OIDC provider, restrict the provider to this repository, and allow the provider principal to impersonate the deployment service account.

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret | Value |
|---|---|
| `GCP_PROJECT_ID` | Your Google Cloud project ID |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | Full provider resource name: `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/POOL/providers/PROVIDER` |
| `GCP_SERVICE_ACCOUNT` | GitHub Actions deployment service account email |
| `GCP_RUNTIME_SERVICE_ACCOUNT` | Dedicated Cloud Run runtime service account email |

The workflow expects the Secret Manager secret `skyline-glide-gemini-api-key` and a dedicated runtime service account to exist before deployment. Grant the GitHub deployment service account `roles/iam.serviceAccountUser` on that runtime service account. Add the runtime service account email as the GitHub Actions secret `GCP_RUNTIME_SERVICE_ACCOUNT` (for example, `skyline-glide-runtime@YOUR_PROJECT_ID.iam.gserviceaccount.com`).

## 3. Deploy

1. Push this configuration to the repository's `main` branch.
2. In GitHub, open **Actions → Deploy Skyline Glide to Google Cloud Run**.
3. Select **Run workflow**, choose a region (default: `asia-northeast1`) and service name (`skyline-glide`), then run it.
4. Open the Cloud Run service URL printed in the workflow log.

The workflow builds the Docker image, pushes it to Artifact Registry, deploys the service publicly, and connects the Gemini key from Secret Manager at runtime.

## 4. Verify

Open these endpoints on the deployed service:

- `/` — Skyline Glide app
- `/api/health` — should return `{"ok":true}`

Then open Live World and launch a session. A successful health check only verifies the web service; a real Live World launch also depends on Gemini API access, billing/quota, and model availability for the key.

## 5. Costs and security notes

- Cloud Run is configured with minimum instances `0` and maximum instances `3`, so idle compute can scale down. Artifact Registry storage, image builds, network egress, and Gemini usage may still cost money.
- The app is deployed with public access because players need to open it without Google sign-in. Do not use the Cloud Run URL as a private admin endpoint.
- The API key stays server-side in Secret Manager. The backend creates short-lived interaction auth tokens for the browser; those tokens are not the API key.
- The session-creation endpoint is public. If you share the service URL widely, add user authentication and per-user quotas before treating it as a production public service.
- The GitHub Pages app is still its own static deployment and cannot call a server-side API hosted at a different origin by itself. Use the Cloud Run app URL for the fully integrated app + Live World experience. The Pages site is not changed by this workflow.
