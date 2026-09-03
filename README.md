# Ontological RAG for MLTMDllD

> Knowledge Graph RAG combining deterministic AST symbol contracts, domain ontology axioms, and semantic vector retrieval for Multimodal DllD wave mechanics, distributed DSP, and hardware nodes.

Built with **zero-compilation vanilla JavaScript (ESM)**, Level 1 `.d.ts` structural maps, strict type checking via **`// @ts-check`**, and native POSIX automation.

---

## Architecture Overview

Standard vector RAG collapses complex domain relationships into flat text chunks. **Ontological RAG** lifts retrieval into a dual-layer cognitive graph:

1. **Formal Domain Ontology (`src/domain/`)**: Encapsulates wave mechanics, phase coherence thresholds, acoustic wave equations, MIMO delay smearing, GNA room correction, and hardware nodes (ESP32-C6, Orange Pi, XONE:96).
2. **Deterministic AST Extraction (`src/extractor/`)**: Parses vanilla JS and JSDoc comments via TypeScript's compiler API, automatically extracting Level 1 signatures, parameters, return types, and linking them to ontology nodes via `computes`, `depends_on`, `implements`, and `constrains`.
3. **Directed Labeled Knowledge Graph (`src/ontology/`)**: In-memory graph engine with fast bidirectional adjacency indexes, taxonomic inheritance traversal (`is_a`, `subClassOf`), and k-hop neighborhood expansion.
4. **Hybrid Retrieval (`src/retriever/`)**: Combines semantic embeddings with graph traversal to return high-density context payloads: exact TypeScript declarations, governing mathematical axioms, units, and Mermaid flowcharts with zero token bloat.

---

## Quick Start

### Installation

```bash
npm install
```

### Type Checking

Validate all JavaScript files against `.d.ts` structural declarations without transpilation:

```bash
npm run check
```

### Automated Tests

Run the native Node.js test suite:

```bash
npm test
```

---

## CLI Usage

### 1. Build & Index Source Code

Index local files or adjacent MLTM modules:

```bash
npm run build -- ../multimodal/src/wavePropagation.js
```

### 2. Query Ontological RAG

Execute a high-density query across ontology concepts, axioms, and AST contracts:

```bash
npm run query -- "insulation factor attenuation on wave correlation"
```

Output includes:
- 🏛️ **Ontological Concepts & Anchors** (with taxonomic inheritance)
- ⚖️ **Governing Axioms & Constraints** (equations and boundary rules)
- ⚙️ **Level 1 AST Contracts** (exact signatures and parameter types)
- 🔗 **Ontological Subgraph Relations** (typed edges)
- 📄 **Semantic Documentation Matches** (JSDoc snippets & examples)
- 🗺️ **Subgraph Topology** (Mermaid flowchart)

### 3. Interactive REPL

Explore the ontology graph and code contracts interactively:

```bash
npm run repl
```

### 4. Continuous Watcher

Run the live sync watcher during active development:

```bash
npm run watch
```

### 5. Export Graph

Export the ontology graph to Mermaid or JSON-LD:

```bash
npm run export -- --format=mermaid
npm run export -- --format=jsonld
```

---

## License

MIT © dlabz
