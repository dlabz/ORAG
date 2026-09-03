// @ts-check

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { createMltmDomainOntology } from '../src/domain/mltmOntology.js';
import { AstOntologyExtractor } from '../src/extractor/astExtractor.js';
import { VectorStore } from '../src/vector/vectorStore.js';
import { OntologicalRetriever } from '../src/retriever/ontologicalRetriever.js';

describe('OntologicalRetriever Hybrid Retrieval', () => {
  test('retrieves concept, axioms, AST signatures, and vector matches', async () => {
    const graph = createMltmDomainOntology();
    const extractor = new AstOntologyExtractor(graph);
    const vectorStore = new VectorStore();

    const sampleCode = `
/**
 * @typedef {Object} WavePacket
 * @property {number} frequency - Frequency in Hz
 */

/**
 * Cross-correlates passive and active wave signals with insulation attenuation.
 * @param {WavePacket} passiveSignal - Observed wave packet
 * @param {WavePacket} activeSignal - Transmitted wave packet
 * @param {number} [insulationFactor=1.0] - Barrier attenuation
 * @returns {CorrelationResult} Computed correlation metrics
 */
export function correlateWaves(passiveSignal, activeSignal, insulationFactor = 1.0) {
  return { correlationCoefficient: 0.95 };
}
`;

    await extractor.extractFile('wavePropagation.js', sampleCode);

    await vectorStore.addDocument({
      id: 'doc:correlateWaves',
      nodeId: 'ast:function:correlateWaves',
      text: 'Cross-correlates passive and active wave signals to determine transmission loss and phase lag under insulation attenuation.',
    });

    const retriever = new OntologicalRetriever(graph, vectorStore);
    const payload = await retriever.retrieve('how does insulation factor affect wave correlation?');

    assert.ok(payload.matchedConcepts.length > 0);
    assert.ok(payload.matchedConcepts.some((c) => c.label.includes('Insulation')));

    // Should include axioms
    assert.ok(payload.axioms.length > 0);

    // Should extract AST symbols
    assert.ok(payload.astSymbols.some((s) => s.signature.includes('correlateWaves')));

    // Should contain high-density formatted markdown
    assert.ok(payload.formattedContext.includes('Level 1 AST Contracts'));
    assert.ok(payload.formattedContext.includes('Ontological Concepts'));
    assert.ok(payload.formattedContext.includes('Governing Axioms'));
  });
});
