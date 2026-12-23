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
  fireEvent,
  waitFor,
  act,
} from "@testing-library/react";

import userEvent from "@testing-library/user-event";
import "@testing-library/jest-dom/vitest";

import {
  MemoryRouter,
  Routes,
  Route,
} from "react-router-dom";

import { RegisterPage } from "../pages/RegisterPage";
import { LoginPage } from "../pages/LoginPage";
import { AuthProvider } from "../auth/AuthProvider";
import { GuestRoute } from "../routes/GuestRoute";

import {
  registerUser,
  loginUser,
  getCurrentUser,
} from "../services/authApi";

import { ApiError } from "../services/apiClient";

vi.mock("../services/authApi", () => ({
  registerUser: vi.fn(),
  loginUser: vi.fn(),
  getCurrentUser: vi.fn(),
  logoutUser: vi.fn(),
}));

const account = {
  id: "test-user-id",
  email: "test@example.com",
};

const registerMock = vi.mocked(registerUser);
const loginMock = vi.mocked(loginUser);
const currentUserMock = vi.mocked(getCurrentUser);

beforeEach(() => {
  vi.resetAllMocks();

  currentUserMock.mockRejectedValue(
    new ApiError("Oturum yok.", 401, "UNAUTHORIZED")
  );

  registerMock.mockResolvedValue(account);
  loginMock.mockResolvedValue(account);
});

afterEach(() => {
  cleanup();
});

function renderAuthPage(
  path: string,
  state?: { registered: boolean }
) {
  return render(
    <MemoryRouter
      initialEntries={[{ pathname: path, state }]}
    >
      <AuthProvider>
        <Routes>
          <Route element={<GuestRoute />}>
            <Route
              path="/register"
              element={<RegisterPage />}
            />
            <Route
              path="/login"
              element={<LoginPage />}
            />
          </Route>

          <Route
            path="/dashboard"
            element={<h1>Dashboard</h1>}
          />
        </Routes>
      </AuthProvider>
    </MemoryRouter>
  );
}

async function fillRegister(
  password = "TestPass123!",
  confirmation = password
) {
  await screen.findByRole("heading", {
    name: "Kayıt Ol",
  });

  fireEvent.change(
    screen.getByLabelText("E-posta adresi"),
    { target: { value: "TEST@example.com" } }
  );

  fireEvent.change(
    screen.getByLabelText("Şifre", { exact: true }),
    { target: { value: password } }
  );

  fireEvent.change(
    screen.getByLabelText("Şifre tekrar"),
    { target: { value: confirmation } }
  );
}

async function fillLogin(
  password = "TestPass123!"
) {
  await screen.findByRole("heading", {
    name: "Giriş Yap",
  });

  fireEvent.change(
    screen.getByLabelText("E-posta adresi"),
    { target: { value: "TEST@example.com" } }
  );

  fireEvent.change(
    screen.getByLabelText("Şifre", { exact: true }),
    { target: { value: password } }
  );
}

function submitRegister() {
  fireEvent.submit(
    screen.getByRole("button", {
      name: "Kayıt Ol",
    }).closest("form")!
  );
}

function submitLogin() {
  fireEvent.submit(
    screen.getByRole("button", {
      name: "Giriş Yap",
    }).closest("form")!
  );
}

describe("RegisterPage", () => {
  it("renders registration fields", async () => {
    renderAuthPage("/register");

    await screen.findByRole("heading", {
      name: "Kayıt Ol",
    });

    expect(
      screen.getByLabelText("E-posta adresi")
    ).toBeRequired();

    expect(
      screen.getByLabelText("Şifre", { exact: true })
    ).toHaveAttribute("type", "password");

    expect(
      screen.getByLabelText("Şifre tekrar")
    ).toBeRequired();
  });

  it("rejects passwords shorter than eight characters", async () => {
    renderAuthPage("/register");

    await fillRegister("abc123");

    submitRegister();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Şifre en az 8 karakter olmalıdır."
    );

    expect(registerMock).not.toHaveBeenCalled();
  });

  it("rejects mismatched passwords", async () => {
    renderAuthPage("/register");

    await fillRegister(
      "TestPass123!",
      "Different123!"
    );

    submitRegister();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent("Şifreler eşleşmiyor.");

    expect(registerMock).not.toHaveBeenCalled();
  });

  it("rejects passwords exceeding 72 UTF-8 bytes", async () => {
    renderAuthPage("/register");

    await fillRegister("ş".repeat(37));

    submitRegister();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Şifre izin verilen uzunluğu aşıyor."
    );

    expect(registerMock).not.toHaveBeenCalled();
  });

  it("registers and redirects to login", async () => {
    renderAuthPage("/register");

    await fillRegister();

    submitRegister();

    await screen.findByRole("heading", {
      name: "Giriş Yap",
    });

    expect(registerMock).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "TestPass123!",
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Kaydınız başarılı. Şimdi giriş yapabilirsiniz."
    );

    expect(loginMock).not.toHaveBeenCalled();
  });

  it("displays duplicate email errors", async () => {
    registerMock.mockRejectedValue(
      new ApiError(
        "Bu e-posta zaten kayıtlı.",
        409,
        "EMAIL_EXISTS"
      )
    );

    renderAuthPage("/register");

    await fillRegister();

    submitRegister();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Bu e-posta zaten kayıtlı."
    );

    expect(
      screen.getByRole("heading", {
        name: "Kayıt Ol",
      })
    ).toBeInTheDocument();
  });

  it("prevents duplicate registration requests", async () => {
    let resolveRequest!: (value: typeof account) => void;

    registerMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      })
    );

    renderAuthPage("/register");

    await fillRegister();

    const form = screen.getByRole("button", {
      name: "Kayıt Ol",
    }).closest("form")!;

    fireEvent.submit(form);
    fireEvent.submit(form);

    expect(registerMock).toHaveBeenCalledTimes(1);

    expect(
      screen.getByRole("button", {
        name: "Kayıt yapılıyor...",
      })
    ).toBeDisabled();

    await act(async () => {
      resolveRequest(account);
    });

    await screen.findByRole("heading", {
      name: "Giriş Yap",
    });
  });
});

describe("LoginPage", () => {
  it("renders login fields", async () => {
    renderAuthPage("/login");

    await screen.findByRole("heading", {
      name: "Giriş Yap",
    });

    expect(
      screen.getByLabelText("E-posta adresi")
    ).toBeRequired();

    expect(
      screen.getByLabelText("Şifre", { exact: true })
    ).toHaveAttribute("type", "password");
  });

  it("toggles password visibility", async () => {
    const user = userEvent.setup();

    renderAuthPage("/login");

    await screen.findByRole("heading", {
      name: "Giriş Yap",
    });

    const password = screen.getByLabelText(
      "Şifre",
      { exact: true }
    );

    await user.click(
      screen.getByRole("button", {
        name: "Şifreyi göster",
      })
    );

    expect(password).toHaveAttribute("type", "text");

    await user.click(
      screen.getByRole("button", {
        name: "Şifreyi gizle",
      })
    );

    expect(password).toHaveAttribute(
      "type",
      "password"
    );
  });

  it("displays successful registration information", async () => {
    renderAuthPage("/login", {
      registered: true,
    });

    await screen.findByRole("heading", {
      name: "Giriş Yap",
    });

    expect(
      screen.getByRole("status")
    ).toHaveTextContent(
      "Kaydınız başarılı. Şimdi giriş yapabilirsiniz."
    );
  });

  it("logs in and redirects to dashboard", async () => {
    renderAuthPage("/login");

    await fillLogin();

    submitLogin();

    expect(
      await screen.findByRole("heading", {
        name: "Dashboard",
      })
    ).toBeInTheDocument();

    expect(loginMock).toHaveBeenCalledWith({
      email: "test@example.com",
      password: "TestPass123!",
    });
  });

  it("displays invalid credentials errors", async () => {
    loginMock.mockRejectedValue(
      new ApiError(
        "E-posta veya şifre hatalı.",
        401,
        "INVALID_CREDENTIALS"
      )
    );

    renderAuthPage("/login");

    await fillLogin();

    submitLogin();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "E-posta veya şifre hatalı."
    );

    expect(
      screen.getByRole("heading", {
        name: "Giriş Yap",
      })
    ).toBeInTheDocument();
  });

  it("keeps the login form visible after rate limiting", async () => {
    loginMock.mockRejectedValue(
      new ApiError(
        "Çok fazla giriş denemesi.",
        429,
        "RATE_LIMITED"
      )
    );

    renderAuthPage("/login");

    await fillLogin();

    submitLogin();

    expect(
      await screen.findByRole("alert")
    ).toHaveTextContent(
      "Çok fazla giriş denemesi."
    );

    expect(
      screen.getByRole("heading", {
        name: "Giriş Yap",
      })
    ).toBeInTheDocument();
  });

  it("rejects passwords exceeding 72 UTF-8 bytes", async () => {
    renderAuthPage("/login");

    await fillLogin("ş".repeat(37));

    submitLogin();

    expect(
      screen.getByRole("alert")
    ).toHaveTextContent(
      "Şifre izin verilen uzunluğu aşıyor."
    );

    expect(loginMock).not.toHaveBeenCalled();
  });

  it("prevents duplicate login requests", async () => {
    let resolveRequest!: (value: typeof account) => void;

    loginMock.mockReturnValue(
      new Promise((resolve) => {
        resolveRequest = resolve;
      })
    );

    renderAuthPage("/login");

    await fillLogin();

    const form = screen.getByRole("button", {
      name: "Giriş Yap",
    }).closest("form")!;

    fireEvent.submit(form);
    fireEvent.submit(form);

    await waitFor(() => {
      expect(loginMock).toHaveBeenCalledTimes(1);
    });

    expect(
      screen.getByRole("button", {
        name: "Giriş yapılıyor...",
      })
    ).toBeDisabled();

    await act(async () => {
      resolveRequest(account);
    });

    await screen.findByRole("heading", {
      name: "Dashboard",
    });
  });
});
