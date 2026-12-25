import { useState, useSyncExternalStore } from "react";

interface BeforeInstallPromptEvent extends Event {
  prompt(): Promise<{ outcome: "accepted" | "dismissed" }>;
}

// Das Event kann vor dem ersten Rendern kommen, deshalb wird es auf Modulebene abgefangen.
let installPrompt: BeforeInstallPromptEvent | null = null;
let installed =
  matchMedia("(display-mode: standalone)").matches ||
  (navigator as Navigator & { standalone?: boolean }).standalone === true;
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((listener) => listener());
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

addEventListener("beforeinstallprompt", (event) => {
  event.preventDefault();
  installPrompt = event as BeforeInstallPromptEvent;
  notify();
});
addEventListener("appinstalled", () => {
  installPrompt = null;
  installed = true;
  notify();
});

// iPads geben sich als Mac aus, haben aber einen Touchscreen.
const isIOS =
  /iPhone|iPad|iPod/.test(navigator.userAgent) ||
  (navigator.userAgent.includes("Macintosh") && navigator.maxTouchPoints > 1);

export function InstallButton() {
  const prompt = useSyncExternalStore(subscribe, () => installPrompt);
  const isInstalled = useSyncExternalStore(subscribe, () => installed);
  const [showHelp, setShowHelp] = useState(false);

  if (isInstalled) return null;

  async function install() {
    if (!prompt) return setShowHelp(true);
    // Ein Prompt darf nur einmal verwendet werden.
    installPrompt = null;
    notify();
    await prompt.prompt();
  }

  return (
    <div className="space-y-3">
      <button
        type="button"
        onClick={install}
        className="w-full cursor-pointer rounded-xl border border-sky-300/40 px-5 py-3 font-medium text-sky-100 hover:bg-sky-900"
      >
        Als App installieren
      </button>
      {showHelp && (
        <p role="status" className="text-sm text-sky-200">
          {isIOS
            ? "Tippe auf „Teilen“ und dann auf „Zum Home-Bildschirm“."
            : "Öffne das Browsermenü und wähle „App installieren“ oder „Zum Startbildschirm hinzufügen“. Falls der Eintrag fehlt, nutze Chrome oder Edge."}
        </p>
      )}
    </div>
  );
}
