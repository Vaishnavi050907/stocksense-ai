"use client";

import { FormEvent, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { GoogleAuthProvider, signInWithPopup } from "firebase/auth";
import { ArrowRight, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { api, errorText } from "@/lib/api";
import { firebaseAuth } from "@/lib/firebase";

type Mode = "login" | "signup" | "forgot" | "reset";
type Props = { mode: Mode; resetToken?: string };

type AuthResponse = {
  user: { user_id: number; full_name: string; email: string; created_at: string };
};

const pageCopy: Record<Mode, { title: string; subtitle: string; button: string }> = {
  login: { title: "Welcome back", subtitle: "Log in to continue your research.", button: "Log in" },
  signup: { title: "Create your account", subtitle: "Set up a secure StockSense AI account.", button: "Create account" },
  forgot: { title: "Reset your password", subtitle: "We’ll email a one-time reset link if an account matches.", button: "Send reset link" },
  reset: { title: "Choose a new password", subtitle: "Use at least 12 characters for your new password.", button: "Update password" },
};

export function AuthForm({ mode, resetToken = "" }: Props) {
  const router = useRouter();
  const [busy, setBusy] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [feedback, setFeedback] = useState<{ text: string; success: boolean } | null>(null);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);
    setBusy(true);
    setFeedback(null);

    try {
      if (mode === "signup") {
        await api<AuthResponse>("/api/auth/signup", {
          method: "POST",
          body: JSON.stringify({
            full_name: String(form.get("full_name") || ""),
            email: String(form.get("email") || ""),
            password: String(form.get("password") || ""),
            confirm_password: String(form.get("confirm_password") || ""),
            terms_accepted: form.get("terms_accepted") === "on",
          }),
        });
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (mode === "login") {
        await api<AuthResponse>("/api/auth/login", {
          method: "POST",
          body: JSON.stringify({
            email: String(form.get("email") || ""),
            password: String(form.get("password") || ""),
            remember_me: form.get("remember_me") === "on",
          }),
        });
        router.replace("/dashboard");
        router.refresh();
        return;
      }

      if (mode === "forgot") {
        const result = await api<{ message: string }>("/api/auth/password/forgot", {
          method: "POST",
          body: JSON.stringify({ email: String(form.get("email") || "") }),
        });
        setFeedback({ text: result.message, success: true });
        return;
      }

      if (!resetToken) {
        setFeedback({ text: "This reset link is invalid or expired. Request a new one.", success: false });
        return;
      }

      const result = await api<{ message: string }>("/api/auth/password/reset", {
        method: "POST",
        body: JSON.stringify({
          token: resetToken,
          password: String(form.get("password") || ""),
          confirm_password: String(form.get("confirm_password") || ""),
        }),
      });
      setFeedback({ text: result.message, success: true });
      window.setTimeout(() => router.replace("/login"), 1200);
    } catch (error) {
      setFeedback({ text: errorText(error), success: false });
    } finally {
      setBusy(false);
    }
  }

  async function googleSignIn() {
    if (!firebaseAuth) {
      setFeedback({ text: "Google sign-in is unavailable until Firebase is configured.", success: false });
      return;
    }
    setBusy(true);
    setFeedback(null);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: "select_account" });
      const credential = await signInWithPopup(firebaseAuth, provider);
      const idToken = await credential.user.getIdToken();
      await api<AuthResponse>("/api/auth/google", {
        method: "POST",
        body: JSON.stringify({ id_token: idToken }),
      });
      router.replace("/dashboard");
      router.refresh();
    } catch (error) {
      setFeedback({ text: errorText(error), success: false });
    } finally {
      setBusy(false);
    }
  }

  const copy = pageCopy[mode];
  const showGoogle = Boolean(firebaseAuth) && (mode === "login" || mode === "signup");
  return (
    <div className="auth-card">
      <div className="auth-heading">
        <h1>{copy.title}</h1>
        <p>{copy.subtitle}</p>
      </div>

      {showGoogle && (
        <>
          <button className="google-button" type="button" disabled={busy} onClick={googleSignIn}>
            <b className="google-g">G</b>
            {mode === "signup" ? "Sign up with Google" : "Continue with Google"}
          </button>
          <div className="auth-divider"><span>or continue with email</span></div>
        </>
      )}

      <form onSubmit={submit}>
        {mode === "signup" && (
          <label>
            Full name
            <input name="full_name" autoComplete="name" minLength={2} maxLength={120} required placeholder="Your full name" />
          </label>
        )}

        {(mode === "login" || mode === "signup" || mode === "forgot") && (
          <label>
            Email address
            <input name="email" type="email" autoComplete="email" maxLength={320} required placeholder="you@example.com" />
          </label>
        )}

        {(mode === "login" || mode === "signup" || mode === "reset") && (
          <label>
            {mode === "reset" ? "New password" : "Password"}
            <span className="auth-password-field">
              <input
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete={mode === "login" ? "current-password" : "new-password"}
                minLength={mode === "login" ? 1 : 12}
                maxLength={128}
                required
                placeholder={mode === "login" ? "Enter your password" : "At least 12 characters"}
              />
              <button
                type="button"
                className="password-visibility"
                onClick={() => setShowPassword((visible) => !visible)}
                aria-label={showPassword ? "Hide password" : "Show password"}
              >
                {showPassword ? <EyeOff size={15} /> : <Eye size={15} />}
              </button>
            </span>
          </label>
        )}

        {(mode === "signup" || mode === "reset") && (
          <label>
            Confirm password
            <input
              name="confirm_password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              minLength={12}
              maxLength={128}
              required
              placeholder="Enter the same password again"
            />
          </label>
        )}

        {mode === "login" && (
          <div className="auth-options">
            <label className="auth-checkbox"><input type="checkbox" name="remember_me" /><span>Remember me</span></label>
            <Link className="forgot-link" href="/forgot-password">Forgot password?</Link>
          </div>
        )}

        {mode === "signup" && (
          <label className="auth-checkbox terms-field">
            <input type="checkbox" name="terms_accepted" required />
            <span>I agree to the Terms and Conditions.</span>
          </label>
        )}

        <button className="primary-button full" disabled={busy || (mode === "reset" && !resetToken)}>
          {busy ? "Please wait…" : copy.button} <ArrowRight size={15} />
        </button>
      </form>

      {feedback && (
        <p className={`form-message ${feedback.success ? "form-message-success" : ""}`} role="status" aria-live="polite">
          {feedback.text}
        </p>
      )}
      {mode === "reset" && !resetToken && (
        <p className="form-message" role="alert">This reset link is invalid or expired. Request a new one.</p>
      )}

      <p className="auth-privacy"><ShieldCheck size={14} /> Passwords use Argon2 hashing; sessions use HTTP-only cookies.</p>
      {mode === "login" && <p className="auth-switch">New to StockSense AI? <Link href="/signup">Create an account</Link></p>}
      {mode === "signup" && <p className="auth-switch">Already registered? <Link href="/login">Log in</Link></p>}
      {(mode === "forgot" || mode === "reset") && <p className="auth-switch"><Link href="/login">Back to login</Link></p>}
      {!firebaseAuth && (mode === "login" || mode === "signup") && (
        <p className="auth-config-note">Google sign-in is optional and requires Firebase configuration.</p>
      )}
    </div>
  );
}
