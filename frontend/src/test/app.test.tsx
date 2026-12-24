import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { ThemeToggle } from "../components/ui";
import { AuthProvider } from "../context/AuthContext";
import { ThemeProvider } from "../context/ThemeContext";
import { ToastProvider } from "../context/ToastContext";
import { WorkspaceProvider } from "../context/WorkspaceContext";
import { AppRouter } from "../routes/AppRouter";

const MOCK_USER = {
  id: "11111111-1111-4111-8111-111111111111",
  email: "alex@secureflow.dev",
  name: "Alex Rivera",
  emailVerifiedAt: "2026-12-25T00:00:00.000Z",
  createdAt: "2026-12-25T00:00:00.000Z",
  updatedAt: "2026-12-25T00:00:00.000Z",
};

function mockFetch(handlers: {
  me?: Response;
  health?: Response | Error;
}) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async (input) => {
    const url = typeof input === "string" ? input : input.toString();
    if (url.endsWith("/api/v1/users/me")) {
      return (
        handlers.me ??
        new Response(
          JSON.stringify({
            error: { code: "UNAUTHORIZED", message: "Authentication required" },
          }),
          { status: 401, headers: { "Content-Type": "application/json" } },
        )
      );
    }
    if (url.endsWith("/api/v1/health")) {
      if (handlers.health instanceof Error) {
        throw handlers.health;
      }
      return (
        handlers.health ??
        new Response(
          JSON.stringify({
            status: "ok",
            database: "connected",
            timestamp: "2026-12-25T00:00:00.000Z",
          }),
          { status: 200, headers: { "Content-Type": "application/json" } },
        )
      );
    }
    if (url.endsWith("/api/v1/workspaces")) {
      return new Response(JSON.stringify({ workspaces: [] }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    }
    return new Response(JSON.stringify({}), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  });
}

function renderApp(initialPath = "/") {
  window.history.pushState({}, "", initialPath);
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <ToastProvider>
          <AuthProvider>
            <WorkspaceProvider>
              <AppRouter />
            </WorkspaceProvider>
          </AuthProvider>
        </ToastProvider>
      </ThemeProvider>
    </QueryClientProvider>,
  );
}

describe("SecureFlow Phase 2 & 3 Frontend", () => {
  beforeEach(() => {
    window.localStorage.clear();
    document.documentElement.classList.remove("dark");
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("toggles between light and dark theme and persists preference", () => {
    render(
      <ThemeProvider>
        <ThemeToggle />
      </ThemeProvider>,
    );

    const toggle = screen.getByRole("button", { name: /switch to dark mode/i });
    fireEvent.click(toggle);

    expect(document.documentElement.classList.contains("dark")).toBe(true);
    expect(window.localStorage.getItem("secureflow-theme")).toBe("dark");
    expect(
      screen.getByRole("button", { name: /switch to light mode/i }),
    ).toBeInTheDocument();
  });

  it("renders the public homepage with required hero copy and FAQ toggle", () => {
    mockFetch({});
    renderApp("/");

    expect(
      screen.getByRole("heading", { name: /build secure\.\s*deploy confidently\./i }),
    ).toBeInTheDocument();
    expect(
      screen.getByText(
        "Automate security testing across your entire software development lifecycle.",
      ),
    ).toBeInTheDocument();

    const faqButton = screen.getByRole("button", {
      name: /can developers bypass the security gate/i,
    });
    fireEvent.click(faqButton);
    expect(faqButton).toHaveAttribute("aria-expanded", "true");
  });

  it("redirects unauthenticated visitors from /app/overview to /login", async () => {
    mockFetch({});
    renderApp("/app/overview");

    await waitFor(() => {
      expect(
        screen.getByRole("heading", { name: /sign in to secureflow/i }),
      ).toBeInTheDocument();
    });
  });

  it("renders the protected application shell and live health when authenticated", async () => {
    mockFetch({
      me: new Response(JSON.stringify({ user: MOCK_USER }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
    });

    renderApp("/app/overview");

    await waitFor(() => {
      expect(
        screen.getByRole("navigation", { name: /application sidebar/i }),
      ).toBeInTheDocument();
      expect(screen.getByText("connected")).toBeInTheDocument();
      expect(screen.getByText("Alex Rivera")).toBeInTheDocument();
    });
  });

  it("shows honest error state when health endpoint is unreachable", async () => {
    mockFetch({
      me: new Response(JSON.stringify({ user: MOCK_USER }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      }),
      health: new Error("Network error"),
    });

    renderApp("/app/overview");

    await waitFor(
      () => {
        expect(screen.getByText("Backend API unreachable")).toBeInTheDocument();
      },
      { timeout: 3000 },
    );
  });
});
