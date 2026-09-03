// @ts-check

import ts from 'typescript';
import fs from 'node:fs/promises';
import path from 'node:path';
import { OntologicalGraph } from '../ontology/graph.js';
import { RELATIONS } from '../ontology/schema.js';

/**
 * @fileoverview AST & JSDoc Ontological Extractor.
 * Parses vanilla JS with JSDoc annotations and integrates symbols into the knowledge graph.
 * @module extractor/astExtractor
 */

export class AstOntologyExtractor {
  /**
   * @param {OntologicalGraph} [graph]
   * @param {import('./astExtractor.d.ts').ExtractorOptions} [options]
   */
  constructor(graph, options = {}) {
    /** @type {OntologicalGraph} */
    this.graph = graph || new OntologicalGraph();
    this.options = {
      autoLinkDomainTypes: options.autoLinkDomainTypes !== false,
    };
  }

  /**
   * Parses a single source file and links symbols to the ontology.
   *
   * @param {string} filePath
   * @param {string} [fileContent]
   * @returns {Promise<import('./astExtractor.d.ts').ExtractionResult>}
   */
  async extractFile(filePath, fileContent) {
    const resolvedPath = path.resolve(filePath);
    const content = fileContent !== undefined
      ? fileContent
      : await fs.readFile(resolvedPath, 'utf8');

    const sourceFile = ts.createSourceFile(
      resolvedPath,
      content,
      ts.ScriptTarget.ES2022,
      true,
      ts.ScriptKind.JS
    );

    const symbols = this._extractSymbols(sourceFile, resolvedPath, content);
    let addedNodes = 0;
    let addedEdges = 0;

    for (const sym of symbols) {
      const symbolNodeId = `ast:${sym.kind}:${sym.name}`;
      const prevNodeCount = this.graph.getNodeCount();
      const prevEdgeCount = this.graph.getEdgeCount();

      this.graph.addNode({
        id: symbolNodeId,
        type: 'ast_symbol',
        label: `${sym.name} (${sym.kind})`,
        description: sym.description || `${sym.kind} ${sym.name}`,
        sourceFile: resolvedPath,
        lineStart: sym.lineStart,
        lineEnd: sym.lineEnd,
        rawDeclaration: sym.signature,
        properties: {
          kind: sym.kind,
          params: sym.params,
          returns: sym.returns,
          throws: sym.throws,
          examples: sym.examples,
        },
      });

      // Explicit ontology tags (e.g. @relatesTo, @ontology)
      for (const tag of sym.ontologyTags) {
        this.graph.addEdge({
          source: symbolNodeId,
          target: tag.target,
          relation: /** @type {import('../ontology/schema.js').OntologyRelationType} */ (tag.relation),
        });
      }

      // Semantic auto-linking for parameters & return types
      if (this.options.autoLinkDomainTypes) {
        // Return type relation
        if (sym.returns && sym.returns.type && sym.returns.type !== 'void') {
          const retType = sym.returns.type.trim();
          const targetConceptId = this._resolveConceptId(retType);
          this.graph.addEdge({
            source: symbolNodeId,
            target: targetConceptId,
            relation: RELATIONS.COMPUTES,
            metadata: { returnType: retType },
          });
        }

        // Parameter type relations
        for (const param of sym.params) {
          if (param.type) {
            const cleanType = param.type.replace(/[{}]/g, '').trim();
            const targetConceptId = this._resolveConceptId(cleanType);
            this.graph.addEdge({
              source: symbolNodeId,
              target: targetConceptId,
              relation: RELATIONS.DEPENDS_ON,
              metadata: { paramName: param.name, paramType: cleanType },
            });
          }
        }

        // Typedef mapping
        if (sym.kind === 'typedef') {
          const conceptId = this._resolveConceptId(sym.name);
          this.graph.addEdge({
            source: symbolNodeId,
            target: conceptId,
            relation: RELATIONS.IMPLEMENTS,
          });
        }
      }

      addedNodes += this.graph.getNodeCount() - prevNodeCount;
      addedEdges += this.graph.getEdgeCount() - prevEdgeCount;
    }

    return {
      sourceFile: resolvedPath,
      symbols,
      addedNodes,
      addedEdges,
    };
  }

  /**
   * Parses multiple source files.
   *
   * @param {string[]} filePaths
   * @returns {Promise<import('./astExtractor.d.ts').ExtractionResult[]>}
   */
  async extractFiles(filePaths) {
    const results = [];
    for (const fp of filePaths) {
      results.push(await this.extractFile(fp));
    }
    return results;
  }

  /**
   * Resolves a type or symbol name to a likely domain ontology concept identifier.
   *
   * @private
   * @param {string} name
   * @returns {string}
   */
  _resolveConceptId(name) {
    const candidateConcept = `concept:${name}`;
    if (this.graph.hasNode(candidateConcept)) return candidateConcept;

    const candidateProp = `prop:${name}`;
    if (this.graph.hasNode(candidateProp)) return candidateProp;

    // Direct match
    if (this.graph.hasNode(name)) return name;

    // Fallback: create or link as concept
    return `concept:${name}`;
  }

  /**
   * Extracts AST symbols and JSDoc metadata from a TypeScript SourceFile.
   *
   * @private
   * @param {ts.SourceFile} sourceFile
   * @param {string} filePath
   * @param {string} content
   * @returns {import('./astExtractor.d.ts').ExtractedSymbol[]}
   */
  _extractSymbols(sourceFile, filePath, content) {
    /** @type {import('./astExtractor.d.ts').ExtractedSymbol[]} */
    const symbols = [];

    // Extract @typedef blocks from raw comment ranges first
    const typedefRegex = /\/\*\*[\s\S]*?@typedef\s+\{([^}]+)\}\s+([a-zA-Z0-9_$]+)[\s\S]*?\*\//g;
    let match;
    while ((match = typedefRegex.exec(content)) !== null) {
      const fullComment = match[0];
      const baseType = match[1];
      const typeName = match[2];
      const lineStart = content.substring(0, match.index).split('\n').length;
      const lineEnd = content.substring(0, match.index + fullComment.length).split('\n').length;

      const parsedJSDoc = this._parseJSDocComment(fullComment);

      symbols.push({
        id: `typedef:${typeName}`,
        name: typeName,
        kind: 'typedef',
        signature: `type ${typeName} = ${baseType}`,
        description: parsedJSDoc.description,
        params: parsedJSDoc.params,
        returns: parsedJSDoc.returns,
        examples: parsedJSDoc.examples,
        throws: parsedJSDoc.throws,
        ontologyTags: parsedJSDoc.ontologyTags,
        sourceFile: filePath,
        lineStart,
        lineEnd,
        rawText: fullComment,
      });
    }

    /**
     * Recursive AST visitor
     * @param {ts.Node} node
     */
    const visit = (node) => {
      if (ts.isFunctionDeclaration(node) && node.name) {
        const name = node.name.text;
        const lineStart = sourceFile.getLineAndCharacterOfPosition(node.getStart()).line + 1;
        const lineEnd = sourceFile.getLineAndCharacterOfPosition(node.getEnd()).line + 1;
        const rawText = content.substring(node.getStart(), node.getEnd());

        // Extract only the immediate JSDoc comment directly preceding the node
        const jsDocComments = /** @type {any} */ (node).jsDoc || [];
        let combinedJsDoc = '';
        if (jsDocComments.length > 0) {
          combinedJsDoc = jsDocComments[jsDocComments.length - 1].getText();
        } else {
          // Check leading trivia - pick only the immediate preceding JSDoc block
          const leadingRanges = ts.getLeadingCommentRanges(content, node.getFullStart());
          if (leadingRanges && leadingRanges.length > 0) {
            const jsDocRanges = leadingRanges.filter((r) =>
              content.substring(r.pos, r.pos + 3) === '/**'
            );
            if (jsDocRanges.length > 0) {
              const lastRange = jsDocRanges[jsDocRanges.length - 1];
              combinedJsDoc = content.substring(lastRange.pos, lastRange.end);
            }
          }
        }

        const parsedJSDoc = this._parseJSDocComment(combinedJsDoc);

        // Parameter names from AST node
        /** @type {import('./astExtractor.d.ts').ExtractedParam[]} */
        const astParams = node.parameters.map((p) => {
          const pName = p.name.getText(sourceFile);
          const isOptional = !!p.questionToken || !!p.initializer;
          const matchedDoc = parsedJSDoc.params.find((docP) => docP.name === pName);
          return {
            name: pName,
            type: matchedDoc ? matchedDoc.type : 'any',
            description: matchedDoc ? matchedDoc.description : '',
            isOptional,
            defaultValue: p.initializer ? p.initializer.getText(sourceFile) : undefined,
          };
        });

        // Parameters explicitly documented in JSDoc @param that might not be in AST
        for (const docP of parsedJSDoc.params) {
          if (!astParams.some((p) => p.name === docP.name)) {
            astParams.push(docP);
          }
        }

        // Build concise signature
        const paramStr = astParams
          .map((p) => `${p.name}${p.isOptional ? '?' : ''}: ${p.type || 'any'}`)
          .join(', ');
        const retTypeStr = parsedJSDoc.returns.type || 'void';
        const signature = `function ${name}(${paramStr}): ${retTypeStr}`;

        symbols.push({
          id: `function:${name}`,
          name,
          kind: 'function',
          signature,
          description: parsedJSDoc.description,
          params: astParams,
          returns: parsedJSDoc.returns,
          examples: parsedJSDoc.examples,
          throws: parsedJSDoc.throws,
          ontologyTags: parsedJSDoc.ontologyTags,
          sourceFile: filePath,
          lineStart,
          lineEnd,
          rawText,
        });
      }

      ts.forEachChild(node, visit);
    };

    visit(sourceFile);
    return symbols;
  }

  /**
   * Parses raw JSDoc comment text into structured metadata.
   *
   * @private
   * @param {string} commentText
   * @returns {{
   *   description: string,
   *   params: import('./astExtractor.d.ts').ExtractedParam[],
   *   returns: { type: string, description: string },
   *   examples: string[],
   *   throws: string[],
   *   ontologyTags: Array<{ relation: string, target: string }>
   * }}
   */
  _parseJSDocComment(commentText) {
    const lines = commentText
      .split('\n')
      .map((l) => l.replace(/^\s*\/?\*+\/?\s?/, '').trimEnd());

    let descriptionLines = [];
    /** @type {import('./astExtractor.d.ts').ExtractedParam[]} */
    const params = [];
    let returns = { type: '', description: '' };
    /** @type {string[]} */
    const examples = [];
    /** @type {string[]} */
    const throwsList = [];
    /** @type {Array<{ relation: string, target: string }>} */
    const ontologyTags = [];

    let currentTag = '';
    let currentExample = '';

    for (const line of lines) {
      const trimmed = line.trim();
      if (!trimmed && !currentExample) continue;

      if (trimmed.startsWith('@')) {
        // Finalize previous example block if switching tags
        if (currentExample) {
          examples.push(currentExample.trim());
          currentExample = '';
        }

        const tagMatch = trimmed.match(/^@([a-zA-Z0-9_$-]+)(?:\s+(.*))?$/);
        if (tagMatch) {
          const tagName = tagMatch[1];
          const tagValue = tagMatch[2] || '';
          currentTag = tagName;

          if (tagName === 'param') {
            const pMatch = tagValue.match(/^\{([^}]+)\}\s+(?:\[([a-zA-Z0-9_$]+)(?:=([^\]]+))?\]|([a-zA-Z0-9_$]+))\s*(?:-\s*)?(.*)$/);
            if (pMatch) {
              const type = pMatch[1];
              const optionalName = pMatch[2];
              const defaultValue = pMatch[3];
              const normalName = pMatch[4];
              const desc = pMatch[5] || '';
              params.push({
                name: optionalName || normalName,
                type,
                description: desc,
                isOptional: !!optionalName,
                defaultValue,
              });
            }
          } else if (tagName === 'property') {
            const propMatch = tagValue.match(/^\{([^}]+)\}\s+(?:\[([a-zA-Z0-9_$]+)(?:=([^\]]+))?\]|([a-zA-Z0-9_$]+))\s*(?:-\s*)?(.*)$/);
            if (propMatch) {
              const type = propMatch[1];
              const optionalName = propMatch[2];
              const defaultValue = propMatch[3];
              const normalName = propMatch[4];
              const desc = propMatch[5] || '';
              params.push({
                name: optionalName || normalName,
                type,
                description: desc,
                isOptional: !!optionalName,
                defaultValue,
              });
            }
          } else if (tagName === 'returns' || tagName === 'return') {
            const rMatch = tagValue.match(/^\{([^}]+)\}\s*(?:-\s*)?(.*)$/);
            if (rMatch) {
              returns = { type: rMatch[1], description: rMatch[2] || '' };
            }
          } else if (tagName === 'throws') {
            throwsList.push(tagValue);
          } else if (tagName === 'example') {
            currentExample = tagValue ? tagValue + '\n' : '';
          } else if (tagName === 'relatesTo') {
            const parts = tagValue.split(/\s+/);
            if (parts.length >= 2) {
              ontologyTags.push({ relation: parts[0], target: parts[1] });
            }
          } else if (tagName === 'ontology' || tagName === 'concept') {
            ontologyTags.push({ relation: RELATIONS.IS_A, target: tagValue.trim() });
          } else if (tagName === 'axiom') {
            ontologyTags.push({ relation: RELATIONS.CONSTRAINS, target: tagValue.trim() });
          }
        }
      } else {
        if (currentTag === 'example') {
          currentExample += line + '\n';
        } else if (!currentTag) {
          descriptionLines.push(trimmed);
        }
      }
    }

    if (currentExample) {
      examples.push(currentExample.trim());
    }

    return {
      description: descriptionLines.join(' ').trim(),
      params,
      returns,
      examples,
      throws: throwsList,
      ontologyTags,
    };
  }
}
