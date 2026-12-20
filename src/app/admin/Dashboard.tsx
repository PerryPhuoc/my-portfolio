"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  getAdminProjectsSnapshot,
  getDefaultAdminProjectsSnapshot,
  subscribeToAdminProjects,
} from "@/lib/admin-projects-storage";
import styles from "./dashboard.module.css";

export default function Dashboard() {
  const currentProjects = useSyncExternalStore(
    subscribeToAdminProjects,
    getAdminProjectsSnapshot,
    getDefaultAdminProjectsSnapshot,
  );

  async function handleLogout() {
    await fetch("/api/auth/logout", {
      method: "POST",
    });

    window.location.reload();
  }

  return (
    <div className={styles.dashboard}>
      <aside className={styles.sidebar}>
        <div className={styles.logo}>PVP.</div>

        <nav className={styles.nav}>
          <Link
            href="/admin"
            className={`${styles.navItem} ${styles.active}`}
          >
            Dashboard
          </Link>

          <Link href="/admin/profile" className={styles.navItem}>
            Profile
          </Link>

          <Link href="/admin/projects" className={styles.navItem}>
            Projects
          </Link>

          <Link href="/admin/cv" className={styles.navItem}>
            Tailored CV
          </Link>

          <Link href="/admin/settings" className={styles.navItem}>
            Settings
          </Link>
        </nav>

        <button
          type="button"
          className={styles.logout}
          onClick={handleLogout}
        >
          Logout
        </button>
      </aside>

      <main className={styles.main}>
        <header className={styles.header}>
          <p className={styles.label}>ADMIN — DASHBOARD</p>

          <h1 className={styles.title}>
            Portfolio control center.
          </h1>

          <p className={styles.description}>
            Manage the content and structure of your portfolio.
          </p>
        </header>

        <section className={styles.stats}>
          <div className={styles.card}>
            <span className={styles.cardLabel}>
              Projects
            </span>

            <strong className={styles.cardValue}>
              {currentProjects.length}
            </strong>
          </div>

          <div className={styles.card}>
            <span className={styles.cardLabel}>
              Skills
            </span>

            <strong className={styles.cardValue}>
              —
            </strong>
          </div>

          <div className={styles.card}>
            <span className={styles.cardLabel}>
              Status
            </span>

            <strong className={styles.cardValue}>
              Live
            </strong>
          </div>
        </section>

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>
            Projects
          </h2>

          <div className={styles.projectList}>
            {currentProjects.map((project) => (
              <div
                className={styles.project}
                key={project.slug}
              >
                <Link
                  href={`/admin/projects/${project.slug}`}
                  className={styles.projectName}
                >
                  {project.title}
                </Link>

                <span className={styles.projectMeta}>
                  {project.technologies?.join(" · ") ?? "Project"}
                </span>
              </div>
            ))}
          </div>
        </section>
      </main>
    </div>
  );
}