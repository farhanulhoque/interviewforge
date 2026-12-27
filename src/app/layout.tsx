import type { Metadata, Viewport } from "next";
import Link from "next/link";
import { Nav } from "@/components/Nav";
import { getUser } from "@/lib/auth";
import { supabaseEnabled } from "@/lib/config";
import { SITE } from "@/lib/site";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: `${SITE.name} · ${SITE.tagline}`, template: `%s · ${SITE.name}` },
  description: SITE.description,
  applicationName: SITE.name,
  openGraph: { title: SITE.name, description: SITE.description, type: "website", siteName: SITE.name },
  twitter: { card: "summary_large_image", title: SITE.name, description: SITE.description },
  ...(process.env.NEXT_PUBLIC_APP_URL ? { metadataBase: new URL(process.env.NEXT_PUBLIC_APP_URL) } : {}),
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f6f2ec" },
    { media: "(prefers-color-scheme: dark)", color: "#110e0b" },
  ],
};

// Every page depends on who is signed in, so nothing is statically cached.
export const dynamic = "force-dynamic";

// Applies the stored theme before first paint, so there is no flash of the wrong one.
const THEME_SCRIPT =
  'try{var t=localStorage.getItem("interviewforge.theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch(e){}';

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const user = await getUser();
  const year = new Date().getFullYear();

  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_SCRIPT }} />
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="" />
        <link
          rel="stylesheet"
          href="https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500..800&family=Hanken+Grotesk:wght@400;500;600;700&family=Instrument+Serif:ital@0;1&family=JetBrains+Mono:wght@400;500&display=swap"
        />
      </head>
      <body>
        <a href="#main" className="skip">
          Skip to content
        </a>
        <Nav email={user?.email ?? null} signedIn={Boolean(user)} accounts={supabaseEnabled()} />
        <main id="main">{children}</main>
        <footer className="foot">
          <div className="foot-inner">
            <span>
              © {year} {SITE.name}
            </span>
            <nav aria-label="Legal">
              <Link href="/privacy">Privacy</Link>
              <Link href="/terms">Terms</Link>
              {SITE.supportEmail && <a href={`mailto:${SITE.supportEmail}`}>Support</a>}
            </nav>
          </div>
        </footer>
      </body>
    </html>
  );
}
