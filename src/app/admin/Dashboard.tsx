"use client";

import { projects } from "@/data/projects";
import styles from "./dashboard.module.css";

export default function Dashboard() {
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
          <a
            href="/admin"
            className={`${styles.navItem} ${styles.active}`}
          >
            Dashboard
          </a>

          <a href="/admin/profile" className={styles.navItem}>
            Profile
          </a>

          <a href="/admin/projects" className={styles.navItem}>
            Projects
          </a>

          <a href="/admin/settings" className={styles.navItem}>
            Settings
          </a>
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
              {projects.length}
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
            {projects.map((project) => (
              <div
                className={styles.project}
                key={project.title}
              >
                <span className={styles.projectName}>
                  {project.title}
                </span>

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