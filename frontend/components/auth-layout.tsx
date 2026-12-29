import Link from "next/link";
import { redirect } from "next/navigation";
import { ShieldCheck } from "lucide-react";
import { AuthForm } from "@/components/auth-form";
import { getServerSessionUser } from "@/lib/session";

export async function AuthLayout({
  mode,
  resetToken,
}: {
  mode: "login" | "signup" | "forgot" | "reset";
  resetToken?: string;
}) {
  if (mode !== "reset" && await getServerSessionUser()) redirect("/dashboard");

  return (
    <main className="auth-page">
      <div className="auth-shell">
        <Link className="brand auth-brand" href="/"><span className="brand-mark">s.</span><span>stocksense<span className="accent"> ai</span></span></Link>
        <div className="auth-grid">
          <section className="auth-story">
            <span className="eyebrow">EVIDENCE BEFORE OPINIONS</span>
            <h2>Make sense of the market.<br /><span>At your own pace.</span></h2>
            <p>Research, learning and portfolio scenarios for India’s first-time investors. No trading. No hype.</p>
            <div className="story-note"><ShieldCheck size={18} /><span><b>Know what is verified.</b><small>Demo data and missing sources are always labeled.</small></span></div>
          </section>
          <AuthForm mode={mode} resetToken={resetToken} />
        </div>
        <footer className="auth-footer"><span>For learning only · Not investment advice</span><span>Secure account access</span></footer>
      </div>
    </main>
  );
}
