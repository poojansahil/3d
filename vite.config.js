import { defineConfig } from "vite";

function resolveBase() {
  const isGitHubActions = process.env.GITHUB_ACTIONS === "true";
  if (!isGitHubActions) {
    return "/";
  }

  const repo = (process.env.GITHUB_REPOSITORY || "").split("/")[1] || "";
  if (!repo || repo.endsWith(".github.io")) {
    return "/";
  }

  return `/${repo}/`;
}

export default defineConfig({
  base: resolveBase(),
});
