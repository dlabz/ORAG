// @ts-check

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { OntologicalGraph } from '../src/ontology/graph.js';
import { RELATIONS } from '../src/ontology/schema.js';
import { createMltmDomainOntology } from '../src/domain/mltmOntology.js';

describe('OntologicalGraph Engine', () => {
  test('adds and retrieves nodes and edges correctly', () => {
    const graph = new OntologicalGraph('TestOntology');
    graph.addNode({
      id: 'concept:WavePacket',
      type: 'class',
      label: 'Wave Packet',
      description: 'Localized wave packet',
    });
    graph.addNode({
      id: 'concept:PassiveWave',
      type: 'class',
      label: 'Passive Wave',
      description: 'Passively observed wave',
    });

    graph.addEdge({
      source: 'concept:PassiveWave',
      target: 'concept:WavePacket',
      relation: RELATIONS.IS_A,
    });

    assert.equal(graph.getNodeCount(), 2);
    assert.equal(graph.getEdgeCount(), 1);
    assert.equal(graph.hasNode('concept:WavePacket'), true);

    const outEdges = graph.getOutgoingEdges('concept:PassiveWave');
    assert.equal(outEdges.length, 1);
    assert.equal(outEdges[0].target, 'concept:WavePacket');
    assert.equal(outEdges[0].relation, 'is_a');

    const inEdges = graph.getIncomingEdges('concept:WavePacket');
    assert.equal(inEdges.length, 1);
    assert.equal(inEdges[0].source, 'concept:PassiveWave');
  });

  test('computes taxonomic ancestors and descendants', () => {
    const graph = new OntologicalGraph();
    graph.addNode({ id: 'A', type: 'class', label: 'Entity', description: '' });
    graph.addNode({ id: 'B', type: 'class', label: 'WaveEntity', description: '' });
    graph.addNode({ id: 'C', type: 'class', label: 'WavePacket', description: '' });
    graph.addNode({ id: 'D', type: 'class', label: 'PassiveWave', description: '' });

    graph.addEdge({ source: 'D', target: 'C', relation: RELATIONS.IS_A });
    graph.addEdge({ source: 'C', target: 'B', relation: RELATIONS.IS_A });
    graph.addEdge({ source: 'B', target: 'A', relation: RELATIONS.IS_A });

    const ancestors = graph.getAncestors('D');
    assert.deepEqual(ancestors.map((n) => n.id), ['C', 'B', 'A']);

    const descendants = graph.getDescendants('A');
    assert.deepEqual(descendants.map((n) => n.id), ['B', 'C', 'D']);
  });

  test('performs k-hop BFS traversal with distance tracking', () => {
    const graph = new OntologicalGraph();
    graph.addNode({ id: 'N1', type: 'entity', label: '1', description: '' });
    graph.addNode({ id: 'N2', type: 'entity', label: '2', description: '' });
    graph.addNode({ id: 'N3', type: 'entity', label: '3', description: '' });

    graph.addEdge({ source: 'N1', target: 'N2', relation: RELATIONS.DEPENDS_ON });
    graph.addEdge({ source: 'N2', target: 'N3', relation: RELATIONS.COMPUTES });

    const traversal1Hop = graph.traverseKHop('N1', 1);
    assert.equal(traversal1Hop.nodes.length, 2);
    assert.equal(traversal1Hop.distances['N1'], 0);
    assert.equal(traversal1Hop.distances['N2'], 1);

    const traversal2Hop = graph.traverseKHop('N1', 2);
    assert.equal(traversal2Hop.nodes.length, 3);
    assert.equal(traversal2Hop.distances['N3'], 2);
  });

  test('exports to Mermaid and JSON-LD syntax without errors', () => {
    const graph = createMltmDomainOntology();
    assert.ok(graph.getNodeCount() > 10);
    assert.ok(graph.getEdgeCount() > 10);

    const mermaid = graph.exportMermaid();
    assert.ok(mermaid.startsWith('flowchart TD'));
    assert.ok(mermaid.includes('Wave Packet'));

    const jsonld = graph.exportJsonLd();
    assert.ok(jsonld['@context']);
    assert.ok(Array.isArray(jsonld['@graph']));
    assert.ok(jsonld['@graph'].length > 10);
  });
});
