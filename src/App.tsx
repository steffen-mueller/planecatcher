import { useEffect, useState } from "react";
import { authClient } from "./auth-client";
import { InstallButton } from "./InstallButton";

const primaryButton =
  "w-full cursor-pointer rounded-xl bg-sky-300 px-5 py-3 font-semibold text-sky-950 hover:bg-sky-200 disabled:cursor-wait disabled:opacity-60";

export function App() {
  const { data: session, isPending, error } = authClient.useSession();

  return (
    <main className="flex min-h-dvh items-center justify-center bg-sky-950 p-6 text-white">
      <div className="w-full max-w-sm space-y-6 text-center">
        <img src="/icon.svg" alt="" className="mx-auto size-24" />
        <h1 className="text-4xl font-bold">Planecatcher</h1>
        {isPending ? (
          <p className="text-sky-200">Lädt …</p>
        ) : error ? (
          <p role="alert" className="text-amber-200">Der Server ist gerade nicht erreichbar.</p>
        ) : session ? (
          <Welcome email={session.user.email} />
        ) : (
          <Login />
        )}
        <InstallButton />
      </div>
    </main>
  );
}

function Login() {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(() => {
    const failed = new URLSearchParams(location.search).has("error");
    return failed ? "Die Anmeldung hat nicht geklappt. Bitte versuche es noch einmal." : null;
  });

  async function signIn() {
    setBusy(true);
    setError(null);
    const result = await authClient.signIn.social({
      provider: "google",
      callbackURL: "/",
      errorCallbackURL: "/",
    });
    if (result.error) {
      setError("Die Anmeldung konnte nicht gestartet werden.");
      setBusy(false);
    }
  }

  async function devSignIn() {
    setBusy(true);
    const res = await fetch("/api/dev/login", { method: "POST" }).catch(() => null);
    if (res?.ok) return location.replace("/");
    setError("Der Test-Login hat nicht geklappt. Läuft die Migration?");
    setBusy(false);
  }

  return (
    <div className="space-y-4">
      <p className="text-sky-200">Melde dich an, um Flugzeuge zu sammeln.</p>
      {error && <p role="alert" className="text-amber-200">{error}</p>}
      <button type="button" onClick={signIn} disabled={busy} className={primaryButton}>
        Mit Google anmelden
      </button>
      {import.meta.env.DEV && (
        <button
          type="button"
          onClick={devSignIn}
          disabled={busy}
          className="w-full cursor-pointer rounded-xl border border-dashed border-amber-200 px-5 py-3 text-amber-200"
        >
          Als Testpilot anmelden (nur lokal)
        </button>
      )}
    </div>
  );
}

function Welcome({ email }: { email: string }) {
  const [message, setMessage] = useState("Lädt …");

  useEffect(() => {
    const controller = new AbortController();
    fetch("/api/hello", { signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) throw new Error(String(res.status));
        const body = (await res.json()) as { message: string };
        setMessage(body.message);
      })
      .catch(() => {
        if (!controller.signal.aborted) setMessage("Die Begrüßung konnte nicht geladen werden.");
      });
    return () => controller.abort();
  }, []);

  return (
    <div className="space-y-4">
      <p className="text-2xl">{message}</p>
      <p className="text-sm text-sky-200">Angemeldet als {email}</p>
      <button type="button" onClick={() => authClient.signOut()} className={primaryButton}>
        Abmelden
      </button>
    </div>
  );
}
