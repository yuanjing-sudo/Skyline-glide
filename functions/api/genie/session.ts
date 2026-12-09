interface Env {
  GEMINI_API_KEY?: string;
}

interface PagesContext {
  request: Request;
  env: Env;
}

type RateBucket = { count: number; resetAt: number };
const rateBuckets = new Map<string, RateBucket>();
const WINDOW_MS = 10 * 60 * 1000;
const LIMIT = 4;

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
    },
  });
}

async function readGoogleError(response: Response): Promise<string> {
  try {
    const body = await response.json() as { error?: { message?: string } };
    return body.error?.message || `Google Gemini API returned HTTP ${response.status}.`;
  } catch {
    return `Google Gemini API returned HTTP ${response.status}.`;
  }
}

export async function onRequestGet(): Promise<Response> {
  return json({ error: "Use POST to create a Live World session." }, 405);
}

export async function onRequestPost({ request, env }: PagesContext): Promise<Response> {
  // The API is intentionally same-origin: the Cloudflare Pages site calls its own
  // /api route. Reject cross-origin browser requests rather than enabling CORS.
  const origin = request.headers.get("Origin");
  if (origin && origin !== new URL(request.url).origin) {
    return json({ error: "Cross-origin requests are not allowed." }, 403);
  }

  const clientIp = request.headers.get("CF-Connecting-IP") || "unknown";
  const now = Date.now();
  const bucket = rateBuckets.get(clientIp);
  if (!bucket || now >= bucket.resetAt) {
    rateBuckets.set(clientIp, { count: 1, resetAt: now + WINDOW_MS });
  } else if (bucket.count >= LIMIT) {
    return json({ error: "Too many Live World launch attempts. Please wait a few minutes and try again." }, 429);
  } else {
    bucket.count += 1;
  }

  if (rateBuckets.size > 1000) {
    for (const [ip, entry] of rateBuckets) {
      if (now >= entry.resetAt) rateBuckets.delete(ip);
    }
  }

  const apiKey = env.GEMINI_API_KEY;
  if (!apiKey) {
    return json({ error: "Live World is not configured yet. The site owner must add GEMINI_API_KEY as a Cloudflare Pages secret." }, 503);
  }

  try {
    const createResponse = await fetch("https://generativelanguage.googleapis.com/v1beta/interactions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({ model: "models/genie-4" }),
    });

    if (!createResponse.ok) {
      return json({ error: await readGoogleError(createResponse) }, createResponse.status);
    }

    const interaction = await createResponse.json() as { id?: string };
    if (!interaction.id) {
      return json({ error: "Gemini created a response without an interaction ID." }, 502);
    }

    const tokenResponse = await fetch(
      `https://generativelanguage.googleapis.com/v1beta/interactions/${encodeURIComponent(interaction.id)}/auth_tokens`,
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": apiKey,
        },
        body: "{}",
      },
    );

    if (!tokenResponse.ok) {
      return json({ error: await readGoogleError(tokenResponse) }, tokenResponse.status);
    }

    const token = await tokenResponse.json() as { auth_token?: string };
    if (!token.auth_token) {
      return json({ error: "Gemini did not return a temporary Live World access token." }, 502);
    }

    return json({ interactionId: interaction.id, authToken: token.auth_token });
  } catch {
    return json({ error: "The Live World service could not reach Gemini. Please try again shortly." }, 502);
  }
}
