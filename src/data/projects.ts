import projectData from "./projects.json";

export type Project = {
  title: string;
  slug: string;
  period: string;
  role: string;
  description: string;
  technologies: string[];
  features: string[];
  github?: string;
};

export const projects: Project[] = projectData;