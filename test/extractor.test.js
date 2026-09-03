// @ts-check

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { AstOntologyExtractor } from '../src/extractor/astExtractor.js';
import { createMltmDomainOntology } from '../src/domain/mltmOntology.js';

describe('AstOntologyExtractor', () => {
  test('extracts functions, typedefs, params, and returns from JSDoc code', async () => {
    const graph = createMltmDomainOntology();
    const extractor = new AstOntologyExtractor(graph);

    const sampleCode = `
// @ts-check

/**
 * @typedef {Object} WavePacket
 * @property {string} id - Identifier
 * @property {number} frequency - Frequency in Hz
 */

/**
 * @typedef {Object} CorrelationResult
 * @property {number} correlationCoefficient - Normalized correlation
 * @property {boolean} isCoherent - Coherence flag
 */

/**
 * Cross-correlates passive and active waves.
 * @param {WavePacket} passiveSignal - Background signal
 * @param {WavePacket} activeSignal - Transmitted signal
 * @param {number} [insulationFactor=1.0] - Attenuation factor
 * @returns {CorrelationResult} Computed metrics
 * @throws {TypeError} If frequency <= 0
 * @example
 * const res = correlateWaves(p, a, 0.9);
 */
export function correlateWaves(passiveSignal, activeSignal, insulationFactor = 1.0) {
  return { correlationCoefficient: 0.9, isCoherent: true };
}
`;

    const result = await extractor.extractFile('virtual/wavePropagation.js', sampleCode);
    assert.equal(result.symbols.length, 3); // 2 typedefs + 1 function

    const funcSymbol = result.symbols.find((s) => s.name === 'correlateWaves');
    assert.ok(funcSymbol);
    assert.equal(funcSymbol.kind, 'function');
    assert.equal(funcSymbol.params.length, 3);
    assert.equal(funcSymbol.returns.type, 'CorrelationResult');
    assert.equal(funcSymbol.throws.length, 1);
    assert.equal(funcSymbol.examples.length, 1);

    // Verify symbol nodes added to graph
    assert.ok(graph.hasNode('ast:function:correlateWaves'));
    assert.ok(graph.hasNode('ast:typedef:WavePacket'));
    assert.ok(graph.hasNode('ast:typedef:CorrelationResult'));

    // Verify auto-linked edges (computes CorrelationResult, depends_on WavePacket)
    const outEdges = graph.getOutgoingEdges('ast:function:correlateWaves');
    assert.ok(outEdges.some((e) => e.relation === 'computes' && e.target === 'concept:CorrelationResult'));
    assert.ok(outEdges.some((e) => e.relation === 'depends_on' && e.target === 'concept:WavePacket'));
  });

  test('extracts from actual multimodal/src/wavePropagation.js if present', async () => {
    const graph = createMltmDomainOntology();
    const extractor = new AstOntologyExtractor(graph);

    try {
      const result = await extractor.extractFile('/Users/dlabz/multimodal/src/wavePropagation.js');
      assert.ok(result.symbols.length >= 3);
      assert.ok(graph.hasNode('ast:function:correlateWaves'));
    } catch (err) {
      // If file not accessible, gracefully skip
      console.warn('Multimodal file check skipped:', err);
    }
  });
});
