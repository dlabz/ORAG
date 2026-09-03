/**
 * @fileoverview Level 1 Structural AST for Ontological Metamodel.
 */

export type OntologyNodeType =
  | 'class'
  | 'entity'
  | 'property'
  | 'axiom'
  | 'unit'
  | 'ast_symbol';

export type OntologyRelationType =
  | 'is_a'
  | 'subClassOf'
  | 'part_of'
  | 'computes'
  | 'depends_on'
  | 'constrains'
  | 'measured_in'
  | 'governed_by'
  | 'targets_hardware'
  | 'implements'
  | 'relates_to'
  | 'has_property'
  | 'instance_of';

export interface AxiomDefinition {
  id: string;
  statement: string;
  formula?: string;
  formalRule?: string;
}

export interface OntologyNode {
  id: string;
  type: OntologyNodeType;
  label: string;
  description: string;
  domain?: string;
  axioms?: AxiomDefinition[];
  properties?: Record<string, any>;
  metadata?: Record<string, any>;
  sourceFile?: string;
  lineStart?: number;
  lineEnd?: number;
  rawDeclaration?: string;
}

export interface OntologyEdge {
  source: string;
  target: string;
  relation: OntologyRelationType;
  weight?: number;
  metadata?: Record<string, any>;
}

export interface OntologyGraphExport {
  nodes: OntologyNode[];
  edges: OntologyEdge[];
  metadata: {
    name: string;
    version: string;
    generatedAt: string;
    nodeCount: number;
    edgeCount: number;
  };
}

export interface JsonLdContext {
  [key: string]: any;
}

export interface JsonLdGraph {
  '@context': JsonLdContext;
  '@graph': Array<Record<string, any>>;
}

export declare const RELATIONS: {
  readonly IS_A: 'is_a';
  readonly SUBCLASS_OF: 'subClassOf';
  readonly PART_OF: 'part_of';
  readonly COMPUTES: 'computes';
  readonly DEPENDS_ON: 'depends_on';
  readonly CONSTRAINS: 'constrains';
  readonly MEASURED_IN: 'measured_in';
  readonly GOVERNED_BY: 'governed_by';
  readonly TARGETS_HARDWARE: 'targets_hardware';
  readonly IMPLEMENTS: 'implements';
  readonly RELATES_TO: 'relates_to';
  readonly HAS_PROPERTY: 'has_property';
  readonly INSTANCE_OF: 'instance_of';
};

export declare function createOntologyNode(options: OntologyNode): OntologyNode;
export declare function createOntologyEdge(options: OntologyEdge): OntologyEdge;

