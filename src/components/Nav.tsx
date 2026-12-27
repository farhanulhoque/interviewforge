"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BarChart3, History, LogOut, Mic, Monitor, Moon, Settings, Sun, UserRound } from "lucide-react";
import { Logo } from "./Logo";

const LINKS = [
  { href: "/", label: "Practice", icon: Mic },
  { href: "/history", label: "History", icon: History },
  { href: "/progress", label: "Progress", icon: BarChart3 },
  { href: "/account", label: "Account", icon: Settings },
];

function isActive(path: string, href: string) {
  if (href === "/") return path === "/" || path.startsWith("/session");
  return path.startsWith(href);
}

const THEME_KEY = "interviewforge.theme";

type ThemeChoice = "system" | "light" | "dark";
const NEXT_THEME: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };
const THEME_LABEL: Record<ThemeChoice, string> = { system: "Theme: match system", light: "Theme: light", dark: "Theme: dark" };

/**
 * Cycles system → light → dark. The choice is stored per device; "system"
 * clears it so the OS setting wins again.
 */
export function ThemeToggle() {
  const [choice, setChoice] = useState<ThemeChoice>("system");
  useEffect(() => {
    const set = document.documentElement.dataset.theme;
    setChoice(set === "light" || set === "dark" ? set : "system");
  }, []);
  const cycle = () => {
    const next = NEXT_THEME[choice];
    setChoice(next);
    const root = document.documentElement;
    try {
      if (next === "system") {
        delete root.dataset.theme;
        localStorage.removeItem(THEME_KEY);
      } else {
        root.dataset.theme = next;
        localStorage.setItem(THEME_KEY, next);
      }
    } catch {
      /* storage unavailable: the choice lasts for this page only */
    }
  };
  const Icon = choice === "system" ? Monitor : choice === "light" ? Sun : Moon;
  return (
    <button
      type="button"
      className="icon-btn"
      onClick={cycle}
      aria-label={`${THEME_LABEL[choice]}. Click to change.`}
      title={`${THEME_LABEL[choice]} (click to change)`}
    >
      <Icon size={17} />
    </button>
  );
}

function UserMenu({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onClick = (e: MouseEvent) => {
      if (!ref.current?.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onClick);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onClick);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  return (
    <div className="menu" ref={ref}>
      <button
        type="button"
        className="avatar"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Account menu"
      >
        {email.slice(0, 1) || <UserRound size={16} />}
      </button>
      {open && (
        <div className="menu-pop" role="menu">
          <div className="who">
            <strong>Signed in</strong>
            {email}
          </div>
          <Link href="/account" role="menuitem" onClick={() => setOpen(false)}>
            <Settings size={15} /> Account and billing
          </Link>
          <form action="/auth/signout" method="post">
            <button type="submit" role="menuitem">
              <LogOut size={15} /> Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}

/** Top bar. Signed in: app sections plus a phone tab bar. Signed out: a marketing bar. */
export function Nav({ email, signedIn, accounts }: { email: string | null; signedIn: boolean; accounts: boolean }) {
  const path = usePathname() ?? "/";

  useEffect(() => {
    document.body.classList.toggle("has-tabbar", signedIn);
  }, [signedIn]);

  return (
    <>
      <header className="nav">
        <div className="nav-inner">
          <Link href="/" className="brand" aria-label="InterviewForge home">
            <Logo />
          </Link>
          {signedIn ? (
            <nav className="nav-links" aria-label="Main">
              {LINKS.map(({ href, label }) => (
                <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined}>
                  {label}
                </Link>
              ))}
            </nav>
          ) : (
            <div className="nav-spacer" />
          )}
          <div className="nav-right">
            <ThemeToggle />
            {signedIn ? (
              accounts ? (
                <UserMenu email={email ?? ""} />
              ) : (
                <span className="tag" title="No accounts in local mode: data is stored on this machine">
                  Local mode
                </span>
              )
            ) : (
              <>
                <Link href="/login" className="btn quiet sm">
                  Sign in
                </Link>
                <Link href="/login?mode=signup" className="btn sm">
                  Start free
                </Link>
              </>
            )}
          </div>
        </div>
      </header>
      {signedIn && (
        <nav className="tabbar" aria-label="Main">
          {LINKS.map(({ href, label, icon: Icon }) => (
            <Link key={href} href={href} aria-current={isActive(path, href) ? "page" : undefined}>
              <Icon size={20} />
              {label}
            </Link>
          ))}
        </nav>
      )}
    </>
  );
}
