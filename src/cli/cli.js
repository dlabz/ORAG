#!/usr/bin/env node
// @ts-check

import { Command } from 'commander';
import chalk from 'chalk';
import readline from 'node:readline';
import path from 'node:path';
import { OntologicalPipeline } from '../watcher/watcher.js';

/**
 * @fileoverview CLI Entrypoint for Ontological RAG.
 * Zero-bloat, high-density query interface and pipeline orchestrator.
 */

const program = new Command();

program
  .name('ontological-rag')
  .description('Ontological Knowledge Graph RAG for MLTMDllD')
  .version('1.0.0');

// BUILD
program
  .command('build')
  .description('Build ontological graph, parse AST JSDoc, and compute vector embeddings')
  .argument('[files...]', 'Source files to index (defaults to current dir or multimodal)')
  .option('-c, --cache <dir>', 'Cache directory', '.ontology_cache')
  .action(async (files, options) => {
    console.log(chalk.bold.cyan('🏛️  Initializing Ontological RAG Pipeline...'));
    const pipeline = new OntologicalPipeline({ cacheDir: options.cache });

    let targetFiles = files;
    if (!targetFiles || targetFiles.length === 0) {
      // Look for multimodal or local src
      targetFiles = ['../multimodal/src/wavePropagation.js', 'src/**/*.js'];
    }

    console.log(chalk.gray(`Syncing target files: ${targetFiles.join(', ')}`));
    for (const file of targetFiles) {
      try {
        await pipeline.syncFile(file);
        console.log(chalk.green(`  ✓ Indexed: ${file}`));
      } catch {
        // file might not exist in relative path
      }
    }

    await pipeline.saveCache();
    console.log(chalk.bold.green(`✓ Knowledge Graph ready: ${pipeline.graph.getNodeCount()} nodes, ${pipeline.graph.getEdgeCount()} relations.`));
    console.log(chalk.bold.green(`✓ Vector Store ready: ${pipeline.vectorStore.count()} embedded chunks.`));
    console.log(chalk.dim(`Persisted to: ${path.resolve(options.cache)}`));
  });

// QUERY
program
  .command('query')
  .description('Run hybrid ontological query across knowledge graph, AST, and vector store')
  .argument('<query>', 'Search phrase or concept name')
  .option('-c, --cache <dir>', 'Cache directory', '.ontology_cache')
  .option('-h, --hops <number>', 'Expansion hops in ontology graph', '1')
  .option('-k, --top-k <number>', 'Vector match count', '3')
  .option('--no-mermaid', 'Omit Mermaid graph in output')
  .action(async (query, options) => {
    const pipeline = new OntologicalPipeline({ cacheDir: options.cache });
    await pipeline.loadCache();

    // If cache was empty, sync default MLTM files
    if (pipeline.graph.getNodeCount() <= 20) {
      try {
        await pipeline.syncFile('../multimodal/src/wavePropagation.js');
      } catch {}
    }

    const payload = await pipeline.retriever.retrieve(query, {
      expansionHops: parseInt(options.hops, 10),
      vectorTopK: parseInt(options.topK, 10),
      includeMermaid: options.mermaid,
    });

    console.log(payload.formattedContext);
  });

// EXPORT
program
  .command('export')
  .description('Export the ontology graph in Mermaid or JSON-LD format')
  .option('-f, --format <format>', 'Export format (mermaid, jsonld, json)', 'mermaid')
  .option('-c, --cache <dir>', 'Cache directory', '.ontology_cache')
  .action(async (options) => {
    const pipeline = new OntologicalPipeline({ cacheDir: options.cache });
    await pipeline.loadCache();

    if (options.format === 'mermaid') {
      console.log(pipeline.graph.exportMermaid());
    } else if (options.format === 'jsonld') {
      console.log(JSON.stringify(pipeline.graph.exportJsonLd(), null, 2));
    } else {
      console.log(JSON.stringify(pipeline.graph.toJSON(), null, 2));
    }
  });

// WATCH
program
  .command('watch')
  .description('Continuously watch source files and update ontological graph & vector store in real-time')
  .argument('[patterns...]', 'File glob patterns to watch', ['../multimodal/src/**/*.js', 'src/**/*.js'])
  .option('-c, --cache <dir>', 'Cache directory', '.ontology_cache')
  .action(async (patterns, options) => {
    console.log(chalk.bold.cyan('🔭 Starting Ontological RAG live sync watcher...'));
    const pipeline = new OntologicalPipeline({
      cacheDir: options.cache,
      patterns,
    });
    await pipeline.loadCache();
    await pipeline.startWatcher(patterns);
    console.log(chalk.green(`Watching patterns: ${patterns.join(', ')}`));
    console.log(chalk.dim('Press Ctrl+C to exit.'));
  });

// REPL
program
  .command('repl')
  .description('Interactive REPL session for querying ontology and AST')
  .option('-c, --cache <dir>', 'Cache directory', '.ontology_cache')
  .action(async (options) => {
    const pipeline = new OntologicalPipeline({ cacheDir: options.cache });
    await pipeline.loadCache();
    if (pipeline.graph.getNodeCount() <= 20) {
      try {
        await pipeline.syncFile('../multimodal/src/wavePropagation.js');
      } catch {}
    }

    console.log(chalk.bold.cyan('╔════════════════════════════════════════════════════════════╗'));
    console.log(chalk.bold.cyan('║               MLTMDllD Ontological RAG REPL                ║'));
    console.log(chalk.bold.cyan('╚════════════════════════════════════════════════════════════╝'));
    console.log(chalk.gray(`Nodes: ${pipeline.graph.getNodeCount()} | Edges: ${pipeline.graph.getEdgeCount()} | Vectors: ${pipeline.vectorStore.count()}`));
    console.log(chalk.dim('Type your query and press Enter. Type "exit" or "quit" to leave.\n'));

    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
      prompt: chalk.yellow('ontorag> '),
    });

    rl.prompt();

    rl.on('line', async (line) => {
      const q = line.trim();
      if (!q) {
        rl.prompt();
        return;
      }
      if (q === 'exit' || q === 'quit') {
        rl.close();
        return;
      }

      const result = await pipeline.retriever.retrieve(q);
      console.log('\n' + result.formattedContext + '\n');
      rl.prompt();
    });
  });

program.parse(process.argv);
