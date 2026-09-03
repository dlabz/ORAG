// @ts-check

import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import path from 'node:path';
import { OntologicalPipeline } from '../src/watcher/watcher.js';

describe('OntologicalPipeline End-to-End', () => {
  const testCacheDir = '.test_ontology_cache';

  test('indexes file, caches to disk, reloads, and answers query', async () => {
    await fs.rm(testCacheDir, { recursive: true, force: true });

    const pipeline = new OntologicalPipeline({ cacheDir: testCacheDir });

    const tmpSource = path.join(testCacheDir, 'testWave.js');
    await fs.mkdir(testCacheDir, { recursive: true });
    await fs.writeFile(
      tmpSource,
      `
/**
 * @typedef {Object} WavePacket
 * @property {number} frequency - Hz
 */

/**
 * Calculates phase lag between wave packets.
 * @param {WavePacket} passiveSignal
 * @param {WavePacket} activeSignal
 * @returns {number} Lag in milliseconds
 */
export function calculateLag(passiveSignal, activeSignal) {
  return 10.0;
}
`,
      'utf8'
    );

    await pipeline.syncFile(tmpSource);

    assert.ok(pipeline.graph.hasNode('ast:function:calculateLag'));
    assert.ok(pipeline.vectorStore.count() >= 1);

    // Persist and check files
    await pipeline.saveCache();
    const statGraph = await fs.stat(path.join(testCacheDir, 'ontology.json'));
    const statVec = await fs.stat(path.join(testCacheDir, 'vectors.json'));
    assert.ok(statGraph.size > 100);
    assert.ok(statVec.size > 100);

    // Reload in a fresh pipeline
    const pipeline2 = new OntologicalPipeline({ cacheDir: testCacheDir });
    const loaded = await pipeline2.loadCache();
    assert.equal(loaded, true);
    assert.ok(pipeline2.graph.hasNode('ast:function:calculateLag'));

    // Query
    const res = await pipeline2.retriever.retrieve('calculate lag between wave packets');
    assert.ok(res.formattedContext.includes('calculateLag'));

    // Cleanup
    await fs.rm(testCacheDir, { recursive: true, force: true });
  });
});
