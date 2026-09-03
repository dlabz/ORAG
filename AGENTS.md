# AGENTS.md - Ontological RAG Protocol

## 1. System Directive & Architecture
This repository implements an **Ontological Knowledge Graph RAG** engine for **MLTMDllD** (Multimodal DllD).
All code strictly conforms to the **DLabz Dual-Layer AST Protocol**:
- **Level 1 (AST Contracts)**: Deterministic structural definitions in `.d.ts`.
- **Level 2 (Implementation)**: Pure vanilla JavaScript (ESM, `node:`, web-standard APIs) annotated with `// @ts-check` and rich JSDoc. Zero compilation / build step required for runtime execution.

## 2. Interaction & Execution Constraints
- **Zero Fluff**: Keep outputs high-density, engineering-focused, and clinically precise.
- **Level 1 Contract Primacy**: Always inspect `.d.ts` declaration maps first. Never invent unprompted interfaces or helper functions.
- **Deterministic Type Safety**: Offload type checking to the IDE / TypeScript Language Server (`npm run check`).
- **Memory & Low GC**: Manipulate flat array buffers, structured maps, and streaming pipelines where applicable.

## 3. Tooling & Verification
- **Run Type Checks**: `npm run check` (runs `tsc --noEmit` across all `.js` and `.d.ts` files).
- **Run Test Suite**: `npm test` (uses Node's native `node --test`).
- **Run Query**: `npm run query -- "<query>"` or `node src/cli/cli.js query "<query>"`.
- **Export Graph**: `npm run export -- --format=mermaid|jsonld`.
