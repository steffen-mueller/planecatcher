import { readdirSync, readFileSync } from "node:fs";
import { Miniflare } from "miniflare";
import { afterAll, afterEach, beforeAll, beforeEach, expect, test, vi } from "vitest";
import app from "./index";

// Spielt den echten Login-Ablauf gegen eine lokale D1 durch. Nur Google selbst ist simuliert.
const ORIGIN = "http://localhost:5173";
let mf: Miniflare;
let env: Env;

beforeAll(async () => {
  mf = new Miniflare({
    workers: [
      {
        config: {
          name: "test",
          compatibilityDate: "2026-12-01",
          env: { DB: { type: "d1", id: "test" } },
          manifest: {
            mainModule: "index.js",
            modules: { "index.js": { type: "esm", contents: "export default {}" } },
          },
        },
      },
    ],
  });
  env = {
    DB: (await mf.getD1Database("DB")) as unknown as Env["DB"],
    BETTER_AUTH_SECRET: "test-secret-test-secret-test-secret-123",
    GOOGLE_CLIENT_ID: "test-client",
    GOOGLE_CLIENT_SECRET: "test-client-secret",
  };
  for (const name of readdirSync("drizzle").filter((f) => f.endsWith(".sql")).sort()) {
    for (const sql of readFileSync(`drizzle/${name}`, "utf8").split("--> statement-breakpoint")) {
      await env.DB.prepare(sql).run();
    }
  }
}, 30_000);

beforeEach(async () => {
  await env.DB.batch(
    ["session", "account", "verification", "user"].map((t) => env.DB.prepare(`DELETE FROM "${t}"`)),
  );
});
afterEach(() => vi.unstubAllGlobals());
afterAll(() => mf?.dispose());

const cookies = (res: Response) =>
  res.headers.getSetCookie().map((cookie) => cookie.split(";")[0]).join("; ");

async function login(email: string) {
  const start = await app.request(
    `${ORIGIN}/api/auth/sign-in/social`,
    {
      method: "POST",
      headers: { "content-type": "application/json", origin: ORIGIN },
      body: JSON.stringify({ provider: "google", callbackURL: "/", errorCallbackURL: "/" }),
    },
    env,
  );
  expect(start.status).toBe(200);
  const { url } = (await start.json()) as { url: string };
  const google = new URL(url);
  expect(google.hostname).toBe("accounts.google.com");
  expect(google.searchParams.get("redirect_uri")).toBe(`${ORIGIN}/api/auth/callback/google`);

  const encode = (value: object) => Buffer.from(JSON.stringify(value)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const claims = {
    iss: "https://accounts.google.com", aud: "test-client", sub: email, iat: now, exp: now + 3600,
    email, email_verified: true, name: "Testperson",
  };
  vi.stubGlobal("fetch", async (input: RequestInfo | URL) => {
    const target = input instanceof Request ? input.url : String(input);
    if (target !== "https://oauth2.googleapis.com/token") throw new Error(`Unerwarteter Aufruf: ${target}`);
    return Response.json({
      access_token: "access", token_type: "Bearer", expires_in: 3600,
      id_token: `${encode({ alg: "RS256" })}.${encode(claims)}.c2ln`,
    });
  });
  const state = encodeURIComponent(google.searchParams.get("state")!);
  return app.request(
    `${ORIGIN}/api/auth/callback/google?code=code&state=${state}`,
    { headers: { cookie: cookies(start) } },
    env,
  );
}

const hello = (cookie: string) =>
  app.request(`${ORIGIN}/api/hello`, { headers: { cookie } }, env);
const userCount = () => env.DB.prepare('SELECT count(*) AS n FROM "user"').first<number>("n");

test("ohne Login gibt es keinen Zugriff", async () => {
  expect((await hello("")).status).toBe(401);
});

test("ein Google-Konto kann sich wiederholt anmelden, ohne doppelt angelegt zu werden", async () => {
  await login("test@example.com");
  const res = await login("test@example.com");
  expect(res.headers.get("location")).toBe("/");
  const greeting = await hello(cookies(res));
  expect(await greeting.json()).toEqual({ message: "Hallo Testperson!" });
  expect(await userCount()).toBe(1);
});

test("der lokale Test-Login funktioniert wiederholt mit demselben Nutzer", async () => {
  const devLogin = () => app.request(`${ORIGIN}/api/dev/login`, { method: "POST" }, env);
  await devLogin();
  const greeting = await hello(cookies(await devLogin()));
  expect(await greeting.json()).toEqual({ message: "Hallo Testpilot!" });
  expect(await userCount()).toBe(1);
});
