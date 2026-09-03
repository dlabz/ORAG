---
name: ontological-rag
description: Search, inspect, and reason across MLTMDllD domain ontology, AST symbol contracts, and acoustic wave physics without token waste.
---

# MLTMDllD Ontological RAG Skill

This skill enables AI agents and systems to query the **MLTMDllD** (Multimodal DllD) knowledge base, combining formal ontology reasoning (taxonomies, axioms, physical constraints) with deterministic AST symbol contracts (`.d.ts`) and vector search.

## When to Use

- When needing to look up acoustic wave equations, phase coherence thresholds, or transmission loss models.
- When retrieving exact Level 1 AST contracts (`.d.ts`), function signatures, or parameter types for MLTMDllD modules.
- When determining domain axioms, physical units (`Hz`, `Radians`, `dB`), or governing laws before writing code.
- When inspecting relationships between DSP modules (`GNARoomCorrection`, `MIMODelaySmear`), hardware nodes (`ESP32-C6`, `OrangePi`), and wave mechanics.

## Core CLI Workflows

### 1. Hybrid Ontological Query
Query without reading large source files into LLM context:
```bash
npx ontorag query "<search query or concept>"
```
Examples:
```bash
npx ontorag query "phase coherence and frequency threshold"
npx ontorag query "insulation factor attenuation"
npx ontorag query "correlateWaves function signature"
npx ontorag query "ESP32-C6 multicast audio bus"
```

The output provides:
- **🏛️ Ontological Concepts & Anchors**: Domain classes, parent taxonomy, and definitions.
- **⚖️ Governing Axioms & Constraints**: Hard physical laws and mathematical boundary rules.
- **⚙️ Level 1 AST Contracts**: Exact TypeScript declarations, parameters, and return types.
- **🔗 Ontological Subgraph Relations**: Connected 1-hop graph edges (`computes`, `depends_on`, `constrains`, `measured_in`).
- **📄 Semantic Documentation Matches**: Scored JSDoc examples and parameter explanations.
- **🗺️ Subgraph Topology**: Valid Mermaid flowchart of the active semantic subgraph.

### 2. Exporting Knowledge Graph
Export the ontology graph for external reasoning or visualization:
```bash
npx ontorag export --format=mermaid
npx ontorag export --format=jsonld
```

### 3. Real-Time Watcher
During development, run the live watcher to update AST contracts and ontology models automatically upon file edits:
```bash
npx ontorag watch
```

### 4. Interactive REPL
Launch an interactive shell to explore concepts and contracts:
```bash
npx ontorag repl
```

## AI Context Efficiency Principles

1. **Query OntoRAG Before Reading Raw Files**: Never run `view_file` on large modules to find a signature or constraint. Use `npx ontorag query "<concept>"` to get the exact Level 1 contract and governing axioms.
2. **Respect Level 1 AST Boundaries**: Do not invent types or fields outside the AST contract.
3. **Preserve Ontological JSDoc Tags**: When writing or updating code, use standard JSDoc tags (`@param`, `@returns`, `@typedef`) along with ontology extension tags (`@relatesTo <rel> <target>`, `@axiom <rule>`).
