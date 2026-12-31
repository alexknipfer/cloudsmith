export type Project = {
  /** Shown in the Discord project picker. */
  label: string;
  /** The choice value sent to the agent, and a repo it may push to. */
  repo: string;
};

export const PROJECTS = [
  { label: "Personal site", repo: "alexknipfer/lisaknipfer.com" },
] as const satisfies readonly Project[];

export const ALLOWED_REPOS: readonly string[] = (
  process.env.GITHUB_REPOS
    ? process.env.GITHUB_REPOS.split(",")
    : PROJECTS.map((p) => p.repo)
)
  .map((repo) => repo.trim().toLowerCase())
  .filter(Boolean);

export function isAllowedRepo(repo: string): boolean {
  return ALLOWED_REPOS.includes(repo.trim().toLowerCase());
}
