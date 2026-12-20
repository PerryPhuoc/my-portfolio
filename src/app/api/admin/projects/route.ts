import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";
import type { Project } from "@/data/projects";

const GITHUB_API = "https://api.github.com";
const PROJECTS_PATH = "src/data/projects.json";
const LOCAL_PROJECTS_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "projects.json",
);

type GitHubConfig = {
  token: string;
  owner: string;
  repo: string;
};

type PersistenceContext =
  | { storage: "local" }
  | { storage: "github"; config: GitHubConfig };

type ProjectsResult =
  | { projects: Project[]; sha: string | null }
  | { error: NextResponse };

type GitHubFile = {
  content: string;
  sha: string;
};

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== "object") {
    return false;
  }

  const project = value as Record<string, unknown>;

  return (
    typeof project.title === "string" &&
    typeof project.slug === "string" &&
    typeof project.period === "string" &&
    typeof project.role === "string" &&
    typeof project.description === "string" &&
    isStringArray(project.technologies) &&
    isStringArray(project.features) &&
    (project.github === undefined || typeof project.github === "string")
  );
}

function normalizeProject(value: unknown): Project | null {
  if (!isProject(value)) {
    return null;
  }

  const project: Project = {
    title: value.title.trim(),
    slug: value.slug.trim(),
    period: value.period.trim(),
    role: value.role.trim(),
    description: value.description.trim(),
    technologies: value.technologies.map((item) => item.trim()).filter(Boolean),
    features: value.features.map((item) => item.trim()).filter(Boolean),
  };

  if (value.github?.trim()) {
    project.github = value.github.trim();
  }

  if (
    !project.title ||
    !project.slug ||
    !project.period ||
    !project.role ||
    !project.description ||
    project.technologies.length === 0 ||
    project.features.length === 0
  ) {
    return null;
  }

  return project;
}

async function requireAdmin() {
  const cookieStore = await cookies();
  const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;

  if (!sessionToken || !(await verifySession(sessionToken))) {
    return NextResponse.json({ error: "Unauthorized." }, { status: 401 });
  }

  return null;
}

function getGitHubConfig(): GitHubConfig | null {
  const token = process.env.GITHUB_TOKEN;
  const owner = process.env.GITHUB_OWNER;
  const repo = process.env.GITHUB_REPO;

  if (!token || !owner || !repo) {
    return null;
  }

  return { token, owner, repo };
}

function githubHeaders(token: string) {
  return {
    Accept: "application/vnd.github+json",
    Authorization: `Bearer ${token}`,
    "X-GitHub-Api-Version": "2022-11-28",
  };
}

function fileUrl(owner: string, repo: string) {
  return `${GITHUB_API}/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}/contents/${PROJECTS_PATH}`;
}

async function readLocalProjects(): Promise<ProjectsResult> {
  try {
    const content = await readFile(LOCAL_PROJECTS_PATH, "utf-8");
    const parsed: unknown = JSON.parse(content);

    if (!Array.isArray(parsed) || !parsed.every(isProject)) {
      return {
        error: NextResponse.json(
          { error: "Local projects.json contains invalid project data." },
          { status: 500 },
        ),
      };
    }

    return { projects: parsed, sha: null };
  } catch (error) {
    console.error("Local projects read failed:", error);
    return {
      error: NextResponse.json(
        {
          error:
            error instanceof SyntaxError
              ? "Local projects.json contains invalid JSON."
              : "Could not read src/data/projects.json from disk.",
        },
        { status: 500 },
      ),
    };
  }
}

async function readGitHubProjects(
  owner: string,
  repo: string,
  token: string,
): Promise<ProjectsResult> {
  let response: Response;

  try {
    response = await fetch(fileUrl(owner, repo), {
      headers: githubHeaders(token),
      cache: "no-store",
    });
  } catch (error) {
    console.error("GitHub projects read request failed:", error);
    return {
      error: NextResponse.json(
        { error: "Could not connect to GitHub to read projects." },
        { status: 502 },
      ),
    };
  }

  if (!response.ok) {
    if (response.status === 404) {
      return {
        error: NextResponse.json(
          { error: "The projects file was not found in the configured GitHub repository." },
          { status: 502 },
        ),
      };
    }

    console.error("GitHub projects read failed:", response.status);
    return {
      error: NextResponse.json(
        { error: "Could not read projects from GitHub." },
        { status: 502 },
      ),
    };
  }

  const file = (await response.json()) as GitHubFile;

  try {
    const projects: unknown = JSON.parse(
      Buffer.from(file.content, "base64").toString("utf-8"),
    );

    if (!Array.isArray(projects) || !projects.every(isProject)) {
      return {
        error: NextResponse.json(
          { error: "The projects file contains invalid project data." },
          { status: 500 },
        ),
      };
    }

    return { projects, sha: file.sha };
  } catch {
    return {
      error: NextResponse.json(
        { error: "The projects file contains invalid JSON." },
        { status: 500 },
      ),
    };
  }
}

async function readProjects(context: PersistenceContext): Promise<ProjectsResult> {
  if (context.storage === "local") {
    return readLocalProjects();
  }

  const { owner, repo, token } = context.config;
  return readGitHubProjects(owner, repo, token);
}

async function writeProjects(
  context: PersistenceContext,
  projects: Project[],
  sha: string | null,
  message: string,
) {
  const jsonContent = `${JSON.stringify(projects, null, 2)}\n`;

  if (context.storage === "local") {
    try {
      await writeFile(LOCAL_PROJECTS_PATH, jsonContent, "utf-8");
      return { commit: null };
    } catch (error) {
      console.error("Local projects write failed:", error);
      return {
        error: NextResponse.json(
          { error: "Could not write src/data/projects.json to disk." },
          { status: 500 },
        ),
      };
    }
  }

  if (!sha) {
    return {
      error: NextResponse.json(
        { error: "GitHub file revision is missing; refresh and try again." },
        { status: 500 },
      ),
    };
  }

  const { owner, repo, token } = context.config;
  const content = Buffer.from(
    jsonContent,
    "utf-8",
  ).toString("base64");
  let response: Response;

  try {
    response = await fetch(fileUrl(owner, repo), {
      method: "PUT",
      headers: {
        ...githubHeaders(token),
        "Content-Type": "application/json",
      },
      body: JSON.stringify({ message, content, sha }),
    });
  } catch (error) {
    console.error("GitHub projects write request failed:", error);
    return {
      error: NextResponse.json(
        { error: "Could not connect to GitHub to save the projects file." },
        { status: 502 },
      ),
    };
  }

  if (response.ok) {
    const result = (await response.json()) as {
      commit?: { html_url?: string };
    };

    return { commit: result.commit?.html_url ?? null };
  }

  if (response.status === 409 || response.status === 422) {
    return {
      error: NextResponse.json(
        { error: "Projects changed on GitHub. Refresh the list and try again." },
        { status: 409 },
      ),
    };
  }

  console.error("GitHub projects write failed:", response.status);
  return {
    error: NextResponse.json(
      { error: "GitHub could not save the projects file." },
      { status: 502 },
    ),
  };
}

async function getRequestContext(): Promise<
  | { error: NextResponse }
  | PersistenceContext
> {
  const unauthorized = await requireAdmin();

  if (unauthorized) {
    return { error: unauthorized };
  }

  if (process.env.NODE_ENV !== "production") {
    return { storage: "local" };
  }

  const config = getGitHubConfig();

  if (!config) {
    const missing = [
      !process.env.GITHUB_TOKEN && "GITHUB_TOKEN",
      !process.env.GITHUB_OWNER && "GITHUB_OWNER",
      !process.env.GITHUB_REPO && "GITHUB_REPO",
    ].filter((name): name is string => Boolean(name));

    return {
      error: NextResponse.json(
        {
          error: `GitHub writes require these environment variables: ${missing.join(", ")}.`,
          missingEnvironmentVariables: missing,
        },
        { status: 500 },
      ),
    };
  }

  return { storage: "github", config };
}

export async function POST(request: Request) {
  try {
    const context = await getRequestContext();
    if ("error" in context) return context.error;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    const project = normalizeProject(body);
    if (!project) {
      return NextResponse.json({ error: "Invalid project data." }, { status: 400 });
    }

    const current = await readProjects(context);
    if ("error" in current) return current.error;

    if (current.projects.some((item) => item.slug === project.slug)) {
      return NextResponse.json(
        { error: "A project with this slug already exists." },
        { status: 409 },
      );
    }

    const result = await writeProjects(
      context,
      [...current.projects, project],
      current.sha,
      `Add project: ${project.title}`,
    );

    if ("error" in result) return result.error;

    return NextResponse.json({
      success: true,
      project,
      commit: result.commit,
    });
  } catch (error) {
    console.error("Project creation failed:", error);
    return NextResponse.json(
      { error: "Could not create the project." },
      { status: 500 },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const context = await getRequestContext();
    if ("error" in context) return context.error;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    if (!body || typeof body !== "object") {
      return NextResponse.json({ error: "Invalid project data." }, { status: 400 });
    }

    const input = body as Record<string, unknown>;
    const originalSlug =
      typeof input.originalSlug === "string" ? input.originalSlug.trim() : "";
    const project = normalizeProject(input);

    if (!originalSlug || !project) {
      return NextResponse.json(
        { error: "An original slug and valid project data are required." },
        { status: 400 },
      );
    }

    const current = await readProjects(context);
    if ("error" in current) return current.error;

    const projectIndex = current.projects.findIndex(
      (item) => item.slug === originalSlug,
    );
    if (projectIndex === -1) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    if (
      current.projects.some(
        (item, index) => index !== projectIndex && item.slug === project.slug,
      )
    ) {
      return NextResponse.json(
        { error: "A project with this slug already exists." },
        { status: 409 },
      );
    }

    const updatedProjects = [...current.projects];
    updatedProjects[projectIndex] = project;
    const result = await writeProjects(
      context,
      updatedProjects,
      current.sha,
      `Update project: ${project.title}`,
    );

    if ("error" in result) return result.error;

    return NextResponse.json({
      success: true,
      project,
      commit: result.commit,
    });
  } catch (error) {
    console.error("Project update failed:", error);
    return NextResponse.json(
      { error: "Could not update the project." },
      { status: 500 },
    );
  }
}

export async function DELETE(request: Request) {
  try {
    const context = await getRequestContext();
    if ("error" in context) return context.error;

    let body: unknown;
    try {
      body = await request.json();
    } catch {
      return NextResponse.json(
        { error: "Request body must be valid JSON." },
        { status: 400 },
      );
    }

    const slug =
      body && typeof body === "object" && "slug" in body &&
      typeof body.slug === "string"
        ? body.slug.trim()
        : "";
    if (!slug) {
      return NextResponse.json({ error: "A project slug is required." }, { status: 400 });
    }

    const current = await readProjects(context);
    if ("error" in current) return current.error;

    const updatedProjects = current.projects.filter((item) => item.slug !== slug);
    if (updatedProjects.length === current.projects.length) {
      return NextResponse.json({ error: "Project not found." }, { status: 404 });
    }

    const result = await writeProjects(
      context,
      updatedProjects,
      current.sha,
      `Delete project: ${slug}`,
    );

    if ("error" in result) return result.error;

    return NextResponse.json({
      success: true,
      slug,
      commit: result.commit,
    });
  } catch (error) {
    console.error("Project deletion failed:", error);
    return NextResponse.json(
      { error: "Could not delete the project." },
      { status: 500 },
    );
  }
}
