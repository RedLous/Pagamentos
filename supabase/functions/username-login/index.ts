const jsonHeaders = {
  "Content-Type": "application/json",
  "Cache-Control": "no-store",
  "Pragma": "no-cache",
  "Vary": "Origin",
};

function response(
  status: number,
  payload: Record<string, unknown>,
  origin: string,
  allowedOrigin: string,
) {
  const headers = new Headers(jsonHeaders);
  if (origin && origin === allowedOrigin) {
    headers.set("Access-Control-Allow-Origin", origin);
    headers.set(
      "Access-Control-Allow-Headers",
      "authorization, apikey, x-client-info, content-type",
    );
    headers.set("Access-Control-Allow-Methods", "POST, OPTIONS");
  }
  return new Response(JSON.stringify(payload), { status, headers });
}

Deno.serve(async (request: Request) => {
  const origin = request.headers.get("origin") ?? "";
  const allowedOrigin = Deno.env.get("APP_ORIGIN") ?? "";

  if (request.method === "OPTIONS") {
    if (!origin || origin !== allowedOrigin) {
      return new Response("Origin not allowed", { status: 403 });
    }
    return new Response("ok", {
      headers: {
        "Access-Control-Allow-Origin": origin,
        "Access-Control-Allow-Headers":
          "authorization, apikey, x-client-info, content-type",
        "Access-Control-Allow-Methods": "POST, OPTIONS",
        "Vary": "Origin",
      },
    });
  }

  if (request.method !== "POST") {
    return response(405, { error: "Method not allowed" }, origin, allowedOrigin);
  }
  if (!origin || origin !== allowedOrigin) {
    return response(403, { error: "Origin not allowed" }, origin, allowedOrigin);
  }

  const projectUrl = Deno.env.get("SUPABASE_URL");
  const publicKey = Deno.env.get("SUPABASE_ANON_KEY");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  if (!projectUrl || !publicKey || !serviceRoleKey) {
    return response(500, { error: "Function is not configured" }, origin, allowedOrigin);
  }
  let body: { username?: unknown; password?: unknown };
  try {
    body = await request.json();
  } catch {
    return response(400, { error: "Invalid request" }, origin, allowedOrigin);
  }

  const username = typeof body.username === "string"
    ? body.username.trim().toLowerCase()
    : "";
  const password = typeof body.password === "string" ? body.password : "";
  if (!/^[a-z0-9._-]{3,50}$/.test(username) || password.length < 6 || password.length > 128) {
    return response(400, { error: "Invalid username or password" }, origin, allowedOrigin);
  }

  const profileUrl = new URL(`${projectUrl}/rest/v1/profiles`);
  profileUrl.searchParams.set("select", "email");
  profileUrl.searchParams.set("username", `eq.${username}`);
  profileUrl.searchParams.set("limit", "1");

  let email = `unknown-${crypto.randomUUID()}@example.com`;
  try {
    const profileResponse = await fetch(profileUrl, {
      headers: {
        apikey: serviceRoleKey,
        Authorization: `Bearer ${serviceRoleKey}`,
      },
    });
    if (!profileResponse.ok) {
      return response(503, { error: "Login temporarily unavailable" }, origin, allowedOrigin);
    }
    const profiles = await profileResponse.json();
    if (Array.isArray(profiles) && typeof profiles[0]?.email === "string") {
      email = profiles[0].email;
    }
  } catch {
    return response(503, { error: "Login temporarily unavailable" }, origin, allowedOrigin);
  }

  try {
    const authResponse = await fetch(
      `${projectUrl}/auth/v1/token?grant_type=password`,
      {
        method: "POST",
        headers: {
          apikey: publicKey,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({ email, password }),
      },
    );
    if (!authResponse.ok) {
      return response(401, { error: "Invalid username or password" }, origin, allowedOrigin);
    }

    const session = await authResponse.json();
    return response(200, {
      access_token: session.access_token,
      refresh_token: session.refresh_token,
    }, origin, allowedOrigin);
  } catch {
    return response(503, { error: "Login temporarily unavailable" }, origin, allowedOrigin);
  }
});
