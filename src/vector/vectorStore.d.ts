/**
 * @fileoverview Level 1 Structural AST for Vector Store and Embeddings.
 */

export interface VectorDocument {
  id: string;
  nodeId?: string;
  text: string;
  embedding?: number[];
  metadata?: Record<string, any>;
}

export interface SearchResult {
  document: VectorDocument;
  score: number;
}

export declare class VectorStore {
  constructor(options?: { dimensions?: number });
  public readonly dimensions: number;
  public addDocument(doc: VectorDocument): Promise<void>;
  public addDocuments(docs: VectorDocument[]): Promise<void>;
  public search(query: string, topK?: number): Promise<SearchResult[]>;
  public getDocument(id: string): VectorDocument | undefined;
  public removeDocument(id: string): boolean;
  public clear(): void;
  public count(): number;
  public saveToFile(filePath: string): Promise<void>;
  public loadFromFile(filePath: string): Promise<void>;
  public computeEmbedding(text: string): Promise<number[]>;
}
