"use client";

import { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import type { Project } from "@/data/projects";
import {
  getAdminProjectsSnapshot,
  getDefaultAdminProjectsSnapshot,
  setAdminProjects,
  subscribeToAdminProjects,
} from "@/lib/admin-projects-storage";
import styles from "./page.module.css";

type ProjectEditorProps = {
  mode: "create" | "edit";
  slug?: string;
  readOnly?: boolean;
};

type SaveState = "idle" | "saving" | "saved" | "error";

export default function ProjectEditor({
  mode,
  slug,
  readOnly = false,
}: ProjectEditorProps) {
  const currentProjects = useSyncExternalStore(
    subscribeToAdminProjects,
    getAdminProjectsSnapshot,
    getDefaultAdminProjectsSnapshot,
  );
  const project =
    mode === "edit" ? currentProjects.find((item) => item.slug === slug) : null;

  if (mode === "edit" && !project) {
    return (
      <main className={styles.page}>
        <h1>Project not found.</h1>
        <Link href="/admin/projects" className={styles.back}>
          ← Back to Projects
        </Link>
      </main>
    );
  }

  return (
    <ProjectEditorForm
      key={project?.slug ?? "new-project"}
      mode={mode}
      slug={slug}
      readOnly={readOnly}
      project={project ?? null}
      currentProjects={currentProjects}
    />
  );
}

type ProjectEditorFormProps = {
  mode: "create" | "edit";
  slug?: string;
  readOnly: boolean;
  project: Project | null;
  currentProjects: Project[];
};

function ProjectEditorForm({
  mode,
  slug,
  readOnly,
  project,
  currentProjects,
}: ProjectEditorFormProps) {
  const router = useRouter();
  const [isCreating, setIsCreating] = useState(mode === "create");
  const [currentSlug, setCurrentSlug] = useState(project?.slug ?? slug ?? "");
  const [isDeleted, setIsDeleted] = useState(false);
  const [title, setTitle] = useState(project?.title ?? "");
  const [slugValue, setSlugValue] = useState(project?.slug ?? "");
  const [period, setPeriod] = useState(project?.period ?? "");
  const [role, setRole] = useState(project?.role ?? "");
  const [description, setDescription] = useState(project?.description ?? "");
  const [technologies, setTechnologies] = useState(
    project?.technologies.join(", ") ?? "",
  );
  const [features, setFeatures] = useState(project?.features.join("\n") ?? "");
  const [github, setGithub] = useState(project?.github ?? "");
  const [saveState, setSaveState] = useState<SaveState>("idle");
  const [error, setError] = useState("");

  function showError(message: string) {
    setError(message);
    setSaveState("error");
  }

  async function handleSave() {
    const technologyList = technologies
      .split(",")
      .map((item) => item.trim())
      .filter(Boolean);
    const featureList = features
      .split("\n")
      .map((item) => item.trim())
      .filter(Boolean);
    const normalizedSlug = slugValue.trim();

    if (!title.trim()) return showError("Title is required.");
    if (!normalizedSlug) return showError("Slug is required.");
    if (!period.trim()) return showError("Period is required.");
    if (!role.trim()) return showError("Role is required.");
    if (!description.trim()) return showError("Description is required.");
    if (technologyList.length === 0) {
      return showError("At least one technology is required.");
    }
    if (featureList.length === 0) {
      return showError("At least one feature is required.");
    }

    if (
      currentProjects.some(
        (project) =>
          project.slug === normalizedSlug &&
          (isCreating || project.slug !== currentSlug),
      )
    ) {
      return showError("A project with this slug already exists.");
    }

    if (github.trim()) {
      try {
        const url = new URL(github.trim());
        if (url.protocol !== "https:" || url.hostname !== "github.com") {
          return showError("GitHub URL must be a valid HTTPS GitHub URL.");
        }
      } catch {
        return showError("GitHub URL is invalid.");
      }
    }

    const project: Project = {
      title: title.trim(),
      slug: normalizedSlug,
      period: period.trim(),
      role: role.trim(),
      description: description.trim(),
      technologies: technologyList,
      features: featureList,
      ...(github.trim() ? { github: github.trim() } : {}),
    };

    setError("");
    setSaveState("saving");

    try {
      const response = await fetch("/api/admin/projects", {
        method: isCreating ? "POST" : "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(
          isCreating ? project : { ...project, originalSlug: currentSlug },
        ),
      });

      if (!response.ok) {
        const result = (await response.json()) as { error?: unknown };
        throw new Error(
          typeof result.error === "string"
            ? result.error
            : "Could not save the project.",
        );
      }

      const nextProjects = isCreating
        ? [...currentProjects, project]
        : currentProjects.map((item) =>
            item.slug === currentSlug ? project : item,
          );
      setAdminProjects(nextProjects);
      setCurrentSlug(project.slug);
      setIsCreating(false);
      setSaveState("saved");
      if (project.slug !== currentSlug || mode === "create") {
        router.replace(`/admin/projects/${project.slug}`);
      }
    } catch (saveError) {
      showError(
        saveError instanceof Error
          ? saveError.message
          : "Could not save the project.",
      );
    }
  }

  async function handleDelete() {
    if (!window.confirm(`Delete "${title}"? This cannot be undone.`)) {
      return;
    }

    setError("");
    setSaveState("saving");

    try {
      const response = await fetch("/api/admin/projects", {
        method: "DELETE",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ slug: currentSlug }),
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
        (project) => project.slug !== currentSlug,
      );
      setAdminProjects(nextProjects);
      setSaveState("saved");
      setIsDeleted(true);
    } catch (deleteError) {
      showError(
        deleteError instanceof Error
          ? deleteError.message
          : "Could not delete the project.",
      );
    }
  }

  if (isDeleted) {
    return (
      <main className={styles.page}>
        <h1>Project deleted.</h1>
        <p className={styles.saveStatus} role="status">
          <span className={`${styles.statusIcon} ${styles.statusSaved}`} aria-hidden="true">
            ✓
          </span>
          Saved
        </p>
        <Link href="/admin/projects" className={styles.back}>
          ← Back to Projects
        </Link>
      </main>
    );
  }

  const projectExists =
    isCreating || currentProjects.some((item) => item.slug === currentSlug);

  if (!projectExists) {
    return (
      <main className={styles.page}>
        <h1>Project not found.</h1>
        <Link href="/admin/projects" className={styles.back}>
          ← Back to Projects
        </Link>
      </main>
    );
  }

  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.label}>ADMIN — PROJECT EDITOR</p>
          <h1>{isCreating ? "New Project" : "Edit Project"}</h1>
        </div>

        <Link href="/admin/projects" className={styles.back}>
          ← Back to Projects
        </Link>
      </header>

      {readOnly && (
        <aside className={styles.readOnlyBanner} role="note">
          <strong>Projects are managed locally via Git.</strong>
          <span>Edit <code>src/data/projects.json</code> locally and push the changes to deploy.</span>
          <Link href="/admin/projects" className={styles.back}>Back to project list</Link>
        </aside>
      )}

      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void handleSave();
        }}
      >
        <div className={styles.field}>
          <label htmlFor="title">Title</label>
          <input
            id="title"
            disabled={readOnly}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="slug">Slug</label>
          <input
            id="slug"
            disabled={readOnly}
            value={slugValue}
            onChange={(event) => setSlugValue(event.target.value)}
          />
        </div>

        <div className={styles.row}>
          <div className={styles.field}>
            <label htmlFor="period">Period</label>
            <input
              id="period"
              disabled={readOnly}
              value={period}
              onChange={(event) => setPeriod(event.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="role">Role</label>
            <input
              id="role"
              disabled={readOnly}
              value={role}
              onChange={(event) => setRole(event.target.value)}
            />
          </div>
        </div>

        <div className={styles.field}>
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            disabled={readOnly}
            rows={6}
            value={description}
            onChange={(event) => setDescription(event.target.value)}
          />
        </div>

        <div className={styles.field}>
          <label htmlFor="technologies">Technologies</label>
          <input
            id="technologies"
            disabled={readOnly}
            value={technologies}
            onChange={(event) => setTechnologies(event.target.value)}
            placeholder=".NET, React, SQL Server"
          />
          <span className={styles.hint}>Separate technologies with commas.</span>
        </div>

        <div className={styles.field}>
          <label htmlFor="features">Features</label>
          <textarea
            id="features"
            disabled={readOnly}
            rows={8}
            value={features}
            onChange={(event) => setFeatures(event.target.value)}
            placeholder="One feature per line"
          />
          <span className={styles.hint}>Enter one feature on each line.</span>
        </div>

        <div className={styles.field}>
          <label htmlFor="github">GitHub URL</label>
          <input
            id="github"
            type="url"
            disabled={readOnly}
            value={github}
            onChange={(event) => setGithub(event.target.value)}
            placeholder="https://github.com/..."
          />
        </div>

        <div className={styles.actions}>
          <Link href="/admin/projects" className={styles.cancel}>
            Cancel
          </Link>

          <Link
            href={`/projects/${slugValue}`}
            target="_blank"
            className={styles.preview}
          >
            Preview ↗
          </Link>

          {!readOnly && !isCreating && (
            <button
              type="button"
              className={styles.danger}
              onClick={() => void handleDelete()}
              disabled={saveState === "saving"}
            >
              Delete
            </button>
          )}

          <button
            type="submit"
            className={styles.save}
            disabled={readOnly || saveState === "saving"}
          >
            {readOnly
              ? "Managed via Git"
              : saveState === "saving"
                ? "Saving..."
                : isCreating
                  ? "Create Project"
                  : "Save Changes"}
          </button>
        </div>

        <p
          className={`${styles.saveStatus} ${
            saveState === "error"
              ? styles.statusError
              : saveState === "saved"
                ? styles.statusSaved
                : ""
          }`}
          role={saveState === "error" ? "alert" : "status"}
          aria-live="polite"
        >
          <span
            className={`${styles.statusIcon} ${
              saveState === "saving"
                ? styles.statusSaving
                : saveState === "saved"
                  ? styles.statusSaved
                  : saveState === "error"
                    ? styles.statusError
                    : ""
            }`}
            aria-hidden="true"
          >
            {saveState === "saving"
              ? "…"
              : saveState === "saved"
                ? "✓"
                : saveState === "error"
                  ? "!"
                  : "·"}
          </span>
          {saveState === "idle"
            ? "Idle · ready to save"
            : saveState === "saving"
              ? "Saving"
              : saveState === "saved"
                ? "Saved"
                : `Error: ${error}`}
        </p>
      </form>
    </main>
  );
}
