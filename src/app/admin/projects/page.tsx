"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import {
    getAdminProjectsSnapshot,
    getDefaultAdminProjectsSnapshot,
    subscribeToAdminProjects,
} from "@/lib/admin-projects-storage";
import styles from "./page.module.css";

export default function AdminProjectsPage() {
    const currentProjects = useSyncExternalStore(
        subscribeToAdminProjects,
        getAdminProjectsSnapshot,
        getDefaultAdminProjectsSnapshot,
    );

    return (
        <main className={styles.page}>
        <header className={styles.header}>
            <div>
            <p className={styles.label}>ADMIN — PROJECTS</p>

            <h1>Projects.</h1>

            <p className={styles.description}>
                Manage the projects displayed on your portfolio.
            </p>
            </div>

            <Link href="/admin/projects/new" className={styles.newButton}>
            + New Project
            </Link>
        </header>

        <section className={styles.list}>
            {currentProjects.map((project) => (
            <article className={styles.project} key={project.slug}>
                <div className={styles.projectInfo}>
                <h2>{project.title}</h2>

                <p>
                    {project.technologies?.join(" · ") ?? "No technologies listed"}
                </p>
                </div>

                <div className={styles.actions}>
                <Link
                    href={`/projects/${project.slug}`}
                    target="_blank"
                    className={styles.view}
                >
                    View ↗
                </Link>

                <Link
                    href={`/admin/projects/${project.slug}`}
                    className={styles.edit}
                    >
                    Edit
                </Link>
                </div>
            </article>
            ))}
            {currentProjects.length === 0 && (
                <p className={styles.empty}>No projects yet. Create your first project.</p>
            )}
        </section>

        <Link href="/admin" className={styles.back}>
            ← Back to Dashboard
        </Link>
        </main>
    );
}