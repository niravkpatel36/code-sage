export type RepoSource =
  | { kind: "github"; url: string }
  | { kind: "upload"; originalFilename: string };

export interface RepoMetadata {
  id: string;
  name: string;
  rootPath: string;
  source: RepoSource;
  createdAt: string;
}

export interface FileChunk {
  id: string;
  repoId: string;
  filePath: string;
  startLine: number;
  endLine: number;
  content: string;
}

export interface EmbeddingRecord extends FileChunk {
  embedding: number[];
}

export interface RetrievedChunk extends FileChunk {
  score: number;
}

