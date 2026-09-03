/**
 * @fileoverview Level 1 Structural AST for AST & JSDoc Ontological Extractor.
 */

import { OntologicalGraph } from '../ontology/graph.d.ts';

export interface ExtractedParam {
  name: string;
  type: string;
  description: string;
  isOptional: boolean;
  defaultValue?: string;
}

export interface ExtractedSymbol {
  id: string;
  name: string;
  kind: 'function' | 'typedef' | 'class' | 'interface' | 'variable';
  signature: string;
  description: string;
  params: ExtractedParam[];
  returns: { type: string; description: string };
  examples: string[];
  throws: string[];
  ontologyTags: Array<{ relation: string; target: string }>;
  sourceFile: string;
  lineStart: number;
  lineEnd: number;
  rawText: string;
}

export interface ExtractionResult {
  sourceFile: string;
  symbols: ExtractedSymbol[];
  addedNodes: number;
  addedEdges: number;
}

export interface ExtractorOptions {
  autoLinkDomainTypes?: boolean;
}

export declare class AstOntologyExtractor {
  constructor(graph?: OntologicalGraph, options?: ExtractorOptions);
  public readonly graph: OntologicalGraph;
  public extractFile(filePath: string, fileContent?: string): Promise<ExtractionResult>;
  public extractFiles(filePaths: string[]): Promise<ExtractionResult[]>;
}
