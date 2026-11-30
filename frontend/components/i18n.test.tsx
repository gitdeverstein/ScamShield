import { act, fireEvent, render, screen } from "@testing-library/react";
import { hydrateRoot } from "react-dom/client";
import { renderToString } from "react-dom/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import ScanResultInner from "@/app/scan/[id]/ScanResultInner";
import Home from "@/app/page";
import FindingsList from "@/components/FindingsList";
import Header from "@/components/Header";
import HistoryList from "@/components/HistoryList";
import LanguageSwitch from "@/components/LanguageSwitch";
import ReportForm from "@/components/ReportForm";
import TrendingView from "@/components/TrendingView";
import VerdictCard from "@/components/VerdictCard";
import { getScan, postScanQr } from "@/lib/api";
import { AuthContext } from "@/lib/auth";
import { LanguageProvider } from "@/lib/i18n";
import { LANGUAGE_STORAGE_KEY, setLanguage } from "@/lib/i18n/store";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn(), replace: vi.fn() }),
  useParams: () => ({ id: "s1" }),
}));

beforeEach(() => {
  window.localStorage.clear();
  document.documentElement.lang = "";
});

afterEach(() => {
  vi.unstubAllGlobals();
});

function inApp(children: React.ReactNode) {
  return render(<LanguageProvider>{children}</LanguageProvider>);
}

// Answers every request with a body that depends on Accept-Language.
function stubByLanguage(body: (lang: string, url: string) => unknown) {
  const mock = vi.fn(async (url: string, init?: RequestInit) => {
    const headers = init?.headers as Record<string, string>;
    return new Response(
      JSON.stringify(body(headers["Accept-Language"], url)),
      { status: 200 }
    );
  });
  vi.stubGlobal("fetch", mock as unknown as typeof fetch);
  return mock;
}

function sentLanguages(mock: ReturnType<typeof stubByLanguage>) {
  return mock.mock.calls.map(
    ([, init]) =>
      (init?.headers as Record<string, string>)["Accept-Language"]
  );
}

const SCAN = (lang: string) => ({
  scan_id: "s1",
  type: "url",
  risk_score: 80,
  verdict: "dangerous",
  summary: lang === "fr" ? "Résumé du serveur" : "Server summary",
  findings: [],
  redirect_chain: [],
  notes: [],
});

describe("language switch", () => {
  it("is French by default and sets <html lang> and the title", () => {
    inApp(<LanguageSwitch />);
    expect(screen.getByRole("group", { name: "Langue" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Français" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(document.documentElement.lang).toBe("fr");
    expect(document.title).toContain("Vérifiez avant de payer");
  });

  it("uses real buttons and switches both ways", () => {
    inApp(<LanguageSwitch />);
    const english = screen.getByRole("button", { name: "English" });
    // Native buttons are focusable and work with Enter and Space.
    expect(english.tagName).toBe("BUTTON");
    english.focus();
    expect(english).toHaveFocus();
    fireEvent.click(english);
    expect(english).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("group", { name: "Language" })).toBeInTheDocument();
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toContain("Check before you pay");
    fireEvent.click(screen.getByRole("button", { name: "Français" }));
    expect(document.documentElement.lang).toBe("fr");
  });

  it("persists the choice across a new visit", () => {
    const first = inApp(<LanguageSwitch />);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(window.localStorage.getItem(LANGUAGE_STORAGE_KEY)).toBe("en");
    first.unmount();
    document.documentElement.lang = "fr";
    inApp(<LanguageSwitch />);
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(document.documentElement.lang).toBe("en");
  });

  it("ignores an unknown stored value", () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "de");
    inApp(<LanguageSwitch />);
    expect(document.documentElement.lang).toBe("fr");
  });

  it("still switches when storage refuses to write", () => {
    const spy = vi
      .spyOn(window.localStorage, "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    // jsdom may define setItem on the prototype instead of the object.
    const protoSpy = vi
      .spyOn(Object.getPrototypeOf(window.localStorage), "setItem")
      .mockImplementation(() => {
        throw new Error("blocked");
      });
    inApp(<LanguageSwitch />);
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(document.documentElement.lang).toBe("en");
    expect(screen.getByRole("button", { name: "English" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    spy.mockRestore();
    protoSpy.mockRestore();
    // A successful write forgets the in-memory fallback.
    act(() => setLanguage("fr"));
  });

  it("hydrates the French server HTML, then applies a stored English choice", async () => {
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
    const tree = (
      <LanguageProvider>
        <VerdictCard verdict="safe" riskScore={10} />
      </LanguageProvider>
    );
    const container = document.createElement("div");
    container.innerHTML = renderToString(tree);
    expect(container.textContent).toContain("Rien d’inquiétant");
    document.body.appendChild(container);
    const onRecoverableError = vi.fn();
    const consoleError = vi.spyOn(console, "error");
    const root = await act(async () =>
      hydrateRoot(container, tree, { onRecoverableError })
    );
    expect(container.textContent).toContain("Looks safe so far");
    expect(onRecoverableError).not.toHaveBeenCalled();
    expect(consoleError).not.toHaveBeenCalled();
    consoleError.mockRestore();
    act(() => root.unmount());
    container.remove();
  });
});

describe("French rendering", () => {
  it("renders the header and switches its labels", () => {
    inApp(
      <AuthContext.Provider
        value={{
          user: { id: "a", email: "admin@example.com", role: "admin" },
          loading: false,
          refresh: () => Promise.resolve(),
          logout: () => Promise.resolve(),
        }}
      >
        <Header />
      </AuthContext.Provider>
    );
    for (const name of [
      "Vérifier",
      "Tendances",
      "Signaler",
      "Historique",
      "Clés API",
      "Administration",
    ]) {
      expect(screen.getByRole("link", { name })).toBeInTheDocument();
    }
    expect(
      screen.getByRole("button", { name: "Ouvrir le menu" })
    ).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("link", { name: "Check" })).toBeInTheDocument();
  });

  it("renders the checker and re-translates a visible error", () => {
    inApp(
      <>
        <LanguageSwitch />
        <Home />
      </>
    );
    fireEvent.click(screen.getByRole("button", { name: "Vérifier" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Saisissez ou collez d’abord quelque chose à vérifier."
    );
    expect(screen.getByLabelText("Lien à vérifier")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(screen.getByRole("alert")).toHaveTextContent(
      "Please type or paste something to check first."
    );
  });

  it("renders the verdict card, including aria texts", () => {
    inApp(<VerdictCard verdict="suspicious" riskScore={45} />);
    expect(screen.getByText("Soyez prudent")).toBeInTheDocument();
    const bar = screen.getByRole("progressbar", { name: "Score de risque" });
    expect(bar.getAttribute("aria-valuetext")).toMatch(
      /^Soyez prudent\. Score de risque\s: 45 sur 100\.$/
    );
    expect(
      screen.getByRole("region", { name: /Verdict\s*: Soyez prudent/ })
    ).toBeInTheDocument();
  });

  it("translates rule codes and keeps the code visible", () => {
    inApp(
      <FindingsList
        findings={[
          { rule_code: "NO_HTTPS", severity: 10, explanation: "Explication." },
        ]}
      />
    );
    expect(screen.getByText("Détails techniques")).toBeInTheDocument();
    expect(
      screen.getByText(/Connexion non sécurisée.*NO_HTTPS \(poids 10\)/)
    ).toBeInTheDocument();
  });

  it("renders history rows with a French date", () => {
    inApp(
      <HistoryList
        items={[
          {
            id: "1",
            type: "upi",
            risk_score: 80,
            verdict: "dangerous",
            created_at: "2026-10-12T10:00:00",
          },
        ]}
      />
    );
    expect(screen.getByText("Identifiant UPI")).toBeInTheDocument();
    expect(screen.getByText("Probablement une arnaque")).toBeInTheDocument();
    expect(screen.getByText(/12\/10\/2026/)).toBeInTheDocument();
  });

  it("renders the report form with translated scam types and same codes", () => {
    inApp(<ReportForm />);
    const option = screen.getByRole("option", {
      name: "Arnaque à la loterie ou au cadeau",
    });
    expect(option).toHaveValue("lottery");
    expect(
      screen.getByRole("button", { name: "Envoyer le signalement" })
    ).toBeInTheDocument();
  });

  it("refetches campaigns and translates codes after a switch", async () => {
    const mock = stubByLanguage((lang) => [
      {
        title: lang === "fr" ? "Campagne KYC" : "KYC campaign",
        scam_type: "fake_kyc",
        report_count: 1,
        last_seen: "2026-10-12T10:00:00Z",
        sample_targets: ["evil.example"],
      },
    ]);
    const { container } = inApp(
      <>
        <LanguageSwitch />
        <TrendingView />
      </>
    );
    expect(await screen.findByText("Campagne KYC")).toBeInTheDocument();
    expect(screen.getByText("1 signalement")).toBeInTheDocument();
    expect(screen.getByText("evil[.]example")).toBeInTheDocument();
    expect(container.querySelector("a")).toBeNull();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(await screen.findByText("KYC campaign")).toBeInTheDocument();
    expect(screen.getByText("1 report")).toBeInTheDocument();
    expect(sentLanguages(mock)).toEqual(["fr", "en"]);
  });

  it("refetches the scan result after a switch", async () => {
    const mock = stubByLanguage(SCAN);
    inApp(
      <>
        <LanguageSwitch />
        <ScanResultInner />
      </>
    );
    expect(await screen.findByText("Résumé du serveur")).toBeInTheDocument();
    expect(screen.getByText("Que faire")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "English" }));
    expect(await screen.findByText("Server summary")).toBeInTheDocument();
    expect(screen.getByText("What to do")).toBeInTheDocument();
    expect(sentLanguages(mock)).toEqual(["fr", "en"]);
  });

  it("keeps the shown result when the refresh fails", async () => {
    const mock = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(JSON.stringify(SCAN("fr")), { status: 200 })
      )
      .mockResolvedValue(new Response(null, { status: 429 }));
    vi.stubGlobal("fetch", mock as unknown as typeof fetch);
    inApp(
      <>
        <LanguageSwitch />
        <ScanResultInner />
      </>
    );
    expect(await screen.findByText("Résumé du serveur")).toBeInTheDocument();
    await act(async () => {
      fireEvent.click(screen.getByRole("button", { name: "English" }));
    });
    expect(mock).toHaveBeenCalledTimes(2);
    expect(screen.getByText("Résumé du serveur")).toBeInTheDocument();
    expect(screen.queryByRole("alert")).toBeNull();
  });
});

describe("Accept-Language header", () => {
  it("follows the stored choice on JSON and upload requests", async () => {
    const mock = stubByLanguage(SCAN);
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "fr");
    await getScan("s1");
    await postScanQr(new File(["x"], "qr.png", { type: "image/png" }));
    window.localStorage.setItem(LANGUAGE_STORAGE_KEY, "en");
    await getScan("s1");
    await postScanQr(new File(["x"], "qr.png", { type: "image/png" }));
    expect(sentLanguages(mock)).toEqual(["fr", "fr", "en", "en"]);
  });

  it("uses the page language when nothing was chosen", async () => {
    const mock = stubByLanguage(SCAN);
    document.documentElement.lang = "fr";
    await getScan("s1");
    document.documentElement.lang = "";
    await getScan("s1");
    expect(sentLanguages(mock)).toEqual(["fr", "en"]);
  });
});
