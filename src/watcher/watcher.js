// @ts-check

import chokidar from 'chokidar';
import fs from 'node:fs/promises';
import path from 'node:path';
import { OntologicalGraph } from '../ontology/graph.js';
import { VectorStore } from '../vector/vectorStore.js';
import { AstOntologyExtractor } from '../extractor/astExtractor.js';
import { OntologicalRetriever } from '../retriever/ontologicalRetriever.js';
import { createMltmDomainOntology } from '../domain/mltmOntology.js';

/**
 * @fileoverview Live Synchronization Pipeline and File Watcher for Ontological RAG.
 * @module watcher/watcher
 */

export class OntologicalPipeline {
  /**
   * @param {import('./watcher.d.ts').WatcherOptions} [options]
   */
  constructor(options = {}) {
    this.options = {
      patterns: options.patterns || ['**/*.js', '**/*.ts', '!**/node_modules/**', '!**/.git/**'],
      ignored: options.ignored || ['**/node_modules/**', '**/.git/**', '**/.ontology_cache/**'],
      cacheDir: options.cacheDir || '.ontology_cache',
      autoSave: options.autoSave !== false,
    };

    /** @type {OntologicalGraph} */
    this.graph = createMltmDomainOntology();
    /** @type {VectorStore} */
    this.vectorStore = new VectorStore();
    /** @type {AstOntologyExtractor} */
    this.extractor = new AstOntologyExtractor(this.graph);
    /** @type {OntologicalRetriever} */
    this.retriever = new OntologicalRetriever(this.graph, this.vectorStore);
    /** @type {any} */
    this._watcher = null;
  }

  /**
   * Synchronizes a single file into the ontology and vector store.
   *
   * @param {string} filePath
   */
  async syncFile(filePath) {
    const extResult = await this.extractor.extractFile(filePath);

    // Vectorize extracted symbols & documentation chunks
    for (const sym of extResult.symbols) {
      const docText = [
        `Symbol: ${sym.name} (${sym.kind})`,
        `Signature: ${sym.signature}`,
        sym.description ? `Description: ${sym.description}` : '',
        sym.params && sym.params.length > 0
          ? `Parameters: ${sym.params.map((p) => `${p.name}: ${p.type}`).join(', ')}`
          : '',
        sym.returns && sym.returns.type ? `Returns: ${sym.returns.type}` : '',
        sym.examples && sym.examples.length > 0
          ? `Examples:\n${sym.examples.join('\n')}`
          : '',
      ]
        .filter(Boolean)
        .join('\n');

      await this.vectorStore.addDocument({
        id: `${path.basename(filePath)}#${sym.name}`,
        nodeId: `ast:${sym.kind}:${sym.name}`,
        text: docText,
        metadata: {
          sourceFile: filePath,
          symbolName: sym.name,
          kind: sym.kind,
        },
      });
    }

    if (this.options.autoSave) {
      await this.saveCache();
    }
  }

  /**
   * Synchronizes a list of files.
   *
   * @param {string[]} [filePaths]
   */
  async syncAll(filePaths) {
    if (filePaths && filePaths.length > 0) {
      for (const fp of filePaths) {
        await this.syncFile(fp);
      }
    } else {
      // Re-initialize core domain ontology and persist
      await this.saveCache();
    }
  }

  /**
   * Starts live chokidar watcher.
   *
   * @param {string[]} [patterns]
   * @returns {Promise<any>}
   */
  async startWatcher(patterns) {
    const watchPatterns = patterns || this.options.patterns || [];
    this._watcher = chokidar.watch(watchPatterns, {
      ignored: this.options.ignored,
      persistent: true,
      ignoreInitial: false,
    });

    this._watcher.on('add', async (/** @type {string} */ filePath) => {
      try {
        await this.syncFile(filePath);
      } catch (err) {
        console.error(`[OntologicalRAG] Failed syncing added file ${filePath}:`, err);
      }
    });

    this._watcher.on('change', async (/** @type {string} */ filePath) => {
      try {
        await this.syncFile(filePath);
      } catch (err) {
        console.error(`[OntologicalRAG] Failed syncing modified file ${filePath}:`, err);
      }
    });

    return this._watcher;
  }

  /**
   * Persists ontology graph and vector store to cacheDir.
   */
  async saveCache() {
    const cacheDir = path.resolve(this.options.cacheDir || '.ontology_cache');
    await fs.mkdir(cacheDir, { recursive: true });

    // Save graph JSON
    const graphData = this.graph.toJSON();
    await fs.writeFile(
      path.join(cacheDir, 'ontology.json'),
      JSON.stringify(graphData, null, 2),
      'utf8'
    );

    // Save vector store
    await this.vectorStore.saveToFile(path.join(cacheDir, 'vectors.json'));
  }

  /**
   * Attempts to load cached ontology and vectors.
   *
   * @returns {Promise<boolean>}
   */
  async loadCache() {
    const cacheDir = path.resolve(this.options.cacheDir || '.ontology_cache');
    const graphFile = path.join(cacheDir, 'ontology.json');
    const vectorFile = path.join(cacheDir, 'vectors.json');

    try {
      const graphContent = await fs.readFile(graphFile, 'utf8');
      this.graph.loadJSON(JSON.parse(graphContent));
      await this.vectorStore.loadFromFile(vectorFile);
      return true;
    } catch {
      return false;
    }
  }
}
