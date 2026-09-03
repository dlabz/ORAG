// @ts-check

import { OntologicalGraph } from '../ontology/graph.js';
import { VectorStore } from '../vector/vectorStore.js';

/**
 * @fileoverview Hybrid Ontological Retriever.
 * Combines graph traversal, taxonomic expansion, axiomatic constraint resolution, and semantic search.
 * @module retriever/ontologicalRetriever
 */

export class OntologicalRetriever {
  /**
   * @param {OntologicalGraph} graph
   * @param {VectorStore} vectorStore
   * @param {import('./ontologicalRetriever.d.ts').RetrieverOptions} [options]
   */
  constructor(graph, vectorStore, options = {}) {
    this.graph = graph;
    this.vectorStore = vectorStore;
    this.defaultOptions = {
      expansionHops: options.expansionHops || 1,
      vectorTopK: options.vectorTopK || 4,
      includeMermaid: options.includeMermaid !== false,
    };
  }

  /**
   * Retrieves high-density ontological context for an agent query.
   *
   * @param {string} query
   * @param {import('./ontologicalRetriever.d.ts').RetrieverOptions} [options]
   * @returns {Promise<import('./ontologicalRetriever.d.ts').OntologicalRetrievalPayload>}
   */
  async retrieve(query, options = {}) {
    const opts = { ...this.defaultOptions, ...options };
    const queryLower = query.toLowerCase();

    // 1. Ontological Concept Matching (Exact and Keyword token matching)
    const matchedConcepts = this._findMatchingConcepts(queryLower);

    // 2. Vector Semantic Retrieval
    const vectorMatches = await this.vectorStore.search(query, opts.vectorTopK);

    // Collect seed node IDs from both concept matches and vector chunk node references
    /** @type {Set<string>} */
    const seedNodeIds = new Set();
    for (const c of matchedConcepts) seedNodeIds.add(c.id);
    for (const vm of vectorMatches) {
      if (vm.document.nodeId && this.graph.hasNode(vm.document.nodeId)) {
        seedNodeIds.add(vm.document.nodeId);
      }
    }

    // 3. Multi-Hop Graph Expansion
    const subgraph = this.graph.findSubGraph(Array.from(seedNodeIds), opts.expansionHops);

    // 4. Collect Axioms & Governing Constraints
    /** @type {import('../ontology/schema.js').AxiomDefinition[]} */
    const axioms = [];
    const seenAxiomIds = new Set();

    for (const node of subgraph.nodes) {
      if (node.axioms && node.axioms.length > 0) {
        for (const ax of node.axioms) {
          if (!seenAxiomIds.has(ax.id)) {
            seenAxiomIds.add(ax.id);
            axioms.push(ax);
          }
        }
      }
    }

    // 5. Collect AST Symbols & Level 1 Signatures
    /** @type {import('./ontologicalRetriever.d.ts').RetrievedAstSymbol[]} */
    const astSymbols = [];
    for (const node of subgraph.nodes) {
      if (node.type === 'ast_symbol') {
        astSymbols.push({
          id: node.id,
          name: node.properties?.kind ? `${node.label}` : node.id,
          kind: node.properties?.kind || 'symbol',
          signature: node.rawDeclaration || node.label,
          sourceFile: node.sourceFile,
          lineStart: node.lineStart,
          lineEnd: node.lineEnd,
          properties: node.properties,
        });
      }
    }

    // 6. Format High-Density Context Payload (Zero Fluff, Tangential Precision)
    const formattedContext = this._synthesizeContext(
      query,
      matchedConcepts,
      subgraph.nodes,
      subgraph.edges,
      axioms,
      astSymbols,
      vectorMatches,
      opts.includeMermaid
    );

    return {
      query,
      matchedConcepts,
      subgraphNodes: subgraph.nodes,
      subgraphEdges: subgraph.edges,
      axioms,
      astSymbols,
      vectorMatches,
      formattedContext,
    };
  }

  /**
   * Scans graph nodes for matching terms in query.
   *
   * @private
   * @param {string} queryLower
   * @returns {import('../ontology/schema.js').OntologyNode[]}
   */
  _findMatchingConcepts(queryLower) {
    /** @type {import('../ontology/schema.js').OntologyNode[]} */
    const matches = [];
    const allNodes = this.graph.getAllNodes();

    const stopWords = new Set([
      'how', 'what', 'where', 'when', 'why', 'does', 'affect', 'and', 'the',
      'with', 'for', 'between', 'under', 'from', 'into', 'over', 'is', 'are',
      'of', 'to', 'in', 'a', 'an', 'or', 'on', 'at', 'by', 'do'
    ]);

    const queryTokens = (queryLower.match(/\b[a-z0-9_-]+\b/g) || [])
      .filter((t) => !stopWords.has(t) && t.length > 2);

    for (const node of allNodes) {
      const labelLower = node.label.toLowerCase();
      const idLower = node.id.toLowerCase();
      const cleanId = idLower.replace(/^[a-z]+:/, '');

      // 1. Direct substring match
      if (
        queryLower.includes(labelLower) ||
        queryLower.includes(cleanId) ||
        (cleanId.length > 3 && queryLower.includes(cleanId))
      ) {
        matches.push(node);
        continue;
      }

      // 2. Token overlap match
      const nodeTokens = `${labelLower} ${cleanId}`
        .match(/\b[a-z0-9_-]+\b/g) || [];

      let tokenOverlap = 0;
      for (const qt of queryTokens) {
        if (nodeTokens.some((nt) => nt === qt || (qt.length > 3 && nt.includes(qt)))) {
          tokenOverlap++;
        }
      }

      if (tokenOverlap >= 2 || (tokenOverlap === 1 && queryTokens.length <= 2)) {
        matches.push(node);
      }
    }

    return matches;
  }

  /**
   * Synthesizes dense markdown output.
   *
   * @private
   * @param {string} query
   * @param {import('../ontology/schema.js').OntologyNode[]} matchedConcepts
   * @param {import('../ontology/schema.js').OntologyNode[]} subgraphNodes
   * @param {import('../ontology/schema.js').OntologyEdge[]} subgraphEdges
   * @param {import('../ontology/schema.js').AxiomDefinition[]} axioms
   * @param {import('./ontologicalRetriever.d.ts').RetrievedAstSymbol[]} astSymbols
   * @param {import('../vector/vectorStore.d.ts').SearchResult[]} vectorMatches
   * @param {boolean} [includeMermaid=true]
   * @returns {string}
   */
  _synthesizeContext(
    query,
    matchedConcepts,
    subgraphNodes,
    subgraphEdges,
    axioms,
    astSymbols,
    vectorMatches,
    includeMermaid = true
  ) {
    const sections = [];

    sections.push(`### Ontological Retrieval Context for: "${query}"\n`);

    // 1. Matched Concepts & Taxonomic Anchors
    if (matchedConcepts.length > 0) {
      sections.push('#### 🏛️ Ontological Concepts & Anchors');
      for (const mc of matchedConcepts) {
        const ancestors = this.graph.getAncestors(mc.id);
        const hierarchyStr = ancestors.length > 0
          ? ` [inherits: ${ancestors.map((a) => a.label).join(' -> ')}]`
          : '';
        sections.push(`- **${mc.label}** (\`${mc.id}\`)${hierarchyStr}: ${mc.description}`);
      }
      sections.push('');
    }

    // 2. Governing Axioms & Hard Constraints
    if (axioms.length > 0) {
      sections.push('#### ⚖️ Governing Axioms & Constraints');
      for (const ax of axioms) {
        const formula = ax.formula ? ` | \`${ax.formula}\`` : '';
        const formal = ax.formalRule ? ` | rule: \`${ax.formalRule}\`` : '';
        sections.push(`- **${ax.id}**: ${ax.statement}${formula}${formal}`);
      }
      sections.push('');
    }

    // 3. Level 1 AST Contracts & Exact Declarations
    if (astSymbols.length > 0) {
      sections.push('#### ⚙️ Level 1 AST Contracts');
      for (const sym of astSymbols) {
        const loc = sym.sourceFile ? ` // ${sym.sourceFile}:${sym.lineStart}` : '';
        sections.push('```typescript' + loc);
        sections.push(sym.signature);
        if (sym.properties && sym.properties.params && sym.properties.params.length > 0) {
          for (const p of sym.properties.params) {
            sections.push(`// @param ${p.name}: ${p.type} - ${p.description}`);
          }
        }
        if (sym.properties && sym.properties.returns && sym.properties.returns.type) {
          sections.push(`// @returns ${sym.properties.returns.type} - ${sym.properties.returns.description}`);
        }
        sections.push('```');
      }
      sections.push('');
    }

    // 4. Ontological Relationships (1-Hop Subgraph Edges)
    if (subgraphEdges.length > 0) {
      sections.push('#### 🔗 Ontological Subgraph Relations');
      const edgeSummary = subgraphEdges
        .slice(0, 15)
        .map((e) => `\`${e.source}\` --[${e.relation}]--> \`${e.target}\``)
        .join('\n');
      sections.push(edgeSummary);
      sections.push('');
    }

    // 5. Semantic Vector Documentation Chunks
    if (vectorMatches.length > 0) {
      sections.push('#### 📄 Semantic Documentation Matches');
      for (const vm of vectorMatches) {
        sections.push(`> **[Score: ${vm.score.toFixed(3)}]** ${vm.document.id}`);
        sections.push(vm.document.text.split('\n').map((l) => `> ${l}`).join('\n'));
        sections.push('');
      }
    }

    // 6. Subgraph Visual Flowchart
    if (includeMermaid && subgraphNodes.length > 0) {
      sections.push('#### 🗺️ Subgraph Topology');
      sections.push('```mermaid');
      sections.push(this.graph.exportMermaid(subgraphNodes.map((n) => n.id)));
      sections.push('```');
      sections.push('');
    }

    return sections.join('\n');
  }
}
