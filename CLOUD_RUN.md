# Skyline Glide — Google Cloud Run deployment

This deploys the **whole Skyline Glide web app** to Cloud Run, including the Live World session API. The existing GitHub Pages deployment remains separate and unchanged. The Cloud Run build sets the Vite base path to `/`, so the app works from its Cloud Run service URL.

## 1. Google Cloud setup (one-time)

Create or select a Google Cloud project and enable billing. Cloud Run itself can scale to zero, but Google Cloud services and Gemini API usage may incur charges.

Enable the required APIs (replace the project ID first):

```bash
PROJECT_ID="your-project-id"
REGION="asia-northeast1"
gcloud config set project "$PROJECT_ID"
gcloud services enable \
  run.googleapis.com \
  artifactregistry.googleapis.com \
  iam.googleapis.com \
  iamcredentials.googleapis.com \
  sts.googleapis.com \
  secretmanager.googleapis.com \
  cloudbuild.googleapis.com

gcloud artifacts repositories create skyline-glide \
  --project="$PROJECT_ID" --repository-format=docker --location="$REGION" \
  --description="Skyline Glide Cloud Run images"
```

Create the Gemini secret and enter the key without putting it in shell history or source control:

```bash
read -rsp "Gemini API key: " GEMINI_API_KEY
echo
gcloud secrets create skyline-glide-gemini-api-key --replication-policy=automatic 2>/dev/null || true
printf '%s' "$GEMINI_API_KEY" | gcloud secrets versions add skyline-glide-gemini-api-key --data-file=-
unset GEMINI_API_KEY
```

Create separate deployment and runtime identities:

```bash
gcloud iam service-accounts create skyline-glide-deployer --display-name="Skyline Glide GitHub deployer"
gcloud iam service-accounts create skyline-glide-runtime --display-name="Skyline Glide Cloud Run runtime"
DEPLOY_SA="skyline-glide-deployer@$PROJECT_ID.iam.gserviceaccount.com"
RUNTIME_SA="skyline-glide-runtime@$PROJECT_ID.iam.gserviceaccount.com"

gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$DEPLOY_SA" --role="roles/run.admin"
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$DEPLOY_SA" --role="roles/artifactregistry.writer"
gcloud projects add-iam-policy-binding "$PROJECT_ID" \
  --member="serviceAccount:$DEPLOY_SA" --role="roles/serviceusage.serviceUsageAdmin"
gcloud iam service-accounts add-iam-policy-binding "$RUNTIME_SA" \
  --member="serviceAccount:$DEPLOY_SA" --role="roles/iam.serviceAccountUser"
gcloud secrets add-iam-policy-binding skyline-glide-gemini-api-key \
  --member="serviceAccount:$RUNTIME_SA" --role="roles/secretmanager.secretAccessor"
```

## 2. Configure GitHub Actions authentication

Use Workload Identity Federation (recommended; no downloadable service-account key). The following creates a GitHub OIDC trust restricted to this repository:

```bash
PROJECT_NUMBER="$(gcloud projects describe "$PROJECT_ID" --format='value(projectNumber)')"
POOL_ID="github-actions"
PROVIDER_ID="skyline-glide"
gcloud iam workload-identity-pools create "$POOL_ID" \
  --project="$PROJECT_ID" --location="global" \
  --display-name="GitHub Actions"
gcloud iam workload-identity-pools providers create-oidc "$PROVIDER_ID" \
  --project="$PROJECT_ID" --location="global" \
  --workload-identity-pool="$POOL_ID" \
  --display-name="Skyline Glide repository" \
  --issuer-uri="https://token.actions.githubusercontent.com" \
  --attribute-mapping="google.subject=assertion.sub,attribute.repository=assertion.repository" \
  --attribute-condition="assertion.repository == 'yuanjing-sudo/Skyline-glide'"
gcloud iam service-accounts add-iam-policy-binding "$DEPLOY_SA" \
  --project="$PROJECT_ID" \
  --role="roles/iam.workloadIdentityUser" \
  --member="principalSet://iam.googleapis.com/projects/$PROJECT_NUMBER/locations/global/workloadIdentityPools/$POOL_ID/attribute.repository/yuanjing-sudo/Skyline-glide"
```

In GitHub, open **Settings → Secrets and variables → Actions → New repository secret** and add:

| Secret | Value |
|---|---|
| `GCP_PROJECT_ID` | Your Google Cloud project ID |
| `GCP_WORKLOAD_IDENTITY_PROVIDER` | `projects/PROJECT_NUMBER/locations/global/workloadIdentityPools/github-actions/providers/skyline-glide` |
| `GCP_SERVICE_ACCOUNT` | `skyline-glide-deployer@PROJECT_ID.iam.gserviceaccount.com` |
| `GCP_RUNTIME_SERVICE_ACCOUNT` | `skyline-glide-runtime@PROJECT_ID.iam.gserviceaccount.com` |

The workflow expects the Secret Manager secret and both service accounts to exist before deployment. Keep the Gemini key only in Secret Manager. Never add it as a GitHub Actions variable or a `VITE_*` variable.

## 3. Deploy

1. Push this configuration to the repository's `main` branch.
2. In GitHub, open **Actions → Deploy Skyline Glide to Google Cloud Run**.
3. Select **Run workflow**, choose a region (default: `asia-northeast1`) and service name (`skyline-glide`), then run it.
4. Open the Cloud Run service URL printed in the workflow log.

The workflow builds the Docker image, pushes it to Artifact Registry, deploys the service publicly, and connects the Gemini key from Secret Manager at runtime.

## 4. Connect GitHub Pages (optional)

The simplest setup is to use the Cloud Run URL directly: open the deployed `https://...run.app` app and Live World uses its same-origin API.

If you want the GitHub Pages site to launch Live World through Cloud Run:

1. Copy the Cloud Run service URL from the deploy workflow output (for example, `https://skyline-glide-xxxxx-an.a.run.app`).
2. In the GitHub repository, open **Settings → Secrets and variables → Actions → Variables**.
3. Create a repository variable named `VITE_GENIE_API_BASE` with the full Cloud Run URL. Do not add a trailing slash.
4. Re-run the **Build and deploy Skyline Glide to GitHub Pages** workflow so the frontend is rebuilt with that API URL.

The Express backend now handles CORS preflight requests from `https://yuanjing-sudo.github.io`. The Pages workflow reads the repository variable during its build. Without this variable, the Pages app calls its own static origin and cannot create sessions.

## 5. Verify

Open these endpoints on the deployed Cloud Run service:

- `/` — Skyline Glide app
- `/api/health` — should return `{"ok":true}`

The health endpoint verifies the web service. A real Live World launch also depends on Gemini API access, billing/quota, and model availability for the key. If launch fails, check the Cloud Run request logs for `POST /api/genie/session` and the browser console/network panel for any failed `OPTIONS` preflight request.

## 5. Costs and security notes

- Cloud Run is configured with minimum instances `0` and maximum instances `3`, so idle compute can scale down. Artifact Registry storage, image builds, network egress, and Gemini usage may still cost money.
- The app is deployed with public access because players need to open it without Google sign-in. Do not use the Cloud Run URL as a private admin endpoint.
- The API key stays server-side in Secret Manager. The backend creates short-lived interaction auth tokens for the browser; those tokens are not the API key.
- The session-creation endpoint is public. If you share the service URL widely, add user authentication and per-user quotas before treating it as a production public service.
- The GitHub Pages app is still its own static deployment and cannot call a server-side API hosted at a different origin by itself. Use the Cloud Run app URL for the fully integrated app + Live World experience. The Pages site is not changed by this workflow.
