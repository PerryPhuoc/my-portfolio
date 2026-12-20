"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import {
  getAdminProjectsSnapshot,
  getDefaultAdminProjectsSnapshot,
  setAdminProjects,
  subscribeToAdminProjects,
} from "@/lib/admin-projects-storage";
import styles from "./page.module.css";

type DeleteState = "idle" | "saving" | "saved" | "error";

export default function ProjectsManager({
  readOnly,
}: {
  readOnly: boolean;
}) {
  const currentProjects = useSyncExternalStore(
    subscribeToAdminProjects,
    getAdminProjectsSnapshot,
    getDefaultAdminProjectsSnapshot,
  );
  const [removedSlugs, setRemovedSlugs] = useState<string[]>([]);
  const [deletingSlug, setDeletingSlug] = useState("");
  const [deleteState, setDeleteState] = useState<DeleteState>("idle");
  const [message, setMessage] = useState("");
  const visibleProjects = currentProjects.filter(
    (project) => !removedSlugs.includes(project.slug),
  );

  async function handleDelete(slug: string, title: string) {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) {
      return;
    }

    setDeletingSlug(slug);
    setDeleteState("saving");
    setMessage("");

    try {
      const response = await fetch("/api/admin/projects", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug }),
      });

      if (!response.ok) {
        const result = (await response.json()) as { error?: unknown };
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Could not delete the project.",
        );
      }

      const nextProjects = currentProjects.filter(
        (project) =>
          project.slug !== slug && !removedSlugs.includes(project.slug),
      );
      setAdminProjects(nextProjects);
      setRemovedSlugs((current) => [...current, slug]);
      setDeleteState("saved");
      setMessage("Project deleted.");
    } catch (error) {
      setDeleteState("error");
      setMessage(
        error instanceof Error ? error.message : "Could not delete the project.",
      );
    } finally {
      setDeletingSlug("");
    }
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>WORKSPACE / PROJECTS</p>
          <h1>Project library.</h1>
          <p className={styles.description}>
            Manage the work and technologies shown on your portfolio.
          </p>
        </div>
        {readOnly ? (
          <span className={`${styles.newButton} ${styles.disabledButton}`} aria-disabled="true">
            Projects managed locally
          </span>
        ) : (
          <Link href="/admin/projects/new" className={styles.newButton}>
            <span aria-hidden="true">＋</span> New project
          </Link>
        )}
      </header>

      {readOnly && (
        <aside className={styles.readOnlyBanner} role="note">
          <span className={styles.bannerIcon} aria-hidden="true">i</span>
          <span>
            <strong>Projects are managed locally via Git.</strong>
            <small>Edit <code>src/data/projects.json</code> locally, then push your changes to deploy.</small>
          </span>
        </aside>
      )}

      <div className={styles.listHeader}>
        <span>{visibleProjects.length} PROJECT{visibleProjects.length === 1 ? "" : "S"}</span>
        <span>PORTFOLIO VISIBILITY</span>
      </div>

      <section className={styles.list} aria-label="Projects">
        {visibleProjects.map((project) => (
          <article className={styles.project} key={project.slug}>
            <div className={styles.projectInfo}>
              <div className={styles.projectHeading}>
                <h2>{project.title}</h2>
                <span className={styles.status}><span />Live</span>
              </div>
              <p className={styles.projectMeta}>{project.period} <span>·</span> {project.role}</p>
              <div className={styles.tags}>
                {project.technologies.map((technology) => (
                  <span className={styles.tag} key={technology}>{technology}</span>
                ))}
              </div>
            </div>

            <div className={styles.actions}>
              <Link
                href={`/projects/${project.slug}`}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.view}
              >
                View <span aria-hidden="true">↗</span>
              </Link>
              {readOnly ? (
                <span className={styles.readOnlyLabel}>Read only</span>
              ) : (
                <>
                  <Link
                    href={`/admin/projects/${project.slug}`}
                    className={styles.edit}
                  >
                    Edit
                  </Link>
                  <button
                    type="button"
                    className={styles.delete}
                    onClick={() => void handleDelete(project.slug, project.title)}
                    disabled={deleteState === "saving"}
                    aria-label={`Delete ${project.title}`}
                  >
                    {deletingSlug === project.slug ? "Deleting..." : "Delete"}
                  </button>
                </>
              )}
            </div>
          </article>
        ))}
        {visibleProjects.length === 0 && (
          <p className={styles.empty}>
            No projects yet. Create your first project to populate the portfolio.
          </p>
        )}
      </section>

      {deleteState !== "idle" && (
        <p
          className={`${styles.feedback} ${
            deleteState === "error" ? styles.feedbackError : ""
          }`}
          role={deleteState === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          <span aria-hidden="true">
            {deleteState === "saving" ? "…" : deleteState === "error" ? "!" : "✓"}
          </span>
          {deleteState === "saving" ? "Deleting project..." : message}
        </p>
      )}
    </main>
  );
}
