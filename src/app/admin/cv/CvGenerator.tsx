"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { profile } from "@/data/profile";
import { projects as sourceProjects } from "@/data/projects";
import styles from "./page.module.css";

type CvProject = {
  slug: string;
  title: string;
  period: string;
  role: string;
  description: string;
  technologies: string[];
  highlights: string[];
  github?: string;
};

type TailoredCv = {
  summary: string;
  skills: string[];
  projects: CvProject[];
};

type GenerationState = "idle" | "loading" | "ready" | "error";

const stopWords = new Set([
  "and", "are", "for", "from", "has", "have", "into", "its", "job", "our",
  "the", "their", "this", "that", "with", "you", "your", "will", "who",
  "work", "role", "team", "years", "year",
]);

function getKeywords(text: string) {
  return new Set(
    text
      .toLowerCase()
      .match(/[a-z0-9+#.]+/g)
      ?.filter((word) => word.length > 2 && !stopWords.has(word)) ?? [],
  );
}

function scoreText(text: string, keywords: Set<string>) {
  const words = getKeywords(text);
  let score = 0;
  for (const word of keywords) {
    if (words.has(word) || text.toLowerCase().includes(word)) {
      score += 1;
    }
  }
  return score;
}

function createFallbackPreview(jobDescription: string): TailoredCv {
  const keywords = getKeywords(jobDescription);
  const allSkills = profile.skills.flatMap((group) => group.skills);
  const orderedSkills = allSkills
    .map((skill, index) => ({
      skill,
      index,
      score: scoreText(skill, keywords),
    }))
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map((item) => item.skill);
  const orderedProjects = sourceProjects
    .map((project, index) => ({
      project,
      index,
      score: scoreText(
        [
          project.title,
          project.role,
          project.description,
          ...project.technologies,
          ...project.features,
        ].join(" "),
        keywords,
      ),
    }))
    .sort((left, right) => right.score - left.score || left.index - right.index)
    .map(({ project }) => ({
      slug: project.slug,
      title: project.title,
      period: project.period,
      role: project.role,
      description: project.description,
      technologies: project.technologies,
      highlights:
        project.features.filter((feature) => scoreText(feature, keywords) > 0)
          .slice(0, 4).length > 0
          ? project.features
              .filter((feature) => scoreText(feature, keywords) > 0)
              .slice(0, 4)
          : project.features.slice(0, 3),
      ...(project.github ? { github: project.github } : {}),
    }));

  const matchedSkills = orderedSkills
    .filter((skill) => scoreText(skill, keywords) > 0)
    .slice(0, 6);
  const summary = matchedSkills.length > 0
    ? `${profile.summary} Keyword-matched focus for this role: ${matchedSkills.join(", ")}.`
    : profile.summary;

  return {
    summary,
    skills: orderedSkills,
    projects: orderedProjects,
  };
}

function buildMarkdown(cv: TailoredCv) {
  return [
    `# ${profile.name}`,
    `**${profile.title}** | ${profile.location}`,
    "",
    "## Summary",
    cv.summary,
    "",
    "## Skills",
    cv.skills.join(" · "),
    "",
    "## Experience",
    ...profile.experience.flatMap((experience) => [
      `### ${experience.role} — ${experience.company}`,
      `${experience.period} | ${experience.location}`,
      experience.description,
      `Technologies: ${experience.technologies.join(", ")}`,
      "",
    ]),
    "## Selected Projects",
    ...cv.projects.flatMap((project) => [
      `### ${project.title} — ${project.role}`,
      project.period,
      project.description,
      ...project.highlights.map((highlight) => `- ${highlight}`),
      `Technologies: ${project.technologies.join(", ")}`,
      "",
    ]),
    "## Education",
    `### ${profile.education.degree}`,
    `${profile.education.school} | ${profile.education.period}`,
    `GPA: ${profile.education.gpa}`,
  ].join("\n");
}

function StatusMark({ state }: { state: GenerationState }) {
  return (
    <span
      className={`${styles.statusIcon} ${
        state === "loading"
          ? styles.statusLoading
          : state === "error"
            ? styles.statusError
            : styles.statusReady
      }`}
      aria-hidden="true"
    >
      {state === "loading" ? "…" : state === "error" ? "!" : "✓"}
    </span>
  );
}

export default function CvGenerator() {
  const [jobDescription, setJobDescription] = useState("");
  const [cv, setCv] = useState<TailoredCv | null>(null);
  const [state, setState] = useState<GenerationState>("idle");
  const [message, setMessage] = useState("");
  const [isFallback, setIsFallback] = useState(false);
  const [copyMessage, setCopyMessage] = useState("");

  async function handleGenerate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setMessage("");
    setCopyMessage("");
    setIsFallback(false);

    if (!jobDescription.trim()) {
      setState("error");
      setMessage("Paste a job description before generating a CV.");
      return;
    }

    setState("loading");

    try {
      const response = await fetch("/api/admin/cv-generate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription }),
      });
      const result = (await response.json()) as
        | TailoredCv
        | {
            code?: string;
            error?: string;
            fallbackAvailable?: boolean;
            mode?: string;
            warning?: string;
          };

      if (!response.ok) {
        const shouldUseFallback =
          "code" in result &&
          (result.code === "AI_PROVIDER_NOT_CONFIGURED" ||
            (response.status === 429 && result.code === "AI_RATE_LIMITED"));

        if (shouldUseFallback) {
          setCv(createFallbackPreview(jobDescription));
          setIsFallback(true);
          const reason =
            result.code === "AI_RATE_LIMITED"
              ? "The AI provider is rate-limited."
              : result.error ?? "AI is not configured.";
          setMessage(`Local Match Mode was used. ${reason}`);
          setState("ready");
          return;
        }

        throw new Error(
          "error" in result && typeof result.error === "string"
            ? result.error
            : "Could not generate the tailored CV.",
        );
      }

      if ("mode" in result && result.mode === "local-match") {
        setCv(createFallbackPreview(jobDescription));
        setIsFallback(true);
        setMessage(
          typeof result.warning === "string"
            ? result.warning
            : "Local Match Mode was used because AI generation was unavailable.",
        );
        setState("ready");
        return;
      }

      if (
        !("summary" in result) ||
        typeof result.summary !== "string" ||
        !Array.isArray(result.skills) ||
        !Array.isArray(result.projects)
      ) {
        throw new Error("The CV generator returned an invalid response.");
      }

      setCv(result);
      setState("ready");
    } catch (generationError) {
      setState("error");
      setMessage(
        generationError instanceof Error
          ? generationError.message
          : "Could not generate the tailored CV.",
      );
    }
  }

  async function handleCopy() {
    if (!cv) return;

    try {
      await navigator.clipboard.writeText(buildMarkdown(cv));
      setCopyMessage("Markdown copied.");
    } catch {
      setCopyMessage("Could not access the clipboard. Select and copy the preview.");
    }
  }

  const stateLabel =
    state === "loading"
      ? "Generating"
      : state === "error"
        ? "Error"
        : state === "ready"
          ? "Ready"
          : "Ready to generate";

  return (
    <main className={styles.page}>
      <header className={`${styles.header} ${styles.noPrint}`}>
        <p className={styles.label}>ADMIN — CV REGENERATOR</p>
        <h1>Tailor your CV.</h1>
        <p className={styles.description}>
          AI prioritizes facts and skills from your saved profile and projects;
          it does not add experience. Review the result before using it.
        </p>
        <Link href="/admin" className={styles.back}>
          ← Back to Dashboard
        </Link>
      </header>

      <div className={`${styles.workspace} ${cv ? styles.workspaceWithPreview : ""}`}>
      <form className={`${styles.form} ${styles.noPrint}`} onSubmit={handleGenerate}>
        <label htmlFor="job-description">Job description</label>
        <textarea
          id="job-description"
          rows={10}
          maxLength={30000}
          value={jobDescription}
          onChange={(event) => setJobDescription(event.target.value)}
          placeholder="Paste the job description here..."
          required
        />
        <div className={styles.formFooter}>
          <span className={styles.hint}>
            {jobDescription.length.toLocaleString()} / 30,000 characters
          </span>
          <button type="submit" className={styles.generate} disabled={state === "loading"}>
            <StatusMark state={state} />
            {state === "loading" ? "Generating CV..." : "Generate Tailored CV"}
          </button>
        </div>
        <p className={`${styles.status} ${state === "error" ? styles.statusError : ""}`} role="status" aria-live="polite">
          <StatusMark state={state} />
          {stateLabel}
        </p>
        {message && (
          <p className={isFallback ? styles.notice : styles.error} role="status">
            {isFallback && <strong>Local Match Mode used</strong>}
            {message}
          </p>
        )}
      </form>

      {cv && (
        <section className={styles.result} aria-label="Tailored CV preview">
          <div className={`${styles.toolbar} ${styles.noPrint}`}>
            <div>
              <p className={styles.label}>CV PREVIEW</p>
              <h2>{isFallback ? "Keyword-matched preview" : "Tailored CV"}</h2>
            </div>
            <div className={styles.resultActions}>
              <button type="button" className={styles.secondary} onClick={() => void handleCopy()}>
                Copy Markdown
              </button>
              <button type="button" className={styles.secondary} onClick={() => window.print()}>
                Print / Save as PDF
              </button>
            </div>
          </div>
          {copyMessage && <p className={`${styles.copyMessage} ${styles.noPrint}`} role="status">{copyMessage}</p>}

          <article className={styles.cv}>
            <header className={styles.cvHeader}>
              <h2>{profile.name}</h2>
              <p className={styles.cvTitle}>{profile.title}</p>
              <p className={styles.cvLocation}>{profile.location}</p>
            </header>

            <section className={styles.cvSection}>
              <h3>Summary</h3>
              <p>{cv.summary}</p>
            </section>

            <section className={styles.cvSection}>
              <h3>Skills</h3>
              <p>{cv.skills.join(" · ")}</p>
            </section>

            <section className={styles.cvSection}>
              <h3>Experience</h3>
              {profile.experience.map((experience) => (
                <div className={styles.entry} key={`${experience.company}-${experience.role}`}>
                  <div className={styles.entryHeading}>
                    <strong>{experience.role} — {experience.company}</strong>
                    <span>{experience.period}</span>
                  </div>
                  <p>{experience.location}</p>
                  <p>{experience.description}</p>
                  <p className={styles.detail}>
                    Technologies: {experience.technologies.join(", ")}
                  </p>
                </div>
              ))}
            </section>

            <section className={styles.cvSection}>
              <h3>Selected Projects</h3>
              {cv.projects.map((project) => (
                <div className={styles.entry} key={project.slug}>
                  <div className={styles.entryHeading}>
                    <strong>{project.title} — {project.role}</strong>
                    <span>{project.period}</span>
                  </div>
                  <p>{project.description}</p>
                  <ul>
                    {project.highlights.map((highlight) => (
                      <li key={highlight}>{highlight}</li>
                    ))}
                  </ul>
                  <p className={styles.detail}>
                    Technologies: {project.technologies.join(", ")}
                  </p>
                </div>
              ))}
            </section>

            <section className={styles.cvSection}>
              <h3>Education</h3>
              <div className={styles.entryHeading}>
                <strong>{profile.education.degree}</strong>
                <span>{profile.education.period}</span>
              </div>
              <p>{profile.education.school}</p>
              <p className={styles.detail}>GPA: {profile.education.gpa}</p>
            </section>
          </article>
        </section>
      )}
      </div>
    </main>
  );
}
