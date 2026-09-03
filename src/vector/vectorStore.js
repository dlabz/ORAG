// @ts-check

import fs from 'node:fs/promises';
import path from 'node:path';

/**
 * @fileoverview Zero-bloat Vector Store with local semantic embeddings and fallback hashing.
 * @module vector/vectorStore
 */

export class VectorStore {
  /**
   * @param {{ dimensions?: number }} [options]
   */
  constructor(options = {}) {
    this.dimensions = options.dimensions || 384;
    /** @type {Map<string, import('./vectorStore.d.ts').VectorDocument>} */
    this._docs = new Map();
    /** @type {any} */
    this._pipeline = null;
    this._pipelineLoading = false;
  }

  /**
   * Computes embedding vector for given text.
   * Uses @xenova/transformers if available, else fast deterministically normalized n-gram feature hashing.
   *
   * @param {string} text
   * @returns {Promise<number[]>}
   */
  async computeEmbedding(text) {
    const cleaned = text.trim();
    if (!cleaned) {
      return new Array(this.dimensions).fill(0);
    }

    try {
      if (!this._pipeline && !this._pipelineLoading) {
        this._pipelineLoading = true;
        const { pipeline, env } = await import('@xenova/transformers');
        env.allowLocalModels = true;
        env.useBrowserCache = false;
        this._pipeline = await pipeline('feature-extraction', 'Xenova/all-MiniLM-L6-v2');
      }
      if (this._pipeline) {
        const output = await this._pipeline(cleaned, { pooling: 'mean', normalize: true });
        return Array.from(output.data);
      }
    } catch {
      // Graceful fallback to deterministic high-dimension hashing
    }

    return this._fallbackHashEmbedding(cleaned, this.dimensions);
  }

  /**
   * Adds a single document, automatically computing embeddings if missing.
   *
   * @param {import('./vectorStore.d.ts').VectorDocument} doc
   */
  async addDocument(doc) {
    if (!doc.embedding) {
      doc.embedding = await this.computeEmbedding(doc.text);
    }
    this._docs.set(doc.id, doc);
  }

  /**
   * Adds multiple documents.
   *
   * @param {import('./vectorStore.d.ts').VectorDocument[]} docs
   */
  async addDocuments(docs) {
    for (const doc of docs) {
      await this.addDocument(doc);
    }
  }

  /**
   * Searches for top-k matching documents using cosine similarity.
   *
   * @param {string} query
   * @param {number} [topK=5]
   * @returns {Promise<import('./vectorStore.d.ts').SearchResult[]>}
   */
  async search(query, topK = 5) {
    const queryVector = await this.computeEmbedding(query);
    /** @type {import('./vectorStore.d.ts').SearchResult[]} */
    const results = [];

    for (const doc of this._docs.values()) {
      if (!doc.embedding) continue;
      const score = this._cosineSimilarity(queryVector, doc.embedding);
      results.push({ document: doc, score });
    }

    results.sort((a, b) => b.score - a.score);
    return results.slice(0, topK);
  }

  /**
   * @param {string} id
   * @returns {import('./vectorStore.d.ts').VectorDocument | undefined}
   */
  getDocument(id) {
    return this._docs.get(id);
  }

  /**
   * @param {string} id
   * @returns {boolean}
   */
  removeDocument(id) {
    return this._docs.delete(id);
  }

  clear() {
    this._docs.clear();
  }

  count() {
    return this._docs.size;
  }

  /**
   * Persists vector store to disk.
   *
   * @param {string} filePath
   */
  async saveToFile(filePath) {
    const resolved = path.resolve(filePath);
    await fs.mkdir(path.dirname(resolved), { recursive: true });
    const payload = {
      dimensions: this.dimensions,
      documents: Array.from(this._docs.values()),
    };
    await fs.writeFile(resolved, JSON.stringify(payload, null, 2), 'utf8');
  }

  /**
   * Loads documents and vectors from disk.
   *
   * @param {string} filePath
   */
  async loadFromFile(filePath) {
    const resolved = path.resolve(filePath);
    const content = await fs.readFile(resolved, 'utf8');
    const data = JSON.parse(content);
    if (data.dimensions) this.dimensions = data.dimensions;
    this.clear();
    if (Array.isArray(data.documents)) {
      for (const d of data.documents) {
        this._docs.set(d.id, d);
      }
    }
  }

  /**
   * Computes cosine similarity between two unit vectors.
   *
   * @private
   * @param {number[]} vecA
   * @param {number[]} vecB
   * @returns {number}
   */
  _cosineSimilarity(vecA, vecB) {
    let dot = 0;
    let normA = 0;
    let normB = 0;
    const len = Math.min(vecA.length, vecB.length);
    for (let i = 0; i < len; i++) {
      const a = vecA[i];
      const b = vecB[i];
      dot += a * b;
      normA += a * a;
      normB += b * b;
    }
    if (normA === 0 || normB === 0) return 0;
    return dot / (Math.sqrt(normA) * Math.sqrt(normB));
  }

  /**
   * Deterministic n-gram hash embedding generator.
   *
   * @private
   * @param {string} text
   * @param {number} dims
   * @returns {number[]}
   */
  _fallbackHashEmbedding(text, dims) {
    const vec = new Float64Array(dims);
    const words = text.toLowerCase().match(/\b\w+\b/g) || [];

    for (let i = 0; i < words.length; i++) {
      const word = words[i];
      let hash = 2166136261;
      for (let j = 0; j < word.length; j++) {
        hash ^= word.charCodeAt(j);
        hash = Math.imul(hash, 16777619);
      }
      const idx = Math.abs(hash) % dims;
      vec[idx] += 1.0;

      // Bigrams
      if (i > 0) {
        const bigram = `${words[i - 1]}_${word}`;
        let bHash = 2166136261;
        for (let j = 0; j < bigram.length; j++) {
          bHash ^= bigram.charCodeAt(j);
          bHash = Math.imul(bHash, 16777619);
        }
        const bIdx = Math.abs(bHash) % dims;
        vec[bIdx] += 1.5;
      }
    }

    // Normalize to unit length
    let norm = 0;
    for (let i = 0; i < dims; i++) norm += vec[i] * vec[i];
    if (norm > 0) {
      const sqrtNorm = Math.sqrt(norm);
      for (let i = 0; i < dims; i++) vec[i] /= sqrtNorm;
    }

    return Array.from(vec);
  }
}
