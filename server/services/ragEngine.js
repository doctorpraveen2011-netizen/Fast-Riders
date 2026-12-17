/**
 * DISTRIBUTIVE IQ — ADVANCED RAG (RETRIEVAL-AUGMENTED GENERATION) ENGINE
 * Document Ingestion ➔ Recursive Chunking ➔ Hybrid Search & Retrieval ➔ Reranking ➔ Exact Citation Attribution
 */

/**
 * Split text into semantic chunks with sliding overlap
 */
export function chunkText(textOrOptions, optionsParam = {}) {
  let text = '';
  let options = optionsParam;

  if (typeof textOrOptions === 'object' && textOrOptions !== null) {
    text = textOrOptions.text || '';
    options = { ...textOrOptions, ...optionsParam };
  } else {
    text = textOrOptions || '';
  }

  const {
    chunkSize = options.chunkSizeWords || 180,
    chunkOverlap = options.overlapWords || 30,
    filename = options.documentTitle || 'document.txt',
    documentId = options.documentId || `doc_${Date.now()}`,
    documentTitle = options.documentTitle || filename,
    docType = options.docType || 'general',
  } = options;

  if (!text || typeof text !== 'string') return [];

  const allWords = text.split(/\s+/).filter(Boolean);
  if (allWords.length === 0) return [];

  const chunks = [];
  let chunkIndex = 0;
  let estimatedPage = 1;
  const step = Math.max(1, chunkSize - chunkOverlap);

  for (let i = 0; i < allWords.length; i += step) {
    const slice = allWords.slice(i, i + chunkSize);
    const chunkContent = slice.join(' ').trim();
    if (chunkContent.length > 10) {
      chunks.push({
        id: `CHK-${Date.now()}-${chunkIndex}`,
        document_id: documentId,
        document_title: documentTitle,
        chunk_index: chunkIndex,
        content: chunkContent,
        chunk_text: chunkContent,
        token_count: Math.round(slice.length * 1.3),
        page_number: estimatedPage,
        section_title: slice.slice(0, 6).join(' ') + '...',
        doc_type: docType,
        metadata: {
          filename,
          documentTitle,
          word_count: slice.length,
        },
      });
      chunkIndex++;
      if (chunkIndex % 3 === 0) estimatedPage++;
    }
    if (i + chunkSize >= allWords.length) break;
  }

  return chunks;
}

/**
 * Parse structured CSV or tabular text into chunks with column preserved
 */
export function chunkTabularCSV(csvOrOptions, optionsParam = {}) {
  let csvText = '';
  let filename = 'dataset.csv';
  let docId = `doc_${Date.now()}`;
  let docTitle = 'dataset.csv';

  if (typeof csvOrOptions === 'object' && csvOrOptions !== null) {
    csvText = csvOrOptions.csvContent || csvOrOptions.csvText || '';
    filename = csvOrOptions.documentTitle || csvOrOptions.filename || 'dataset.csv';
    docId = csvOrOptions.documentId || docId;
    docTitle = csvOrOptions.documentTitle || filename;
  } else {
    csvText = csvOrOptions || '';
    filename = typeof optionsParam === 'string' ? optionsParam : (optionsParam.filename || 'dataset.csv');
  }

  const lines = csvText.trim().split(/\r?\n/).filter(Boolean);
  if (lines.length === 0) return [];

  const header = lines[0];
  const chunks = [];
  const rowsPerChunk = 8;

  for (let i = 1; i < lines.length; i += rowsPerChunk) {
    const slice = lines.slice(i, i + rowsPerChunk);
    const chunkContent = `[TABLE COLUMNS: ${header}]\n` + slice.join('\n');
    chunks.push({
      id: `CHK-CSV-${Date.now()}-${Math.floor(i / rowsPerChunk)}`,
      document_id: docId,
      document_title: docTitle,
      chunk_index: Math.floor(i / rowsPerChunk),
      content: chunkContent,
      chunk_text: chunkContent,
      token_count: Math.round(chunkContent.length / 4),
      page_number: 1,
      section_title: `Rows ${i} to ${Math.min(lines.length - 1, i + rowsPerChunk - 1)}`,
      metadata: {
        filename,
        documentTitle: docTitle,
        rows_count: slice.length,
        type: 'tabular_dataset',
      },
    });
  }

  return chunks;
}

/**
 * Hybrid search across document chunks (Keyword + TF-IDF Term Proximity + Reranker)
 */
const DOMAIN_SYNONYMS = {
  brake: ['deceleration', 'braking', 'stop', 'halted'],
  deceleration: ['brake', 'braking', 'slowdown'],
  cold: ['cryo', 'cryogenic', 'temperature', 'chiller', 'vaccine', 'refrigerated'],
  temperature: ['cold', 'cryo', 'celsius', 'thermal'],
  backhaul: ['return', 'empty', 'deadhead', 'corridor'],
  return: ['backhaul', 'empty', 'reverse'],
  monsoon: ['rain', 'rainfall', 'waterlogging', 'flood', 'ghat', 'weather'],
  otp: ['handover', 'verification', 'pin', 'delivery'],
  storage: ['rack', 'pallet', 'warehouse', 'space', 'sqft'],
};

export function searchKnowledgeChunks(chunksOrObj = [], queryParam = '', optionsParam = {}) {
  let chunks = [];
  let query = queryParam;
  let options = optionsParam;

  if (typeof chunksOrObj === 'object' && !Array.isArray(chunksOrObj) && chunksOrObj !== null) {
    chunks = chunksOrObj.chunks || [];
    query = chunksOrObj.query || queryParam || '';
    options = {
      maxResults: chunksOrObj.maxResults || optionsParam.maxResults || 5,
      minScore: chunksOrObj.minScore !== undefined ? chunksOrObj.minScore : (optionsParam.minScore || 0.45),
      filterDocId: chunksOrObj.filterDocId || optionsParam.filterDocId || null,
    };
  } else {
    chunks = Array.isArray(chunksOrObj) ? chunksOrObj : [];
  }

  const { maxResults = 5, minScore = 0.45, filterDocId = null } = options;
  if (!chunks || chunks.length === 0 || !query) return [];

  const rawTerms = query
    .toLowerCase()
    .replace(/[^\w\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2);

  if (rawTerms.length === 0) return [];

  // Expand query with domain synonyms (lower weight than exact terms)
  const expanded = new Set(rawTerms);
  rawTerms.forEach((t) => {
    (DOMAIN_SYNONYMS[t] || []).forEach((syn) => expanded.add(syn));
  });

  const avgLen = Math.max(1, chunks.reduce((a, c) => a + (c.content?.length || 120), 0) / chunks.length);

  const scored = chunks
    .filter((c) => !filterDocId || c.document_id === filterDocId)
    .map((chunk) => {
      const contentLower = chunk.content.toLowerCase();
      let score = 0;
      let matchedPrimary = 0;

      rawTerms.forEach((term) => {
        if (contentLower.includes(term)) {
          matchedPrimary++;
          const occurrences = contentLower.split(term).length - 1;
          // BM25-inspired saturation
          const tfNorm = (occurrences * 1.6) / (occurrences + 0.6 + 0.4 * (contentLower.length / avgLen));
          score += 1.2 + tfNorm;
        }
      });

      expanded.forEach((syn) => {
        if (!rawTerms.includes(syn) && contentLower.includes(syn)) {
          score += 0.45;
        }
      });

      // Exact phrase match boost
      if (contentLower.includes(query.toLowerCase().trim())) {
        score += 4.5;
      }

      // Section / title match boost
      if (chunk.section_title && rawTerms.some((t) => chunk.section_title.toLowerCase().includes(t))) {
        score += 1.8;
      }

      const density = matchedPrimary / rawTerms.length;
      score *= 0.6 + density;

      return {
        chunk,
        score,
        matchedTerms: matchedPrimary,
      };
    })
    .filter((s) => s.score >= minScore);

  // Reranking by composite score
  scored.sort((a, b) => b.score - a.score);

  return scored.slice(0, maxResults).map((s) => ({
    ...s.chunk,
    relevance_score: parseFloat(s.score.toFixed(3)),
  }));
}

/**
 * Format retrieved knowledge chunks into prompt context with verified citations
 */
export function formatRAGContext(retrievedChunks = []) {
  if (!retrievedChunks || retrievedChunks.length === 0) {
    return { contextBlock: '', citations: [] };
  }

  const citations = [];
  let block = '### VERIFIED KNOWLEDGE BASE & UPLOADED DOCUMENT CITATIONS (RAG CONTEXT)\n';
  block += 'The following source excerpts are authoritative. Cite them using their document and page markers. Do NOT fabricate citations.\n\n';

  retrievedChunks.forEach((c, idx) => {
    const citationId = `[DOC-${idx + 1}]`;
    const docName = c.metadata?.filename || 'Document';
    const page = c.page_number || 1;

    block += `${citationId} Source: "${docName}", Page/Section: ${page} (${c.section_title || 'General'})\n`;
    block += `"""\n${c.content}\n"""\n\n`;

    citations.push({
      citation_id: citationId,
      document_id: c.document_id,
      filename: docName,
      page_number: page,
      section_title: c.section_title,
      snippet: c.content.slice(0, 160) + '...',
      relevance_score: c.relevance_score,
    });
  });

  return { contextBlock: block, contextText: block, citations };
}
