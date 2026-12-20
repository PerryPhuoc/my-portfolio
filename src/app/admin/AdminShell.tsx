"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import styles from "./admin-shell.module.css";

const navigation = [
  { href: "/admin", label: "Overview" },
  { href: "/admin/projects", label: "Projects" },
  { href: "/admin/cv", label: "CV Generator" },
  { href: "/admin/settings", label: "Settings" },
];

export default function AdminShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const [logoutError, setLogoutError] = useState("");
  const [loggingOut, setLoggingOut] = useState(false);

  async function handleLogout() {
    setLogoutError("");
    setLoggingOut(true);

    try {
      const response = await fetch("/api/auth/logout", { method: "POST" });
      if (!response.ok) {
        throw new Error("Could not sign out. Please try again.");
      }

      if (pathname === "/admin") {
        router.refresh();
      } else {
        router.replace("/admin");
      }
    } catch (error) {
      setLogoutError(
        error instanceof Error ? error.message : "Could not sign out.",
      );
      setLoggingOut(false);
    }
  }

  return (
    <div className={styles.shell}>
      <aside className={styles.sidebar}>
        <div className={styles.sidebarTop}>
          <Link href="/admin" className={styles.brand} aria-label="Portfolio admin overview">
            <span className={styles.brandMark}>P</span>
            <span>PORTFOLIO<span className={styles.brandSub}>ADMIN</span></span>
          </Link>
          <button
            type="button"
            className={styles.logout}
            onClick={() => void handleLogout()}
            disabled={loggingOut}
          >
            <span aria-hidden="true">↗</span>
            {loggingOut ? "Signing out..." : "Logout"}
          </button>
        </div>

        <p className={styles.navLabel}>WORKSPACE</p>
        <nav className={styles.nav} aria-label="Admin navigation">
          {navigation.map((item) => {
            const active =
              item.href === "/admin"
                ? pathname === item.href
                : pathname === item.href || pathname.startsWith(`${item.href}/`);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`${styles.navLink} ${active ? styles.active : ""}`}
                aria-current={active ? "page" : undefined}
              >
                <span className={styles.navDot} aria-hidden="true" />
                {item.label}
              </Link>
            );
          })}
          <Link href="/" className={`${styles.navLink} ${styles.liveLink}`}>
            <span className={styles.navDot} aria-hidden="true" />
            View Live Site
            <span className={styles.externalMark} aria-hidden="true">↗</span>
          </Link>
        </nav>

        {logoutError && (
          <p className={styles.logoutError} role="alert">{logoutError}</p>
        )}

        <div className={styles.sidebarFooter}>
          <span className={styles.onlineDot} />
          <span>Portfolio workspace</span>
        </div>
      </aside>

      <div className={styles.content}>{children}</div>
    </div>
  );
}
