import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import {
  verifySession,
  SESSION_COOKIE,
} from "@/lib/auth";

const GITHUB_API = "https://api.github.com";
const PROJECTS_PATH = "src/data/projects.json";

export async function PUT(request: Request) {
  try {
    // 1. Verify admin session
    const cookieStore = await cookies();
    const sessionToken = cookieStore.get(SESSION_COOKIE)?.value;

    if (!sessionToken) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
    );
    }

    const authenticated = await verifySession(sessionToken);

    if (!authenticated) {
    return NextResponse.json(
        { error: "Unauthorized" },
        { status: 401 }
    );
    }

    // 2. Verify GitHub configuration
    const token = process.env.GITHUB_TOKEN;
    const owner = process.env.GITHUB_OWNER;
    const repo = process.env.GITHUB_REPO;

    if (!token || !owner || !repo) {
      return NextResponse.json(
        { error: "GitHub configuration is missing." },
        { status: 500 }
      );
    }

    // 3. Receive project data
    const body = await request.json();

    const {
      title,
      slug,
      period,
      role,
      description,
      technologies,
      features,
      github,
    } = body;

    // 4. Basic server-side validation
    if (
      typeof title !== "string" ||
      typeof slug !== "string" ||
      typeof period !== "string" ||
      typeof role !== "string" ||
      typeof description !== "string" ||
      !Array.isArray(technologies) ||
      !Array.isArray(features)
    ) {
      return NextResponse.json(
        { error: "Invalid project data." },
        { status: 400 }
      );
    }

    // 5. Read current projects.json from GitHub
    const fileResponse = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}/contents/${PROJECTS_PATH}`,
      {
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2026-03-10",
        },
        cache: "no-store",
      }
    );

    if (!fileResponse.ok) {
      const error = await fileResponse.text();

      console.error("GitHub read error:", error);

      return NextResponse.json(
        { error: "Failed to read projects from GitHub." },
        { status: 502 }
      );
    }

    const file = await fileResponse.json();

    // GitHub returns Base64 content
    const currentContent = Buffer.from(
      file.content,
      "base64"
    ).toString("utf-8");

    const currentProjects = JSON.parse(currentContent);

    if (!Array.isArray(currentProjects)) {
      return NextResponse.json(
        { error: "projects.json does not contain an array." },
        { status: 500 }
      );
    }

    // 6. Find project
    const projectIndex = currentProjects.findIndex(
      (project) => project.slug === slug
    );

    if (projectIndex === -1) {
      return NextResponse.json(
        { error: "Project not found." },
        { status: 404 }
      );
    }

    // 7. Update project
    currentProjects[projectIndex] = {
      title: title.trim(),
      slug: slug.trim(),
      period: period.trim(),
      role: role.trim(),
      description: description.trim(),
      technologies,
      features,
      ...(typeof github === "string" && github.trim()
        ? { github: github.trim() }
        : {}),
    };

    // 8. Convert updated JSON to Base64
    const updatedContent = JSON.stringify(
      currentProjects,
      null,
      2
    ) + "\n";

    const encodedContent = Buffer.from(
      updatedContent,
      "utf-8"
    ).toString("base64");

    // 9. Commit the change to GitHub
    const updateResponse = await fetch(
      `${GITHUB_API}/repos/${owner}/${repo}/contents/${PROJECTS_PATH}`,
      {
        method: "PUT",
        headers: {
          Accept: "application/vnd.github+json",
          Authorization: `Bearer ${token}`,
          "X-GitHub-Api-Version": "2026-03-10",
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          message: `Update project: ${title.trim()}`,
          content: encodedContent,
          sha: file.sha,
        }),
      }
    );

    if (!updateResponse.ok) {
      const error = await updateResponse.text();

      console.error("GitHub update error:", error);

      return NextResponse.json(
        { error: "Failed to update projects on GitHub." },
        { status: 502 }
      );
    }

    const result = await updateResponse.json();

    return NextResponse.json({
      success: true,
      message: "Project updated successfully.",
      commit: result.commit?.html_url ?? null,
    });
  } catch (error) {
    console.error("Project update error:", error);

    return NextResponse.json(
      { error: "Internal server error." },
      { status: 500 }
    );
  }
}