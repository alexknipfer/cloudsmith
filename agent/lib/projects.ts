/**
 * Projects this agent may open pull requests against.
 *
 * This table is the source of truth for three things:
 *   - the `project` choices offered on the slash command
 *   - the repo allowlist enforced by `git__gh` / `git__pr` (extensions/git.ts)
 *   - the `repository` auth attribute the session carries
 *
 * Adding a project means: add an entry here, register a matching choice on the
 * slash command (SETUP.md, "Adding a project"), redeploy.
 */
export type Project = {
  /** Shown in the Discord project picker. */
  label: string;
  /** The choice value sent to the agent, and a repo it may push to. */
  repo: string;
};

export const PROJECTS = [
  { label: "Personal site", repo: "alexknipfer/lisaknipfer.com" },
] as const satisfies readonly Project[];

/**
 * The repos the agent may push to and open pull requests on.
 *
 * Defaults to every project above. GITHUB_REPOS overrides it with an explicit
 * comma-separated list, for a repo the agent may touch but that should not
 * appear in the Discord picker.
 */
export const ALLOWED_REPOS: readonly string[] = (
  process.env.GITHUB_REPOS ? process.env.GITHUB_REPOS.split(",") : PROJECTS.map((p) => p.repo)
)
  .map((repo) => repo.trim().toLowerCase())
  .filter(Boolean);

export function isAllowedRepo(repo: string): boolean {
  return ALLOWED_REPOS.includes(repo.trim().toLowerCase());
}
