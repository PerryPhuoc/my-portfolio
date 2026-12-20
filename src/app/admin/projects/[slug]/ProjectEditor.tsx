"use client";

import { useState } from "react";
import Link from "next/link";
import { projects } from "@/data/projects";
import styles from "./page.module.css";

type ProjectEditorProps = {
slug: string;
};


export default function ProjectEditor({
slug,
}: ProjectEditorProps) {
const project = projects.find(
    (item) => item.slug === slug
);

if (!project) {
    return (
    <main className={styles.page}>
        <h1>Project not found.</h1>

        <Link href="/admin/projects">
        ← Back to Projects
        </Link>
    </main>
    );
}

const [title, setTitle] = useState(project.title);
const [slugValue, setSlugValue] = useState(project.slug);
const [period, setPeriod] = useState(project.period);
const [role, setRole] = useState(project.role);
const [description, setDescription] = useState(
    project.description
);
const [technologies, setTechnologies] = useState(
    project.technologies.join(", ")
);
const [features, setFeatures] = useState(
    project.features.join("\n")
);
const [github, setGithub] = useState(
    project.github ?? ""
);
const [error, setError] = useState("");

function handleSave() {
    const technologyList = technologies
        .split(",")
        .map((item) => item.trim())
        .filter(Boolean);

    const featureList = features
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean);

    if (!title.trim()) {
        setError("Title is required.");
        return;
    }

    if (!slugValue.trim()) {
        setError("Slug is required.");
        return;
    }

    if (!period.trim()) {
        setError("Period is required.");
        return;
    }

    if (!role.trim()) {
        setError("Role is required.");
        return;
    }

    if (!description.trim()) {
        setError("Description is required.");
        return;
    }

    if (technologyList.length === 0) {
        setError("At least one technology is required.");
        return;
    }

    if (featureList.length === 0) {
        setError("At least one feature is required.");
        return;
    }

    if (github.trim()) {
        try {
            const url = new URL(github.trim());

            if (
                url.protocol !== "https:" ||
                url.hostname !== "github.com"
            ) {
                setError("GitHub URL must be a valid HTTPS GitHub URL.");
                return;
            }
        } catch {
            setError("GitHub URL is invalid.");
            return;
        }
    }

    setError("");

    const updatedProject = {
        title: title.trim(),
        slug: slugValue.trim(),
        period: period.trim(),
        role: role.trim(),
        description: description.trim(),
        technologies: technologyList,
        features: featureList,
        github: github.trim() || undefined,
    };

    console.log("Project update:", updatedProject);

    alert(
        "Project changes prepared. Persistence will be added later."
    );
}

return (
    <main className={styles.page}>
    <header className={styles.header}>
        <div>
        <p className={styles.label}>
            ADMIN — PROJECT EDITOR
        </p>

        <h1>Edit Project</h1>
        </div>

        <Link
        href="/admin/projects"
        className={styles.back}
        >
        ← Back to Projects
        </Link>
    </header>

    <form
        className={styles.form}
        onSubmit={(event) => {
        event.preventDefault();
        handleSave();
        }}
    >
        
    {error && (<div className={styles.error}>{error}</div>)}

        <div className={styles.field}>
        <label htmlFor="title">Title</label>

        <input
            id="title"
            value={title}
            onChange={(event) =>
            setTitle(event.target.value)
            }
        />
        </div>

        <div className={styles.field}>
        <label htmlFor="slug">Slug</label>

        <input
            id="slug"
            value={slugValue}
            onChange={(event) =>
            setSlugValue(event.target.value)
            }
        />
        </div>

        <div className={styles.row}>
        <div className={styles.field}>
            <label htmlFor="period">Period</label>

            <input
            id="period"
            value={period}
            onChange={(event) =>
                setPeriod(event.target.value)
            }
            />
        </div>

        <div className={styles.field}>
            <label htmlFor="role">Role</label>

            <input
            id="role"
            value={role}
            onChange={(event) =>
                setRole(event.target.value)
            }
            />
        </div>
        </div>

        <div className={styles.field}>
        <label htmlFor="description">
            Description
        </label>

        <textarea
            id="description"
            rows={6}
            value={description}
            onChange={(event) =>
            setDescription(event.target.value)
            }
        />
        </div>

        <div className={styles.field}>
        <label htmlFor="technologies">
            Technologies
        </label>

        <input
            id="technologies"
            value={technologies}
            onChange={(event) =>
            setTechnologies(event.target.value)
            }
            placeholder=".NET, React, SQL Server"
        />

        <span className={styles.hint}>
            Separate technologies with commas.
        </span>
        </div>

        <div className={styles.field}>
        <label htmlFor="features">
            Features
        </label>

        <textarea
            id="features"
            rows={8}
            value={features}
            onChange={(event) =>
            setFeatures(event.target.value)
            }
            placeholder="One feature per line"
        />

        <span className={styles.hint}>
            Enter one feature on each line.
        </span>
        </div>

        <div className={styles.field}>
        <label htmlFor="github">
            GitHub URL
        </label>

        <input
            id="github"
            type="url"
            value={github}
            onChange={(event) =>
            setGithub(event.target.value)
            }
            placeholder="https://github.com/..."
        />
        </div>

        <div className={styles.actions}>
        <Link
            href="/admin/projects"
            className={styles.cancel}
        >
            Cancel
        </Link>

        <Link
            href={`/projects/${slugValue}`}
            target="_blank"
            className={styles.preview}
        >
            Preview ↗
        </Link>

        <button
            type="submit"
            className={styles.save}
        >
            Save Changes
        </button>
        </div>
    </form>
    </main>
);
}