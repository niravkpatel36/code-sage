import fs from "node:fs";
import path from "node:path";
import AdmZip from "adm-zip";
import { v4 as uuidv4 } from "uuid";
import type { RepoMetadata, RepoSource } from "../types";

const REPO_ROOT = path.join(process.cwd(), "data", "repos");

function ensureRepoRoot() {
  if (!fs.existsSync(REPO_ROOT)) {
    fs.mkdirSync(REPO_ROOT, { recursive: true });
  }
}

export async function extractUploadedZip(
  buffer: Buffer,
  originalFilename: string,
): Promise<RepoMetadata> {
  ensureRepoRoot();

  const id = uuidv4();
  const targetDir = path.join(REPO_ROOT, id);
  fs.mkdirSync(targetDir, { recursive: true });

  const zip = new AdmZip(buffer);
  zip.extractAllTo(targetDir, true);

  const baseName = path.basename(originalFilename).replace(/\.zip$/i, "");
  const source: RepoSource = {
    kind: "upload",
    originalFilename,
  };

  return {
    id,
    name: baseName || id,
    rootPath: targetDir,
    source,
    createdAt: new Date().toISOString(),
  };
}

