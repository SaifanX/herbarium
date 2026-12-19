"use client";

import { useEffect, useState } from "react";
import { useQuery } from "convex/react";
import { useAuthActions } from "@convex-dev/auth/react";
import {
  useSignInWithUsernamePassword,
  useSignUpWithUsernamePassword,
} from "@convex-dev/auth/methods/username-password/react";
import { DEFAULT_MIN_PASSWORD_LENGTH } from "@convex-dev/auth/methods/username-password";
import { api } from "../../../convex/_generated/api";
import {
  Check,
  Cloud,
  Eye,
  EyeOff,
  LogOut,
  Mail,
  PenLine,
  User,
  X,
} from "lucide-react";

interface AuthModalProps {
  open: boolean;
  onClose: () => void;
}

export default function AuthModal({ open, onClose }: AuthModalProps) {
  const user = useQuery(api.users.currentUser);
  const { signOut } = useAuthActions();
  const { signIn, pending: signingIn } = useSignInWithUsernamePassword(api.auth);
  const { signUp, pending: signingUp } = useSignUpWithUsernamePassword(api.auth);

  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [signingOut, setSigningOut] = useState(false);

  useEffect(() => {
    if (!open) {
      setError(null);
      setShowPassword(false);
      setPassword("");
      setConfirmPassword("");
    }
  }, [open]);

  if (!open) return null;

  const pending = signingIn || signingUp;
  const minLen = DEFAULT_MIN_PASSWORD_LENGTH;
  const passwordOk = password.length >= minLen;
  const passwordsMatch = mode === "signin" || confirmPassword.length === 0 || password === confirmPassword;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim();
    if (!trimmedUser) {
      setError("Pick a username first.");
      return;
    }

    if (mode === "signup") {
      if (password !== confirmPassword) {
        setError("Those two passwords don't match.");
        return;
      }
      const result = await signUp({ username: trimmedUser, password });
      if (result.status === "complete") {
        setUsername("");
        setPassword("");
        setConfirmPassword("");
        onClose();
        return;
      }
      switch (result.userError.error) {
        case "USERNAME_TAKEN":
          setError("Someone already took that username. Try another one.");
          break;
        case "USERNAME_TOO_SHORT":
          setError(`Username needs at least ${result.userError.minimumLength} characters.`);
          break;
        case "USERNAME_TOO_LONG":
          setError(`Username can't be longer than ${result.userError.maximumLength} characters.`);
          break;
        case "USERNAME_HAS_SURROUNDING_WHITESPACE":
          setError("Remove spaces at the start or end of your username.");
          break;
        case "USERNAME_HAS_INVALID_CHARACTERS":
          setError("Use only letters, numbers, or simple characters in your username.");
          break;
        case "PASSWORD_TOO_SHORT":
          setError(`Password needs at least ${result.userError.minimumLength} characters.`);
          break;
        case "PASSWORD_TOO_LONG":
          setError(`Password can't be longer than ${result.userError.maximumLength} characters.`);
          break;
        case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
          setError("Password can't start or end with spaces.");
          break;
        case "PASSWORD_TOO_COMMON":
          setError("That password is way too common — try something a bit more unique.");
          break;
        case "OTHER_ERROR":
          setError("Something went wrong creating your account. Try again.");
          break;
        default:
          result.userError satisfies never;
          setError("Something went wrong creating your account. Try again.");
      }
      return;
    }

    const result = await signIn({ username: trimmedUser, password });
    if (result.status === "complete") {
      setUsername("");
      setPassword("");
      onClose();
      return;
    }
    switch (result.userError.error) {
      case "USER_NOT_FOUND":
        setError("Couldn't find an account with that username.");
        break;
      case "INVALID_CREDENTIALS":
        setError("Wrong username or password.");
        break;
      case "PASSWORD_TOO_SHORT":
        setError(`Password needs at least ${result.userError.minimumLength} characters.`);
        break;
      case "PASSWORD_TOO_LONG":
        setError(`Password can't be longer than ${result.userError.maximumLength} characters.`);
        break;
      case "PASSWORD_HAS_SURROUNDING_WHITESPACE":
        setError("Password can't start or end with spaces.");
        break;
      case "RATE_LIMITED":
        setError(
          `Too many tries — wait ${Math.ceil(result.userError.retryAfterMs / 1000)}s and try again.`
        );
        break;
      case "OTHER_ERROR":
        setError("Couldn't sign you in. Try again.");
        break;
      default:
        result.userError satisfies never;
        setError("Couldn't sign you in. Try again.");
    }
  };

  const handleSignOut = async () => {
    setSigningOut(true);
    try {
      await signOut();
      onClose();
    } finally {
      setSigningOut(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-md"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div className="relative w-full max-w-[420px] overflow-hidden rounded-2xl border border-white/15 bg-[#0c0d14] text-zinc-100 shadow-[0_24px_80px_rgba(0,0,0,0.85)]">
        {/* Top subtle accent hairline */}
        <div className="h-[2px] w-full bg-gradient-to-r from-transparent via-pink-300/60 to-transparent" />

        <div className="p-6 sm:p-7 space-y-5">
          {/* Header */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-white/12 bg-white/[0.05] shrink-0">
                <svg viewBox="0 0 32 32" className="w-6 h-6" aria-hidden="true">
                  <g transform="translate(16 16)">
                    <path d="M0 -2 C-3 -7 -4 -12 0 -13 C4 -12 3 -7 0 -2 Z" fill="#f9a8d4" />
                    <path d="M0 -2 C-3 -7 -4 -12 0 -13 C4 -12 3 -7 0 -2 Z" fill="#fbcfe8" transform="rotate(72)" />
                    <path d="M0 -2 C-3 -7 -4 -12 0 -13 C4 -12 3 -7 0 -2 Z" fill="#f9a8d4" transform="rotate(144)" />
                    <path d="M0 -2 C-3 -7 -4 -12 0 -13 C4 -12 3 -7 0 -2 Z" fill="#fbcfe8" transform="rotate(216)" />
                    <path d="M0 -2 C-3 -7 -4 -12 0 -13 C4 -12 3 -7 0 -2 Z" fill="#f9a8d4" transform="rotate(288)" />
                    <circle cx="0" cy="0" r="2.4" fill="#fde68a" />
                  </g>
                </svg>
              </div>
              <div>
                <h2 className="font-serif-botanical text-[26px] text-white leading-none">
                  {user
                    ? user.username
                    : mode === "signup"
                    ? "Make an account"
                    : "Welcome back"}
                </h2>
                <p className="text-[11px] text-white/45 mt-1">
                  {user
                    ? "Signed in · synced with Convex"
                    : "Save your drafts & letters across devices"}
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="flex h-8 w-8 items-center justify-center rounded-lg border border-white/10 bg-white/[0.03] text-white/55 hover:bg-white/10 hover:text-white transition cursor-pointer"
              aria-label="Close"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {user ? (
            <div className="space-y-4">
              <div className="rounded-xl border border-white/10 bg-white/[0.03] p-4 space-y-2.5 text-xs text-white/70">
                <div className="flex items-center gap-2 text-emerald-300 font-medium">
                  <Check className="w-3.5 h-3.5" />
                  <span>Cloud sync is on</span>
                </div>
                <p className="text-white/55 leading-relaxed">
                  Your unsent drafts, sent letters, read receipts, and opened replies are tied to your account — you can clear your browser or switch phones without losing them.
                </p>
              </div>

              <button
                type="button"
                disabled={signingOut}
                onClick={handleSignOut}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-white/12 bg-white/[0.04] py-2.5 px-4 text-xs font-medium text-white/80 hover:bg-white/10 hover:text-white transition cursor-pointer"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>{signingOut ? "Signing out..." : "Sign out"}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Mode Switcher */}
              <div className="grid grid-cols-2 gap-1 rounded-xl border border-white/10 bg-white/[0.03] p-1">
                <button
                  type="button"
                  onClick={() => {
                    setMode("signin");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                    mode === "signin"
                      ? "bg-white/14 text-white shadow-sm"
                      : "text-white/50 hover:text-white/80"
                  }`}
                >
                  Sign in
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setMode("signup");
                    setError(null);
                  }}
                  className={`rounded-lg py-1.5 text-xs font-medium transition cursor-pointer ${
                    mode === "signup"
                      ? "bg-white/14 text-white shadow-sm"
                      : "text-white/50 hover:text-white/80"
                  }`}
                >
                  Sign up
                </button>
              </div>

              <form onSubmit={handleSubmit} className="space-y-3.5">
                <div>
                  <label
                    htmlFor="username"
                    className="block text-[11px] font-medium text-white/60 mb-1.5"
                  >
                    Username
                  </label>
                  <div className="relative">
                    <User className="w-3.5 h-3.5 text-white/35 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                    <input
                      id="username"
                      name="username"
                      type="text"
                      autoComplete="username"
                      autoFocus
                      required
                      disabled={pending}
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      placeholder="your name or handle"
                      className="w-full rounded-xl border border-white/12 bg-white/[0.04] pl-9 pr-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/40 focus:bg-white/[0.06] transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1.5">
                    <label
                      htmlFor="password"
                      className="block text-[11px] font-medium text-white/60"
                    >
                      Password
                    </label>
                    {mode === "signup" && (
                      <span
                        className={`text-[10px] ${
                          password.length === 0
                            ? "text-white/35"
                            : passwordOk
                            ? "text-emerald-300"
                            : "text-amber-300"
                        }`}
                      >
                        {passwordOk ? "looks good" : `min ${minLen} chars`}
                      </span>
                    )}
                  </div>
                  <div className="relative">
                    <input
                      id="password"
                      name="password"
                      type={showPassword ? "text" : "password"}
                      autoComplete={mode === "signup" ? "new-password" : "current-password"}
                      minLength={mode === "signup" ? minLen : undefined}
                      required
                      disabled={pending}
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder={mode === "signup" ? `at least ${minLen} characters` : "enter password"}
                      className="w-full rounded-xl border border-white/12 bg-white/[0.04] pl-3.5 pr-10 py-2.5 text-sm text-white placeholder:text-white/30 outline-none focus:border-white/40 focus:bg-white/[0.06] transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword((v) => !v)}
                      className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-white/40 hover:text-white/80 transition cursor-pointer"
                      aria-label={showPassword ? "Hide password" : "Show password"}
                    >
                      {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                    </button>
                  </div>
                </div>

                {mode === "signup" && (
                  <div>
                    <label
                      htmlFor="confirm-password"
                      className="block text-[11px] font-medium text-white/60 mb-1.5"
                    >
                      Confirm password
                    </label>
                    <input
                      id="confirm-password"
                      name="confirm-password"
                      type={showPassword ? "text" : "password"}
                      autoComplete="new-password"
                      required
                      disabled={pending}
                      value={confirmPassword}
                      onChange={(e) => setConfirmPassword(e.target.value)}
                      placeholder="type it once more"
                      className={`w-full rounded-xl border bg-white/[0.04] px-3.5 py-2.5 text-sm text-white placeholder:text-white/30 outline-none transition ${
                        !passwordsMatch
                          ? "border-rose-400/50 focus:border-rose-400"
                          : "border-white/12 focus:border-white/40 focus:bg-white/[0.06]"
                      }`}
                    />
                    {!passwordsMatch && (
                      <p className="text-[11px] text-rose-300 mt-1">
                        Passwords don&apos;t match yet.
                      </p>
                    )}
                  </div>
                )}

                {error && (
                  <div
                    role="alert"
                    className="rounded-xl border border-rose-400/35 bg-rose-500/10 px-3.5 py-2 text-xs text-rose-200"
                  >
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={pending || (mode === "signup" && !passwordsMatch)}
                  className="w-full rounded-xl bg-white text-zinc-950 font-medium py-2.5 px-5 text-sm hover:bg-zinc-200 disabled:opacity-50 transition cursor-pointer"
                >
                  {pending
                    ? mode === "signup"
                      ? "Making account..."
                      : "Signing in..."
                    : mode === "signup"
                    ? "Create account"
                    : "Sign in"}
                </button>
              </form>

              {/* Tiny honest perks row */}
              <div className="pt-3 border-t border-white/10 grid grid-cols-3 gap-2 text-[10px] text-white/45">
                <div className="flex items-center gap-1.5">
                  <PenLine className="w-3 h-3 text-white/50 shrink-0" />
                  <span>Cloud drafts</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Mail className="w-3 h-3 text-white/50 shrink-0" />
                  <span>Sent &amp; inbox</span>
                </div>
                <div className="flex items-center gap-1.5">
                  <Cloud className="w-3 h-3 text-white/50 shrink-0" />
                  <span>No email needed</span>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
