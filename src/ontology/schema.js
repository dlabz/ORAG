// @ts-check

/**
 * @fileoverview Ontological Metamodel schema definitions and validation utilities.
 * @module ontology/schema
 */

/**
 * Standard ontological relation types recognized by the system.
 * @readonly
 * @type {Record<string, import('./schema.js').OntologyRelationType>}
 */
export const RELATIONS = Object.freeze({
  IS_A: 'is_a',
  SUBCLASS_OF: 'subClassOf',
  PART_OF: 'part_of',
  COMPUTES: 'computes',
  DEPENDS_ON: 'depends_on',
  CONSTRAINS: 'constrains',
  MEASURED_IN: 'measured_in',
  GOVERNED_BY: 'governed_by',
  TARGETS_HARDWARE: 'targets_hardware',
  IMPLEMENTS: 'implements',
  RELATES_TO: 'relates_to',
  HAS_PROPERTY: 'has_property',
  INSTANCE_OF: 'instance_of',
});

/**
 * Creates an ontology node structure.
 *
 * @param {import('./schema.js').OntologyNode} options
 * @returns {import('./schema.js').OntologyNode}
 */
export function createOntologyNode(options) {
  if (!options.id || typeof options.id !== 'string') {
    throw new TypeError('OntologyNode must have a valid non-empty string id');
  }
  return {
    id: options.id,
    type: options.type || 'entity',
    label: options.label || options.id,
    description: options.description || '',
    domain: options.domain,
    axioms: options.axioms || [],
    properties: options.properties || {},
    metadata: options.metadata || {},
    sourceFile: options.sourceFile,
    lineStart: options.lineStart,
    lineEnd: options.lineEnd,
    rawDeclaration: options.rawDeclaration,
  };
}

/**
 * Creates an ontology edge structure.
 *
 * @param {import('./schema.js').OntologyEdge} options
 * @returns {import('./schema.js').OntologyEdge}
 */
export function createOntologyEdge(options) {
  if (!options.source || !options.target) {
    throw new TypeError('OntologyEdge requires valid source and target identifiers');
  }
  return {
    source: options.source,
    target: options.target,
    relation: options.relation || 'relates_to',
    weight: typeof options.weight === 'number' ? options.weight : 1.0,
    metadata: options.metadata || {},
  };
}
