"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { BookOpen, BriefcaseBusiness, ChartNoAxesCombined, FileSearch, FlaskConical, LayoutDashboard, LogOut, Search, Settings, ShieldCheck } from "lucide-react";
import { ReactNode, useState } from "react";
import { api, errorText } from "@/lib/api";
import type { SessionUser } from "@/lib/session";

const navigation = [
  { href: "/dashboard", label: "Overview", icon: LayoutDashboard },
  { href: "/stocks", label: "Stock research", icon: Search },
  { href: "/ai-research", label: "AI research", icon: FlaskConical },
  { href: "/news-verification", label: "News verification", icon: ShieldCheck },
  { href: "/evidence-centre", label: "Evidence centre", icon: FileSearch },
  { href: "/market-forecast", label: "Forecast scenarios", icon: ChartNoAxesCombined },
  { href: "/portfolio-simulator", label: "Portfolio lab", icon: BriefcaseBusiness },
  { href: "/learning-centre", label: "Learning centre", icon: BookOpen },
  { href: "/settings", label: "Settings", icon: Settings }
];

export function WorkspaceShell({ children, user: initialUser }: { children: ReactNode; user: SessionUser }) {
  const pathname = usePathname();
  const router = useRouter();
  const user = initialUser;
  const [language, setLanguage] = useState<"en" | "hi">("en");
  const [logoutError, setLogoutError] = useState("");

  async function logout() {
    setLogoutError("");
    try {
      await api<{ message: string }>("/api/auth/logout", { method: "POST" });
      router.replace("/login");
      router.refresh();
    } catch (error) {
      setLogoutError(errorText(error));
    }
  }

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <Link className="brand" href="/dashboard"><span className="brand-mark">s.</span><span>stocksense<span className="accent"> ai</span></span></Link>
        <div className="nav-caption">RESEARCH WORKSPACE</div>
        <nav>{navigation.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || (href === "/stocks" && pathname.startsWith("/stocks/"));
          return <Link key={href} href={href} className={`nav-link ${active ? "active" : ""}`}><Icon size={16} /><span>{label}</span></Link>;
        })}</nav>
        <div className="sidebar-bottom">
          <div className="safe-note"><ShieldCheck size={16} /><span>Research to learn. Not a buy or sell recommendation.</span></div>
          <div className="profile-row"><span className="avatar">{(user.full_name || user.email || "U")[0].toUpperCase()}</span><span><b>{user.full_name || user.email}</b><small>{user.email}</small></span></div>
          {logoutError && <p className="sidebar-error" role="alert">{logoutError}</p>}
          <button className="logout-button" onClick={logout}><LogOut size={14} /> Sign out</button>
        </div>
      </aside>
      <main className="main-area">
        <header className="topbar">
          <div className="crumb">INDIA MARKETS <span>/</span> <b>{navigation.find((item) => item.href === pathname)?.label || (pathname.startsWith("/stocks/") ? "Company report" : "Workspace")}</b></div>
          <div className="top-actions"><span className="mode-indicator"><i /> DEMO DATA / NOT LIVE</span><button className="language-toggle" onClick={() => setLanguage(language === "en" ? "hi" : "en")}>{language === "en" ? "हि / EN" : "EN / हि"}</button></div>
        </header>
        {children}
      </main>
    </div>
  );
}
