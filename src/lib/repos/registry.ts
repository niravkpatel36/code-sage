import type { RepoMetadata } from "../types";

// Simple in-memory registry. In a real deployment this would be persisted.
class RepoRegistry {
  private repos = new Map<string, RepoMetadata>();

  add(repo: RepoMetadata) {
    this.repos.set(repo.id, repo);
  }

  get(id: string): RepoMetadata | undefined {
    return this.repos.get(id);
  }

  all(): RepoMetadata[] {
    return Array.from(this.repos.values());
  }
}

export const repoRegistry = new RepoRegistry();

