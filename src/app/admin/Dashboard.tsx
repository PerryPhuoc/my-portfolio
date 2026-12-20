"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import {
  getAdminProjectsSnapshot,
  getDefaultAdminProjectsSnapshot,
  subscribeToAdminProjects,
} from "@/lib/admin-projects-storage";
import styles from "./dashboard.module.css";

type DashboardProps = {
  storageStatus: "local" | "github" | "missing";
  aiStatus: "ready" | "fallback" | "error";
};

export default function Dashboard({
  storageStatus,
  aiStatus,
}: DashboardProps) {
  const currentProjects = useSyncExternalStore(
    subscribeToAdminProjects,
    getAdminProjectsSnapshot,
    getDefaultAdminProjectsSnapshot,
  );

  return (
    <main className={styles.main}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>WORKSPACE / OVERVIEW</p>
          <h1 className={styles.title}>Good to see you.</h1>
          <p className={styles.description}>
            A clear view of your portfolio content and tools.
          </p>
        </div>
        <span className={styles.dateBadge}>ADMIN CONSOLE</span>
      </header>

      <section className={styles.stats} aria-label="Portfolio status">
        <article className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statIcon}>01</span>
            <span className={styles.statHint}>CONTENT</span>
          </div>
          <p className={styles.statLabel}>Total Projects</p>
          <strong className={styles.statValue}>{currentProjects.length}</strong>
          <span className={styles.statFoot}>Projects in your portfolio</span>
        </article>

        <article className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statIcon}>02</span>
            <span className={styles.statHint}>PERSISTENCE</span>
          </div>
          <p className={styles.statLabel}>Storage Mode</p>
          <strong className={styles.statValueSmall}>
            {storageStatus === "local"
              ? "Local JSON"
              : storageStatus === "github"
                ? "GitHub API"
                : "Setup required"}
          </strong>
          <span className={styles.statFoot}>
            {storageStatus === "local"
              ? "Direct src/data/projects.json writes"
              : storageStatus === "github"
                ? "Repository writes enabled"
                : "Add GitHub write credentials"}
          </span>
        </article>

        <article className={styles.statCard}>
          <div className={styles.statTop}>
            <span className={styles.statIcon}>03</span>
            <span className={styles.statHint}>ASSISTANT</span>
          </div>
          <p className={styles.statLabel}>CV Tool Status</p>
          <strong className={styles.statValueSmall}>
            {aiStatus === "ready"
              ? "AI ready"
              : aiStatus === "error"
                ? "Check settings"
                : "Keyword fallback"}
          </strong>
          <span className={styles.statFoot}>
            {aiStatus === "ready"
              ? "Provider credentials configured"
              : aiStatus === "error"
                ? "Provider selection is invalid"
                : "Local matching is available"}
          </span>
        </article>
      </section>

      <section className={styles.quickSection}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.sectionLabel}>SHORTCUTS</p>
            <h2>Quick actions</h2>
          </div>
        </div>
        <div className={styles.quickActions}>
          <Link href="/admin/projects/new" className={styles.actionCard}>
            <span className={styles.actionIcon}>＋</span>
            <span><strong>New project</strong><small>Add portfolio work</small></span>
            <span className={styles.actionArrow}>↗</span>
          </Link>
          <Link href="/admin/cv" className={styles.actionCard}>
            <span className={styles.actionIcon}>✳</span>
            <span><strong>Tailor a CV</strong><small>Match a job description</small></span>
            <span className={styles.actionArrow}>↗</span>
          </Link>
          <Link href="/" className={styles.actionCard}>
            <span className={styles.actionIcon}>◉</span>
            <span><strong>View portfolio</strong><small>Open the live experience</small></span>
            <span className={styles.actionArrow}>↗</span>
          </Link>
        </div>
      </section>

      <section className={styles.projectsSection}>
        <div className={styles.sectionHeading}>
          <div>
            <p className={styles.sectionLabel}>CONTENT</p>
            <h2>Recent projects</h2>
          </div>
          <Link href="/admin/projects" className={styles.sectionLink}>
            Manage projects <span aria-hidden="true">→</span>
          </Link>
        </div>

        <div className={styles.projectList}>
          {currentProjects.slice(0, 4).map((project) => (
            <article className={styles.project} key={project.slug}>
              <div className={styles.projectInfo}>
                <Link
                  href={`/admin/projects/${project.slug}`}
                  className={styles.projectName}
                >
                  {project.title}
                </Link>
                <div className={styles.tags}>
                  {project.technologies.slice(0, 4).map((technology) => (
                    <span className={styles.tag} key={technology}>{technology}</span>
                  ))}
                </div>
              </div>
              <div className={styles.projectAside}>
                <span className={styles.liveStatus}><span />Published</span>
                <Link
                  href={`/admin/projects/${project.slug}`}
                  className={styles.editLink}
                  aria-label={`Edit ${project.title}`}
                >
                  Edit <span aria-hidden="true">↗</span>
                </Link>
              </div>
            </article>
          ))}
          {currentProjects.length === 0 && (
            <p className={styles.empty}>No projects yet. Add your first project to get started.</p>
          )}
        </div>
      </section>
    </main>
  );
}
