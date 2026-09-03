/**
 * @fileoverview Level 1 Structural AST for Ontological Knowledge Graph.
 */

import {
  OntologyNode,
  OntologyEdge,
  OntologyRelationType,
  OntologyGraphExport,
  JsonLdContext,
  JsonLdGraph,
} from './schema.d.ts';

export interface TraversalResult {
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  distances: Record<string, number>;
}

export interface SubgraphResult {
  nodes: OntologyNode[];
  edges: OntologyEdge[];
}

export declare class OntologicalGraph {
  constructor(name?: string);
  public readonly name: string;
  public addNode(node: OntologyNode): void;
  public getNode(id: string): OntologyNode | undefined;
  public hasNode(id: string): boolean;
  public removeNode(id: string): boolean;
  public getAllNodes(): OntologyNode[];
  public addEdge(edge: OntologyEdge): void;
  public getOutgoingEdges(nodeId: string, relation?: OntologyRelationType): OntologyEdge[];
  public getIncomingEdges(nodeId: string, relation?: OntologyRelationType): OntologyEdge[];
  public getAllEdges(): OntologyEdge[];
  public getNeighbors(
    nodeId: string,
    direction?: 'out' | 'in' | 'both',
    relation?: OntologyRelationType
  ): OntologyNode[];
  public traverseKHop(
    startNodeId: string,
    maxHops?: number,
    filterRelations?: OntologyRelationType[]
  ): TraversalResult;
  public getAncestors(
    nodeId: string,
    relation?: OntologyRelationType
  ): OntologyNode[];
  public getDescendants(
    nodeId: string,
    relation?: OntologyRelationType
  ): OntologyNode[];
  public findSubGraph(
    nodeIds: string[],
    expansionHops?: number
  ): SubgraphResult;
  public toJSON(): OntologyGraphExport;
  public loadJSON(data: OntologyGraphExport): void;
  public exportMermaid(nodeIds?: string[]): string;
  public exportJsonLd(context?: JsonLdContext): JsonLdGraph;
  public clear(): void;
  public getNodeCount(): number;
  public getEdgeCount(): number;
}
