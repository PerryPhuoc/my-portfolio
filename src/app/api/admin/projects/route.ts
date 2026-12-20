import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { cookies } from "next/headers";
import { NextResponse } from "next/server";
import { verifySession, SESSION_COOKIE } from "@/lib/auth";
import type { Project } from "@/data/projects";

const PROJECTS_PATH = path.join(
  process.cwd(),
  "src",
  "data",
  "projects.json",
);

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every((item) => typeof item === "string");
}

function isProject(value: unknown): value is Project {
  if (!value || typeof value !== "object") return false;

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
  if (!isProject(value)) return null;

  const project: Project = {
    title: value.title.trim(),
    slug: value.slug.trim(),
    period: value.period.trim(),
    role: value.role.trim(),
    description: value.description.trim(),
    technologies: value.technologies.map((item) => item.trim()).filter(Boolean),
    features: value.features.map((item) => item.trim()).filter(Boolean),
  };

  if (value.github?.trim()) project.github = value.github.trim();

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

async function rejectProductionWrites() {
  if (process.env.NODE_ENV === "production") {
    return NextResponse.json(
      {
        error: "Projects are read-only in production. Manage them locally via Git.",
        readOnly: true,
      },
      { status: 403 },
    );
  }

  return null;
}

async function readProjects(): Promise<Project[] | NextResponse> {
  try {
    const contents = await readFile(PROJECTS_PATH, "utf-8");
    const value: unknown = JSON.parse(contents);

    if (!Array.isArray(value) || !value.every(isProject)) {
      return NextResponse.json(
        { error: "src/data/projects.json contains invalid project data." },
        { status: 500 },
      );
    }

    return value;
  } catch (error) {
    console.error("Could not read src/data/projects.json:", error);
    return NextResponse.json(
      {
        error:
          error instanceof SyntaxError
            ? "src/data/projects.json contains invalid JSON."
            : "Could not read src/data/projects.json from disk.",
      },
      { status: 500 },
    );
  }
}

async function writeProjects(projects: Project[]) {
  try {
    await writeFile(PROJECTS_PATH, `${JSON.stringify(projects, null, 2)}\n`, "utf-8");
    return null;
  } catch (error) {
    console.error("Could not write src/data/projects.json:", error);
    return NextResponse.json(
      { error: "Could not write src/data/projects.json to disk." },
      { status: 500 },
    );
  }
}

async function parseRequestBody(request: Request): Promise<unknown | NextResponse> {
  try {
    return await request.json();
  } catch {
    return NextResponse.json(
      { error: "Request body must be valid JSON." },
      { status: 400 },
    );
  }
}

export async function POST(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const readOnly = await rejectProductionWrites();
  if (readOnly) return readOnly;

  const body = await parseRequestBody(request);
  if (body instanceof NextResponse) return body;

  const project = normalizeProject(body);
  if (!project) {
    return NextResponse.json({ error: "Invalid project data." }, { status: 400 });
  }

  const projects = await readProjects();
  if (projects instanceof NextResponse) return projects;

  if (projects.some((item) => item.slug === project.slug)) {
    return NextResponse.json(
      { error: "A project with this slug already exists." },
      { status: 409 },
    );
  }

  const updatedProjects = [...projects, project];
  const writeError = await writeProjects(updatedProjects);
  if (writeError) return writeError;

  return NextResponse.json({ success: true, project });
}

export async function PUT(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const readOnly = await rejectProductionWrites();
  if (readOnly) return readOnly;

  const body = await parseRequestBody(request);
  if (body instanceof NextResponse) return body;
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

  const projects = await readProjects();
  if (projects instanceof NextResponse) return projects;

  const index = projects.findIndex((item) => item.slug === originalSlug);
  if (index === -1) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  if (projects.some((item, itemIndex) => itemIndex !== index && item.slug === project.slug)) {
    return NextResponse.json(
      { error: "A project with this slug already exists." },
      { status: 409 },
    );
  }

  const updatedProjects = [...projects];
  updatedProjects[index] = project;
  const writeError = await writeProjects(updatedProjects);
  if (writeError) return writeError;

  return NextResponse.json({ success: true, project });
}

export async function DELETE(request: Request) {
  const unauthorized = await requireAdmin();
  if (unauthorized) return unauthorized;

  const readOnly = await rejectProductionWrites();
  if (readOnly) return readOnly;

  const body = await parseRequestBody(request);
  if (body instanceof NextResponse) return body;

  const slug =
    body && typeof body === "object" && "slug" in body &&
    typeof body.slug === "string"
      ? body.slug.trim()
      : "";
  if (!slug) {
    return NextResponse.json({ error: "A project slug is required." }, { status: 400 });
  }

  const projects = await readProjects();
  if (projects instanceof NextResponse) return projects;

  const updatedProjects = projects.filter((item) => item.slug !== slug);
  if (updatedProjects.length === projects.length) {
    return NextResponse.json({ error: "Project not found." }, { status: 404 });
  }

  const writeError = await writeProjects(updatedProjects);
  if (writeError) return writeError;

  return NextResponse.json({ success: true, slug });
}
