// @ts-check

import { createOntologyNode, createOntologyEdge } from './schema.js';

/**
 * @fileoverview High-performance Directed Labeled Graph for Ontological Reasoning.
 * @module ontology/graph
 */

export class OntologicalGraph {
  /**
   * @param {string} [name='MLTMDllDOntology']
   */
  constructor(name = 'MLTMDllDOntology') {
    /** @type {string} */
    this.name = name;

    /** @type {Map<string, import('./schema.js').OntologyNode>} */
    this._nodes = new Map();

    /** @type {Map<string, import('./schema.js').OntologyEdge[]>} */
    this._outEdges = new Map();

    /** @type {Map<string, import('./schema.js').OntologyEdge[]>} */
    this._inEdges = new Map();

    /** @type {Set<string>} */
    this._edgeKeys = new Set();
  }

  /**
   * @param {import('./schema.js').OntologyNode} node
   */
  addNode(node) {
    const validated = createOntologyNode(node);
    this._nodes.set(validated.id, validated);
    if (!this._outEdges.has(validated.id)) {
      this._outEdges.set(validated.id, []);
    }
    if (!this._inEdges.has(validated.id)) {
      this._inEdges.set(validated.id, []);
    }
  }

  /**
   * @param {string} id
   * @returns {import('./schema.js').OntologyNode | undefined}
   */
  getNode(id) {
    return this._nodes.get(id);
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  hasNode(id) {
    return this._nodes.has(id);
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  removeNode(id) {
    if (!this._nodes.has(id)) return false;
    this._nodes.delete(id);

    // Clean up out edges
    const outList = this._outEdges.get(id) || [];
    for (const edge of outList) {
      this._edgeKeys.delete(`${edge.source}->${edge.relation}->${edge.target}`);
      const inList = this._inEdges.get(edge.target);
      if (inList) {
        const filtered = inList.filter((e) => e.source !== id);
        this._inEdges.set(edge.target, filtered);
      }
    }
    this._outEdges.delete(id);

    // Clean up in edges
    const inList = this._inEdges.get(id) || [];
    for (const edge of inList) {
      this._edgeKeys.delete(`${edge.source}->${edge.relation}->${edge.target}`);
      const oList = this._outEdges.get(edge.source);
      if (oList) {
        const filtered = oList.filter((e) => e.target !== id);
        this._outEdges.set(edge.source, filtered);
      }
    }
    this._inEdges.delete(id);

    return true;
  }

  /**
   * @returns {import('./schema.js').OntologyNode[]}
   */
  getAllNodes() {
    return Array.from(this._nodes.values());
  }

  /**
   * @param {import('./schema.js').OntologyEdge} edge
   */
  addEdge(edge) {
    const validated = createOntologyEdge(edge);
    const key = `${validated.source}->${validated.relation}->${validated.target}`;
    if (this._edgeKeys.has(key)) return;

    if (!this._nodes.has(validated.source)) {
      this.addNode({
        id: validated.source,
        type: 'entity',
        label: validated.source,
        description: `Implicit entity ${validated.source}`,
      });
    }
    if (!this._nodes.has(validated.target)) {
      this.addNode({
        id: validated.target,
        type: 'entity',
        label: validated.target,
        description: `Implicit entity ${validated.target}`,
      });
    }

    this._edgeKeys.add(key);

    const outList = this._outEdges.get(validated.source) || [];
    outList.push(validated);
    this._outEdges.set(validated.source, outList);

    const inList = this._inEdges.get(validated.target) || [];
    inList.push(validated);
    this._inEdges.set(validated.target, inList);
  }

  /**
   * @param {string} nodeId
   * @param {import('./schema.js').OntologyRelationType} [relation]
   * @returns {import('./schema.js').OntologyEdge[]}
   */
  getOutgoingEdges(nodeId, relation) {
    const edges = this._outEdges.get(nodeId) || [];
    if (!relation) return edges;
    return edges.filter((e) => e.relation === relation);
  }

  /**
   * @param {string} nodeId
   * @param {import('./schema.js').OntologyRelationType} [relation]
   * @returns {import('./schema.js').OntologyEdge[]}
   */
  getIncomingEdges(nodeId, relation) {
    const edges = this._inEdges.get(nodeId) || [];
    if (!relation) return edges;
    return edges.filter((e) => e.relation === relation);
  }

  /**
   * @returns {import('./schema.js').OntologyEdge[]}
   */
  getAllEdges() {
    /** @type {import('./schema.js').OntologyEdge[]} */
    const all = [];
    for (const edgeList of this._outEdges.values()) {
      all.push(...edgeList);
    }
    return all;
  }

  /**
   * @param {string} nodeId
   * @param {'out' | 'in' | 'both'} [direction='both']
   * @param {import('./schema.js').OntologyRelationType} [relation]
   * @returns {import('./schema.js').OntologyNode[]}
   */
  getNeighbors(nodeId, direction = 'both', relation) {
    /** @type {Set<string>} */
    const neighborIds = new Set();

    if (direction === 'out' || direction === 'both') {
      const outEdges = this.getOutgoingEdges(nodeId, relation);
      for (const e of outEdges) neighborIds.add(e.target);
    }

    if (direction === 'in' || direction === 'both') {
      const inEdges = this.getIncomingEdges(nodeId, relation);
      for (const e of inEdges) neighborIds.add(e.source);
    }

    /** @type {import('./schema.js').OntologyNode[]} */
    const result = [];
    for (const id of neighborIds) {
      const node = this._nodes.get(id);
      if (node) result.push(node);
    }
    return result;
  }

  /**
   * Performs k-hop BFS traversal from startNode.
   *
   * @param {string} startNodeId
   * @param {number} [maxHops=2]
   * @param {import('./schema.js').OntologyRelationType[]} [filterRelations]
   * @returns {import('./graph.d.ts').TraversalResult}
   */
  traverseKHop(startNodeId, maxHops = 2, filterRelations) {
    const visited = new Set([startNodeId]);
    /** @type {Record<string, number>} */
    const distances = { [startNodeId]: 0 };
    /** @type {import('./schema.js').OntologyEdge[]} */
    const collectedEdges = [];
    /** @type {string[]} */
    let queue = [startNodeId];
    let currentHop = 0;

    while (queue.length > 0 && currentHop < maxHops) {
      /** @type {string[]} */
      const nextQueue = [];
      currentHop++;

      for (const currentId of queue) {
        // Outgoing edges
        const outList = this._outEdges.get(currentId) || [];
        for (const edge of outList) {
          if (filterRelations && !filterRelations.includes(edge.relation)) continue;
          collectedEdges.push(edge);
          if (!visited.has(edge.target)) {
            visited.add(edge.target);
            distances[edge.target] = currentHop;
            nextQueue.push(edge.target);
          }
        }

        // Incoming edges (bidirectional traversal for context density)
        const inList = this._inEdges.get(currentId) || [];
        for (const edge of inList) {
          if (filterRelations && !filterRelations.includes(edge.relation)) continue;
          collectedEdges.push(edge);
          if (!visited.has(edge.source)) {
            visited.add(edge.source);
            distances[edge.source] = currentHop;
            nextQueue.push(edge.source);
          }
        }
      }
      queue = nextQueue;
    }

    /** @type {import('./schema.js').OntologyNode[]} */
    const collectedNodes = [];
    for (const id of visited) {
      const node = this._nodes.get(id);
      if (node) collectedNodes.push(node);
    }

    return {
      nodes: collectedNodes,
      edges: collectedEdges,
      distances,
    };
  }

  /**
   * Retrieves all taxonomic ancestors (e.g. following is_a / subClassOf).
   *
   * @param {string} nodeId
   * @param {import('./schema.js').OntologyRelationType} [relation='is_a']
   * @returns {import('./schema.js').OntologyNode[]}
   */
  getAncestors(nodeId, relation = 'is_a') {
    /** @type {import('./schema.js').OntologyNode[]} */
    const ancestors = [];
    const visited = new Set([nodeId]);
    let queue = [nodeId];

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      const edges = this.getOutgoingEdges(current).filter(
        (e) => e.relation === relation || e.relation === 'subClassOf'
      );
      for (const edge of edges) {
        if (!visited.has(edge.target)) {
          visited.add(edge.target);
          const parentNode = this._nodes.get(edge.target);
          if (parentNode) {
            ancestors.push(parentNode);
            queue.push(edge.target);
          }
        }
      }
    }
    return ancestors;
  }

  /**
   * Retrieves all taxonomic descendants.
   *
   * @param {string} nodeId
   * @param {import('./schema.js').OntologyRelationType} [relation='is_a']
   * @returns {import('./schema.js').OntologyNode[]}
   */
  getDescendants(nodeId, relation = 'is_a') {
    /** @type {import('./schema.js').OntologyNode[]} */
    const descendants = [];
    const visited = new Set([nodeId]);
    let queue = [nodeId];

    while (queue.length > 0) {
      const current = queue.shift();
      if (!current) continue;
      const edges = this.getIncomingEdges(current).filter(
        (e) => e.relation === relation || e.relation === 'subClassOf'
      );
      for (const edge of edges) {
        if (!visited.has(edge.source)) {
          visited.add(edge.source);
          const childNode = this._nodes.get(edge.source);
          if (childNode) {
            descendants.push(childNode);
            queue.push(edge.source);
          }
        }
      }
    }
    return descendants;
  }

  /**
   * Extracts a connected subgraph for given node seeds.
   *
   * @param {string[]} nodeIds
   * @param {number} [expansionHops=1]
   * @returns {import('./graph.d.ts').SubgraphResult}
   */
  findSubGraph(nodeIds, expansionHops = 1) {
    const includedNodeIds = new Set(nodeIds);
    /** @type {import('./schema.js').OntologyEdge[]} */
    const edges = [];

    for (const id of nodeIds) {
      if (!this._nodes.has(id)) continue;
      const traversal = this.traverseKHop(id, expansionHops);
      for (const n of traversal.nodes) includedNodeIds.add(n.id);
      for (const e of traversal.edges) edges.push(e);
    }

    // Deduplicate edges
    const uniqueEdgeKeys = new Set();
    /** @type {import('./schema.js').OntologyEdge[]} */
    const dedupedEdges = [];
    for (const e of edges) {
      const key = `${e.source}->${e.relation}->${e.target}`;
      if (!uniqueEdgeKeys.has(key)) {
        uniqueEdgeKeys.add(key);
        dedupedEdges.push(e);
      }
    }

    /** @type {import('./schema.js').OntologyNode[]} */
    const nodes = [];
    for (const id of includedNodeIds) {
      const n = this._nodes.get(id);
      if (n) nodes.push(n);
    }

    return { nodes, edges: dedupedEdges };
  }

  /**
   * Serializes the graph to JSON structure.
   *
   * @returns {import('./schema.js').OntologyGraphExport}
   */
  toJSON() {
    return {
      nodes: this.getAllNodes(),
      edges: this.getAllEdges(),
      metadata: {
        name: this.name,
        version: '1.0.0',
        generatedAt: new Date().toISOString(),
        nodeCount: this.getNodeCount(),
        edgeCount: this.getEdgeCount(),
      },
    };
  }

  /**
   * Loads nodes and edges from JSON structure.
   *
   * @param {import('./schema.js').OntologyGraphExport} data
   */
  loadJSON(data) {
    this.clear();
    if (data.metadata && data.metadata.name) {
      this.name = data.metadata.name;
    }
    if (Array.isArray(data.nodes)) {
      for (const n of data.nodes) this.addNode(n);
    }
    if (Array.isArray(data.edges)) {
      for (const e of data.edges) this.addEdge(e);
    }
  }

  /**
   * Exports the graph (or a subgraph) to Mermaid flowchart syntax.
   *
   * @param {string[]} [nodeIds]
   * @returns {string}
   */
  exportMermaid(nodeIds) {
    const targetNodes = nodeIds && nodeIds.length > 0
      ? this.findSubGraph(nodeIds, 1).nodes
      : this.getAllNodes();

    const targetNodeIds = new Set(targetNodes.map((n) => n.id));
    const targetEdges = this.getAllEdges().filter(
      (e) => targetNodeIds.has(e.source) && targetNodeIds.has(e.target)
    );

    const sanitizeId = (/** @type {string} */ str) =>
      str.replace(/[^a-zA-Z0-9_]/g, '_');

    const lines = ['flowchart TD'];

    for (const node of targetNodes) {
      const sid = sanitizeId(node.id);
      const label = (node.label || node.id).replace(/"/g, "'");
      if (node.type === 'class') {
        lines.push(`    ${sid}["🏛️ ${label}"]`);
      } else if (node.type === 'ast_symbol') {
        lines.push(`    ${sid}["⚙️ ${label}"]`);
      } else if (node.type === 'axiom') {
        lines.push(`    ${sid}{"⚖️ ${label}"}`);
      } else if (node.type === 'unit') {
        lines.push(`    ${sid}(["📏 ${label}"])`);
      } else {
        lines.push(`    ${sid}["${label}"]`);
      }
    }

    for (const edge of targetEdges) {
      const src = sanitizeId(edge.source);
      const tgt = sanitizeId(edge.target);
      lines.push(`    ${src} -->|${edge.relation}| ${tgt}`);
    }

    return lines.join('\n');
  }

  /**
   * Exports graph to JSON-LD standard structure.
   *
   * @param {import('./schema.js').JsonLdContext} [context]
   * @returns {import('./schema.js').JsonLdGraph}
   */
  exportJsonLd(context) {
    const defaultContext = {
      '@vocab': 'https://dlabz.org/ontology/mltm#',
      xsd: 'http://www.w3.org/2001/XMLSchema#',
      rdfs: 'http://www.w3.org/2000/01/rdf-schema#',
      is_a: { '@type': '@id' },
      part_of: { '@type': '@id' },
      computes: { '@type': '@id' },
      constrains: { '@type': '@id' },
      measured_in: { '@type': '@id' },
      governed_by: { '@type': '@id' },
      ...context,
    };

    /** @type {Array<Record<string, any>>} */
    const graphEntries = [];

    for (const node of this.getAllNodes()) {
      /** @type {Record<string, any>} */
      const entry = {
        '@id': node.id,
        '@type': node.type,
        'rdfs:label': node.label,
        'rdfs:comment': node.description,
      };
      if (node.domain) entry.domain = node.domain;
      if (node.properties && Object.keys(node.properties).length > 0) {
        entry.properties = node.properties;
      }
      if (node.axioms && node.axioms.length > 0) {
        entry.axioms = node.axioms;
      }

      // Add edge relationships
      const outEdges = this.getOutgoingEdges(node.id);
      for (const edge of outEdges) {
        if (!entry[edge.relation]) {
          entry[edge.relation] = edge.target;
        } else if (Array.isArray(entry[edge.relation])) {
          entry[edge.relation].push(edge.target);
        } else {
          entry[edge.relation] = [entry[edge.relation], edge.target];
        }
      }

      graphEntries.push(entry);
    }

    return {
      '@context': defaultContext,
      '@graph': graphEntries,
    };
  }

  clear() {
    this._nodes.clear();
    this._outEdges.clear();
    this._inEdges.clear();
    this._edgeKeys.clear();
  }

  getNodeCount() {
    return this._nodes.size;
  }

  getEdgeCount() {
    return this._edgeKeys.size;
  }
}
