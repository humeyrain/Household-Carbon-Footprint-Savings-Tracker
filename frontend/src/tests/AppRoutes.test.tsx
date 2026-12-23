// @vitest-environment jsdom

import {
  describe,
  it,
  expect,
  vi,
  beforeEach,
  afterEach,
} from "vitest";

import {
  render,
  screen,
  cleanup,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import {
  MemoryRouter,
  useLocation,
} from "react-router-dom";

import { AuthContext } from "../auth/AuthContext";

import type {
  AuthContextValue,
  AuthStatus,
} from "../auth/AuthContext";

import { AppRoutes } from "../routes/AppRoutes";

const user = {
  id: "test-user-id",
  email: "test@example.com",
};

const refreshSession = vi.fn(
  async () => {}
);

function LocationProbe() {
  const location = useLocation();

  return (
    <>
      <output data-testid="current-path">
        {location.pathname}
      </output>

      <output data-testid="previous-path">
        {location.state?.from ?? ""}
      </output>
    </>
  );
}

function renderRoute(
  path: string,
  status: AuthStatus,
  error: string | null = null
) {
  const context: AuthContextValue = {
    user: status === "authenticated" ? user : null,
    status,
    error,
    login: vi.fn(async () => {}),
    logout: vi.fn(async () => {}),
    refreshSession,
  };

  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={context}>
        <AppRoutes />
        <LocationProbe />
      </AuthContext.Provider>
    </MemoryRouter>
  );
}

const protectedPages = [
  ["/dashboard", "Dashboard"],
  ["/household", "Hane Bilgileri"],
  ["/consumption", "Tüketim Yönetimi"],
  ["/reports", "Karbon Raporları"],
  ["/comparison", "Tüketim Karşılaştırmaları"],
  ["/weather", "Erzurum Hava Durumu"],
  ["/advice", "Tasarruf Önerileri"],
  ["/goals", "Hedef Yönetimi"],
] as const;

beforeEach(() => {
  vi.clearAllMocks();
});

afterEach(() => {
  cleanup();
  vi.unstubAllEnvs();
});

describe("Application routing", () => {
  it("redirects anonymous users from home to login", async () => {
    renderRoute("/", "anonymous");

    expect(
      await screen.findByRole("heading", {
        name: "Giriş Yap",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("current-path")
    ).toHaveTextContent("/login");
  });

  it("redirects authenticated users from home to dashboard", async () => {
    renderRoute("/", "authenticated");

    expect(
      await screen.findByRole("heading", {
        name: "Dashboard",
      })
    ).toBeInTheDocument();

    expect(
      screen.getByTestId("current-path")
    ).toHaveTextContent("/dashboard");
  });

  it.each(protectedPages)(
    "protects %s from anonymous users",
    async (path, title) => {
      renderRoute(path, "anonymous");

      expect(
        await screen.findByRole("heading", {
          name: "Giriş Yap",
        })
      ).toBeInTheDocument();

      expect(
        screen.queryByRole("heading", {
          name: title,
        })
      ).not.toBeInTheDocument();

      expect(
        screen.getByTestId("current-path")
      ).toHaveTextContent("/login");
    }
  );

  it.each(protectedPages)(
    "allows authenticated users to access %s",
    async (path, title) => {
      renderRoute(path, "authenticated");

      expect(
        await screen.findByRole("heading", {
          name: title,
        })
      ).toBeInTheDocument();

      expect(
        screen.getByTestId("current-path")
      ).toHaveTextContent(path);
    }
  );

  it("redirects authenticated users away from login", async () => {
    renderRoute("/login", "authenticated");

    expect(
      await screen.findByRole("heading", {
        name: "Dashboard",
      })
    ).toBeInTheDocument();
  });

  it("redirects authenticated users away from registration", async () => {
    renderRoute("/register", "authenticated");

    expect(
      await screen.findByRole("heading", {
        name: "Dashboard",
      })
    ).toBeInTheDocument();
  });

  it("allows anonymous users to access registration", async () => {
    renderRoute("/register", "anonymous");

    expect(
      await screen.findByRole("heading", {
        name: "Kayıt Ol",
      })
    ).toBeInTheDocument();
  });

  it("displays loading while checking the session", () => {
    renderRoute("/dashboard", "loading");

    expect(
      screen.getByText("Oturum kontrol ediliyor...", { selector: '[role="status"]' })
    ).toHaveTextContent("Oturum kontrol ediliyor...");

    expect(
      screen.queryByRole("heading", {
        name: "Dashboard",
      })
    ).not.toBeInTheDocument();
  });

  it("displays connection errors without redirecting", () => {
    renderRoute(
      "/dashboard",
      "error",
      "Network failure"
    );

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent("Network failure");

    expect(
      screen.getByTestId("current-path")
    ).toHaveTextContent("/dashboard");
  });

  it("allows retrying a failed session check", async () => {
    renderRoute(
      "/dashboard",
      "error",
      "Network failure"
    );

    const browserUser = userEvent.setup();

    await browserUser.click(
      screen.getByRole("button", {
        name: "Tekrar dene",
      })
    );

    expect(refreshSession).toHaveBeenCalledTimes(1);
  });

  it("displays a not found page for unknown routes", () => {
    renderRoute("/unknown-page", "anonymous");

    expect(
      screen.getByRole("heading", {
        name: "404 - Sayfa Bulunamadi",
      })
    ).toBeInTheDocument();
  });

  it("preserves the requested protected page", async () => {
    renderRoute("/reports", "anonymous");

    await screen.findByRole("heading", {
      name: "Giriş Yap",
    });

    expect(
      screen.getByTestId("previous-path")
    ).toHaveTextContent("/reports");
  });

  it("does not expose system check in production", () => {
    vi.stubEnv("DEV", false);

    renderRoute("/system-check", "anonymous");

    expect(
      screen.getByRole("heading", {
        name: "404 - Sayfa Bulunamadi",
      })
    ).toBeInTheDocument();
  });
});





