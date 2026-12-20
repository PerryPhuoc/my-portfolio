import Link from "next/link";
import { projects } from "@/data/projects";
import styles from "./page.module.css";

export default function AdminProjectsPage() {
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

            <button type="button" className={styles.newButton}>
            + New Project
            </button>
        </header>

        <section className={styles.list}>
            {projects.map((project) => (
            <article className={styles.project} key={project.title}>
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
        </section>

        <Link href="/admin" className={styles.back}>
            ← Back to Dashboard
        </Link>
        </main>
    );
}