import git from "eve/extensions/git";

import { brokerGitHubLease, GITHUB_CONNECTOR } from "../lib/github";
import { ALLOWED_REPOS } from "../lib/projects";

export default git({
  github: {
    connector: GITHUB_CONNECTOR,
    broker: brokerGitHubLease,
    principalType: "app",
    authorize: ({ owner, repository }) =>
      repository === null ||
      ALLOWED_REPOS.includes(
        (repository.includes("/")
          ? repository
          : `${owner}/${repository}`
        ).toLowerCase(),
      ),
  },
});
