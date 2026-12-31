import git from "eve/extensions/git";

import { brokerGitHubLease, GITHUB_CONNECTOR } from "../lib/github";
import { ALLOWED_REPOS } from "../lib/projects";

// `authorize` is the only access control on `git__gh` / `git__pr`: a command
// runs only for a repository listed in agent/lib/projects.ts. The GitHub App's
// installation is the outer boundary; this is the inner one, so a confused
// model or a prompt injection cannot reach a repo the Discord command did not
// name.
//
// `repository` is null for commands that name no repo, such as `gh auth
// status`. Those are allowed so the agent can diagnose its own credentials;
// they cannot write to a repository the installation does not cover.
export default git({
  github: {
    connector: GITHUB_CONNECTOR,
    broker: brokerGitHubLease,
    principalType: "app",
    authorize: ({ owner, repository }) =>
      repository === null || ALLOWED_REPOS.includes(`${owner}/${repository}`.toLowerCase()),
  },
});
