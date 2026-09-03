/**
 * @fileoverview Level 1 Structural AST for Watcher and Live Pipeline Sync.
 */

import { OntologicalGraph } from '../ontology/graph.d.ts';
import { VectorStore } from '../vector/vectorStore.d.ts';
import { AstOntologyExtractor } from '../extractor/astExtractor.d.ts';
import { OntologicalRetriever } from '../retriever/ontologicalRetriever.d.ts';

export interface WatcherOptions {
  patterns?: string[];
  ignored?: string[];
  cacheDir?: string;
  autoSave?: boolean;
}

export declare class OntologicalPipeline {
  constructor(options?: WatcherOptions);
  public readonly graph: OntologicalGraph;
  public readonly vectorStore: VectorStore;
  public readonly extractor: AstOntologyExtractor;
  public readonly retriever: OntologicalRetriever;
  public syncFile(filePath: string): Promise<void>;
  public syncAll(filePaths?: string[]): Promise<void>;
  public startWatcher(patterns?: string[]): Promise<any>;
  public saveCache(): Promise<void>;
  public loadCache(): Promise<boolean>;
}
