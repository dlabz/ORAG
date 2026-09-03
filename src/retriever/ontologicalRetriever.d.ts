/**
 * @fileoverview Level 1 Structural AST for Hybrid Ontological Retriever.
 */

import { OntologicalGraph } from '../ontology/graph.d.ts';
import { VectorStore, SearchResult } from '../vector/vectorStore.d.ts';
import { OntologyNode, OntologyEdge, AxiomDefinition } from '../ontology/schema.d.ts';

export interface RetrievedAstSymbol {
  id: string;
  name: string;
  kind: string;
  signature: string;
  sourceFile?: string;
  lineStart?: number;
  lineEnd?: number;
  properties?: Record<string, any>;
}

export interface OntologicalRetrievalPayload {
  query: string;
  matchedConcepts: OntologyNode[];
  subgraphNodes: OntologyNode[];
  subgraphEdges: OntologyEdge[];
  axioms: AxiomDefinition[];
  astSymbols: RetrievedAstSymbol[];
  vectorMatches: SearchResult[];
  formattedContext: string;
}

export interface RetrieverOptions {
  expansionHops?: number;
  vectorTopK?: number;
  includeMermaid?: boolean;
}

export declare class OntologicalRetriever {
  constructor(
    graph: OntologicalGraph,
    vectorStore: VectorStore,
    options?: RetrieverOptions
  );
  public readonly graph: OntologicalGraph;
  public readonly vectorStore: VectorStore;
  public retrieve(query: string, options?: RetrieverOptions): Promise<OntologicalRetrievalPayload>;
}
