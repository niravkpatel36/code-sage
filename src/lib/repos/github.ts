import path from "node:path";
import fs from "node:fs";
import simpleGit from "simple-git";
import { v4 as uuidv4 } from "uuid";
import type { RepoMetadata, RepoSource } from "../types";

const REPO_ROOT = path.join(process.cwd(), "data", "repos");

function ensureRepoRoot() {
  if (!fs.existsSync(REPO_ROOT)) {
    fs.mkdirSync(REPO_ROOT, { recursive: true });
  }
}

export async function cloneGithubRepo(url: string): Promise<RepoMetadata> {
  ensureRepoRoot();

  const id = uuidv4();
  const targetDir = path.join(REPO_ROOT, id);

  const git = simpleGit();
  await git.clone(url, targetDir, ["--depth", "1"]);

  const name = path.basename(url).replace(/\.git$/, "");
  const source: RepoSource = { kind: "github", url };

  return {
    id,
    name,
    rootPath: targetDir,
    source,
    createdAt: new Date().toISOString(),
  };
}

