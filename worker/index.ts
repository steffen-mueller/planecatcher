import { Hono } from "hono";
import { createAuth } from "./auth";

const app = new Hono<{ Bindings: Env }>();

app.on(["GET", "POST"], "/api/auth/*", (c) =>
  createAuth(c.env, new URL(c.req.url).origin).handler(c.req.raw),
);

// Lokaler Test-Login ohne Google. Vite entfernt den Block aus dem veröffentlichten Build, die CI prüft das.
if (import.meta.env.DEV) {
  app.post("/api/dev/login", async (c) => {
    const auth = createAuth(c.env, new URL(c.req.url).origin);
    const credentials = { email: "testpilot@example.com", password: "nur-lokal-testpilot" };
    const signIn = await auth.api.signInEmail({ body: credentials, asResponse: true });
    if (signIn.ok) return signIn;
    return auth.api.signUpEmail({ body: { ...credentials, name: "Testpilot" }, asResponse: true });
  });
}

app.get("/api/hello", async (c) => {
  const auth = createAuth(c.env, new URL(c.req.url).origin);
  const session = await auth.api.getSession({ headers: c.req.raw.headers });
  if (!session) return c.json({ error: "unauthorized" }, 401);
  return c.json({ message: `Hallo ${session.user.name}!` });
});

app.all("/api/*", (c) => c.json({ error: "not_found" }, 404));

export default app;
