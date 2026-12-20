import { projects as defaultProjects, type Project } from "@/data/projects";

const STORAGE_KEY = "admin-projects";
let cachedProjects: Project[] | null = null;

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
    Array.isArray(project.technologies) &&
    project.technologies.every((item) => typeof item === "string") &&
    Array.isArray(project.features) &&
    project.features.every((item) => typeof item === "string") &&
    (project.github === undefined || typeof project.github === "string")
  );
}

function readStoredProjects(): Project[] {
  const stored = window.sessionStorage.getItem(STORAGE_KEY);

  if (!stored) {
    return [...defaultProjects];
  }

  try {
    const parsed: unknown = JSON.parse(stored);

    if (Array.isArray(parsed) && parsed.every(isProject)) {
      return parsed;
    }

    window.sessionStorage.removeItem(STORAGE_KEY);
  } catch {
    window.sessionStorage.removeItem(STORAGE_KEY);
  }

  return [...defaultProjects];
}

export function getAdminProjectsSnapshot(): Project[] {
  if (typeof window === "undefined") {
    return defaultProjects;
  }

  if (cachedProjects === null) {
    cachedProjects = readStoredProjects();
  }

  return cachedProjects;
}

export function getDefaultAdminProjectsSnapshot(): Project[] {
  return defaultProjects;
}

export function subscribeToAdminProjects(callback: () => void) {
  const handleStorage = (event: StorageEvent) => {
    if (event.key === STORAGE_KEY || event.key === null) {
      cachedProjects = null;
      callback();
    }
  };
  window.addEventListener("storage", handleStorage);
  return () => window.removeEventListener("storage", handleStorage);
}

export function setAdminProjects(nextProjects: Project[]) {
  window.sessionStorage.setItem(STORAGE_KEY, JSON.stringify(nextProjects));
  cachedProjects = nextProjects;
}
