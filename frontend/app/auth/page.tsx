"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { Suspense, useState } from "react";
import { authApi } from "@/lib/api/endpoints";
import { useAuth } from "@/lib/providers/AuthProvider";
import { useTheme } from "@/lib/providers/ThemeProvider";
import { useToast } from "@/lib/providers/ToastProvider";
import { Button } from "@/components/ui/Button";
import { Alert } from "@/components/ui/Feedback";
import { Field, Input } from "@/components/ui/Input";
import {
  IconArrowRight,
  IconEye,
  IconEyeOff,
  IconMoon,
  IconSun,
} from "@/components/ui/Icons";
import { BaseraaLogo } from "@/components/ui/Logo";

type AuthMode = "signin" | "register" | "forgot" | "reset";

const VALID_AUTH_MODES: AuthMode[] = ["signin", "register", "forgot", "reset"];

function parseAuthMode(raw: string | null): AuthMode {
  return raw && VALID_AUTH_MODES.includes(raw as AuthMode)
    ? (raw as AuthMode)
    : "signin";
}

function AuthContent() {
  const router = useRouter();
  const sp = useSearchParams();
  const { login, register } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const toast = useToast();

  const urlMode = parseAuthMode(sp.get("mode"));
  const nextPath = sp.get("next") || "";

  const [prevUrlMode, setPrevUrlMode] = useState<AuthMode>(urlMode);
  const [mode, setMode] = useState<AuthMode>(urlMode);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [whatsappNumber, setWhatsappNumber] = useState("");
  const [password, setPassword] = useState("");
  const [resetToken, setResetToken] = useState("");
  const [showPassword, setShowPassword] = useState(false);

  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Sync active mode when URL ?mode= changes while mounted (Back/Forward or header/footer links).
  if (prevUrlMode !== urlMode) {
    setPrevUrlMode(urlMode);
    setMode(urlMode);
    setError(null);
    setNotice(null);
  }

  const navigateToMode = (nextMode: AuthMode) => {
    const qs = new URLSearchParams();
    if (nextMode !== "signin") qs.set("mode", nextMode);
    if (nextPath) qs.set("next", nextPath);
    const suffix = qs.toString();
    setMode(nextMode);
    setError(null);
    setNotice(null);
    router.replace(suffix ? `/auth?${suffix}` : "/auth", { scroll: false });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setNotice(null);
    setBusy(true);

    try {
      if (mode === "signin") {
        const user = await login(email.trim(), password);
        toast.success(`Welcome back, ${user.fullName}.`);
        const destination =
          nextPath.startsWith("/") && !nextPath.startsWith("//")
            ? nextPath
            : user.role === "admin"
              ? "/admin"
              : "/dashboard";
        router.push(destination);
      } else if (mode === "register") {
        const user = await register({
          fullName: fullName.trim(),
          email: email.trim(),
          password,
          whatsappNumber: whatsappNumber.trim() || null,
        });
        toast.success(`Account created (${user.accountCode}).`);
        const destination =
          nextPath.startsWith("/") && !nextPath.startsWith("//")
            ? nextPath
            : "/dashboard";
        router.push(destination);
      } else if (mode === "forgot") {
        await authApi.forgotPassword(email.trim());
        setNotice(
          "If an active account matches that email, a password reset token has been sent.",
        );
        setMode("reset");
      } else if (mode === "reset") {
        await authApi.resetPassword({
          token: resetToken.trim(),
          newPassword: password,
        });
        toast.success("Password reset complete. You can now sign in.");
        setPassword("");
        setResetToken("");
        const qs = new URLSearchParams();
        if (nextPath) qs.set("next", nextPath);
        const suffix = qs.toString();
        setPrevUrlMode("signin");
        setMode("signin");
        router.replace(suffix ? `/auth?${suffix}` : "/auth", { scroll: false });
      }
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "Authentication request failed.",
      );
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="grid min-h-screen grid-cols-1 bg-surface text-ink lg:grid-cols-12">
      {/* Left Brand Panel (6fr) */}
      <section className="flex flex-col justify-between gap-8 border-b border-outline bg-surface-card p-6 sm:p-10 lg:col-span-6 lg:border-b-0 lg:border-r lg:p-12">
        <div className="flex items-center justify-between">
          <BaseraaLogo />
          <Link
            href="/properties"
            className="inline-flex items-center gap-1 text-[13px] font-medium text-ink-secondary transition-colors hover:text-ink"
          >
            Browse listings
            <IconArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="my-auto flex flex-col gap-6">
          <div className="aspect-[16/10] overflow-hidden rounded-[16px] border border-outline bg-surface-secondary">
            <img
              src="/images/hero-residence.jpg"
              alt="Architectural residence with warm limestone facade and timber courtyard"
              className="h-full w-full object-cover"
            />
          </div>
          <div className="flex max-w-prose flex-col gap-2.5">
            <h1 className="font-display text-[30px] font-semibold leading-tight text-ink sm:text-[36px]">
              Quiet, direct property transactions.
            </h1>
            <p className="text-[15px] leading-relaxed text-ink-secondary">
              One unified Baseraa account lets you buy, reserve with booking-fee
              escrow, schedule site visits, analyze mortgages, and list your own
              properties as a seller — no separate logins required.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-outline pt-4 text-[12px] text-ink-secondary">
          <span className="font-mono-num">Homes · Land · Apartments</span>
          <span>Escrow-Verified Owner Access</span>
        </div>
      </section>

      {/* Right Form Panel (6fr) */}
      <main className="flex flex-col items-center justify-between gap-8 p-6 sm:p-10 lg:col-span-6 lg:p-12">
        <div className="flex w-full justify-end">
          <Button
            variant="icon"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} mode`}
          >
            {theme === "dark" ? (
              <IconSun className="h-[18px] w-[18px]" />
            ) : (
              <IconMoon className="h-[18px] w-[18px]" />
            )}
          </Button>
        </div>

        <div className="my-auto flex w-full max-w-[460px] flex-col gap-6 rounded-[16px] border border-outline bg-surface-card p-6 sm:p-8">
          {(mode === "signin" || mode === "register") && (
            <div
              role="tablist"
              aria-label="Authentication mode"
              className="grid grid-cols-2 gap-1 rounded-[10px] border border-outline bg-surface-secondary p-1"
            >
              {(
                [
                  { key: "signin", label: "Sign In" },
                  { key: "register", label: "Create Account" },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={mode === tab.key}
                  onClick={() => navigateToMode(tab.key)}
                  className={`h-10 rounded-[7px] text-[14px] font-medium cursor-pointer transition-colors ${
                    mode === tab.key
                      ? "bg-surface-card text-ink shadow-xs"
                      : "text-ink-secondary hover:text-ink"
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          )}

          <div className="flex flex-col gap-1">
            <h2 className="font-display text-[24px] font-semibold text-ink">
              {mode === "signin"
                ? "Welcome back"
                : mode === "register"
                  ? "Create your Baseraa account"
                  : mode === "forgot"
                    ? "Reset your password"
                    : "Enter reset token"}
            </h2>
            <p className="text-[13px] text-ink-secondary">
              {mode === "signin"
                ? "Sign in to access your Buyer, Seller, or Admin workspace."
                : mode === "register"
                  ? "Regular accounts (`BSR-ACC-*`) work for both buying and listing properties."
                  : mode === "forgot"
                    ? "We will send a one-time reset token to your email."
                    : "Paste your reset token and choose a new password (min 8 chars)."}
            </p>
          </div>

          {error && <Alert tone="error" message={error} />}
          {notice && <Alert tone="success" message={notice} />}

          <form onSubmit={handleSubmit} className="flex flex-col gap-4">
            {mode === "register" && (
              <>
                <Field label="Full Name" htmlFor="auth-fullname" required>
                  <Input
                    id="auth-fullname"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder="Aarav Sharma"
                  />
                </Field>
                <Field
                  label="WhatsApp Number (optional)"
                  htmlFor="auth-whatsapp"
                  hint="E.164 format, e.g. +9779800000000. Unlocked to buyers only after verified booking fee."
                >
                  <Input
                    id="auth-whatsapp"
                    type="tel"
                    value={whatsappNumber}
                    onChange={(e) => setWhatsappNumber(e.target.value)}
                    placeholder="+9779800000000"
                    className="font-mono-num"
                  />
                </Field>
              </>
            )}

            {mode !== "reset" && (
              <Field label="Email Address" htmlFor="auth-email" required>
                <Input
                  id="auth-email"
                  type="email"
                  required
                  autoComplete="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                />
              </Field>
            )}

            {mode === "reset" && (
              <Field label="Reset Token" htmlFor="auth-token" required>
                <Input
                  id="auth-token"
                  required
                  value={resetToken}
                  onChange={(e) => setResetToken(e.target.value)}
                  className="font-mono-num"
                />
              </Field>
            )}

            {mode !== "forgot" && (
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="auth-password"
                    className="text-[12px] font-medium text-ink-secondary"
                  >
                    {mode === "reset" ? "New Password" : "Password"}{" "}
                    <span className="text-status-rejected">*</span>
                  </label>
                  {mode === "signin" && (
                    <button
                      type="button"
                      onClick={() => navigateToMode("forgot")}
                      className="text-[12px] text-ink-secondary hover:text-primary cursor-pointer"
                    >
                      Forgot password?
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <Input
                    id="auth-password"
                    type={showPassword ? "text" : "password"}
                    required
                    minLength={mode === "signin" ? 1 : 8}
                    autoComplete={
                      mode === "signin" ? "current-password" : "new-password"
                    }
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder={
                      mode === "signin"
                        ? "Enter your password"
                        : "Minimum 8 characters"
                    }
                    className="pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    aria-label={showPassword ? "Hide password" : "Show password"}
                    className="absolute right-2.5 inline-flex h-8 w-8 items-center justify-center rounded text-ink-secondary hover:text-ink cursor-pointer"
                  >
                    {showPassword ? (
                      <IconEyeOff className="h-4 w-4" />
                    ) : (
                      <IconEye className="h-4 w-4" />
                    )}
                  </button>
                </div>
              </div>
            )}

            <Button type="submit" size="lg" loading={busy} className="mt-1 w-full">
              {mode === "signin"
                ? "Sign In"
                : mode === "register"
                  ? "Create Account"
                  : mode === "forgot"
                    ? "Send Reset Token"
                    : "Update Password"}
            </Button>

            {(mode === "forgot" || mode === "reset") && (
              <Button
                variant="ghost"
                size="sm"
                onClick={() => navigateToMode("signin")}
              >
                ← Back to Sign In
              </Button>
            )}
          </form>

          <div className="flex items-center justify-between border-t border-outline pt-4 text-[12px] text-ink-secondary">
            <span>Platform administrator?</span>
            <Link
              href="/admin"
              className="font-medium text-primary hover:underline"
            >
              Admin Console →
            </Link>
          </div>
        </div>

        <footer className="flex w-full max-w-[460px] flex-wrap items-center justify-between gap-2 text-[12px] text-ink-secondary">
          <span>© 2026 Baseraa</span>
          <span>Secure HttpOnly session authentication</span>
        </footer>
      </main>
    </div>
  );
}

export default function AuthPage() {
  return (
    <Suspense fallback={<div className="min-h-screen bg-surface" />}>
      <AuthContent />
    </Suspense>
  );
}
