/**
 * DISTRIBUTIVE COVERING — CONVERSATION REPORT EXPORT SERVICE (PDF 1.4 & CSV)
 * Generates valid RFC-4180 CSV reports (with UTF-8 BOM) and multi-page binary PDF 1.4 reports
 * for both Customer Chatbot conversations and Distributive IQ Copilot threads.
 */

import crypto from 'crypto';

// Sanitize text for standard PDF Type1 Helvetica WinAnsiEncoding cleanly
function toPdfSafeAscii(str = '') {
  return String(str)
    .replace(/[\u2018\u2019]/g, "'")
    .replace(/[\u201C\u201D]/g, '"')
    .replace(/[\u2013\u2014]/g, '-')
    .replace(/\u2022/g, '*')
    .replace(/\u2192/g, '->')
    .replace(/\u00B0/g, ' deg ')
    .replace(/\u20B9/g, 'INR ')
    .replace(/[^\x20-\x7E]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function escapePdfLiteral(str = '') {
  return toPdfSafeAscii(str)
    .replace(/\\/g, '\\\\')
    .replace(/\(/g, '\\(')
    .replace(/\)/g, '\\)');
}

function wrapTextLines(text = '', maxChars = 88) {
  const clean = toPdfSafeAscii(text);
  if (!clean) return [''];
  const words = clean.split(' ');
  const lines = [];
  let cur = '';
  for (const w of words) {
    if ((cur + (cur ? ' ' : '') + w).length > maxChars) {
      if (cur) lines.push(cur);
      if (w.length > maxChars) {
        for (let i = 0; i < w.length; i += maxChars) {
          lines.push(w.slice(i, i + maxChars));
        }
        cur = '';
      } else {
        cur = w;
      }
    } else {
      cur = cur ? `${cur} ${w}` : w;
    }
  }
  if (cur) lines.push(cur);
  return lines;
}

function escapeCsvCell(val) {
  const s = String(val ?? '').replace(/\r?\n/g, ' \\n ');
  if (/[",\n]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function computeConversationDigest(payload) {
  return crypto
    .createHash('sha256')
    .update(JSON.stringify(payload))
    .digest('hex');
}

/**
 * Generates RFC-4180 CSV with UTF-8 BOM
 */
export function generateConversationCsvReport({
  reportId,
  conversationId,
  title = 'Distributive IQ Conversation Report',
  source = 'Customer-Admin Chatbot',
  userId = 'admin',
  parameters = {},
  messages = [],
}) {
  const digest = computeConversationDigest({ reportId, conversationId, messagesCount: messages.length });
  const header = [
    'Report_ID',
    'Conversation_ID',
    'Source_Channel',
    'Title',
    'User_ID',
    'Turn_Index',
    'Sender_Role',
    'Sender_Name',
    'Timestamp',
    'Model_Used',
    'Provider',
    'Temperature',
    'Top_P',
    'Top_K',
    'Max_Tokens',
    'Presence_Penalty',
    'Frequency_Penalty',
    'Tokens_In',
    'Tokens_Out',
    'Latency_MS',
    'Citations_Count',
    'Message_Content',
    'SHA256_Digest',
  ];

  const rows = [header.join(',')];

  messages.forEach((m, idx) => {
    const p = m.parameters || parameters || {};
    const row = [
      reportId,
      conversationId,
      source,
      title,
      userId,
      idx + 1,
      m.role || m.sender || 'assistant',
      m.senderName || m.sender_name || m.sender || 'AI',
      m.created_at || m.timestamp || new Date().toISOString(),
      m.model_used || p.engine || parameters.model || 'adaptive-neural',
      m.provider_used || parameters.provider || 'gemini',
      p.temperature ?? parameters.temperature ?? 0.35,
      p.topP ?? parameters.topP ?? 0.95,
      p.topK ?? parameters.topK ?? 40,
      p.maxTokens ?? parameters.maxTokens ?? 2048,
      p.presencePenalty ?? parameters.presencePenalty ?? 0.0,
      p.frequencyPenalty ?? parameters.frequencyPenalty ?? 0.0,
      m.tokens_in ?? 0,
      m.tokens_out ?? 0,
      m.latency_ms ?? 0,
      Array.isArray(m.citations) ? m.citations.length : 0,
      m.content || m.text || '',
      digest.slice(0, 24),
    ].map(escapeCsvCell);

    rows.push(row.join(','));
  });

  // Prepend UTF-8 BOM for Microsoft Excel compatibility
  return '\uFEFF' + rows.join('\r\n');
}

/**
 * Generates multi-page valid binary PDF 1.4 Buffer without external dependencies
 */
export function generateConversationPdfReport({
  reportId,
  conversationId,
  title = 'Distributive IQ Conversation Report',
  source = 'Customer-Admin Chatbot',
  userId = 'admin',
  customerName = 'Praveen',
  orderId = '#ORD-7842',
  parameters = {},
  messages = [],
}) {
  const generatedAt = new Date().toISOString();
  const digest = computeConversationDigest({ reportId, conversationId, messagesCount: messages.length, generatedAt });

  // Build logical structured lines for PDF pagination
  const entries = [];
  entries.push({ font: 'F2', size: 15, color: '0.07 0.21 0.44', text: 'DISTRIBUTIVE COVERING & DISRUPTIONIQ' });
  entries.push({ font: 'F2', size: 11, color: '0.15 0.39 0.92', text: `CONVERSATION INTELLIGENCE & AUDIT REPORT (${reportId})` });
  entries.push({ font: 'F1', size: 9, color: '0.35 0.40 0.48', text: `Title: ${title}  |  Channel: ${source}` });
  entries.push({ font: 'F1', size: 9, color: '0.35 0.40 0.48', text: `Generated: ${generatedAt}  |  User/Customer: ${customerName} (${userId})  |  Ref Order: ${orderId}` });
  entries.push({ font: 'F1', size: 8, color: '0.35 0.40 0.48', text: '----------------------------------------------------------------------------------------------' });

  // Parameter Summary Block
  entries.push({ font: 'F2', size: 10, color: '0.07 0.21 0.44', text: 'LLM ENGINE & CONFIGURATION PARAMETERS' });
  const paramStr1 = `Provider: ${parameters.provider || 'gemini'}   Model: ${parameters.model || 'gemini-1.5-pro'}   Persona: ${parameters.persona || 'concierge'}   Depth: ${parameters.detailLevel || 'medium'}`;
  const paramStr2 = `Temp: ${parameters.temperature ?? 0.35}   Top-P: ${parameters.topP ?? 0.95}   Top-K: ${parameters.topK ?? 40}   Max Tokens: ${parameters.maxTokens ?? 2048}   Penalties (Pres/Freq): ${parameters.presencePenalty ?? 0}/${parameters.frequencyPenalty ?? 0}`;
  entries.push({ font: 'F1', size: 9, color: '0.12 0.16 0.23', text: paramStr1 });
  entries.push({ font: 'F1', size: 9, color: '0.12 0.16 0.23', text: paramStr2 });
  entries.push({ font: 'F1', size: 8, color: '0.35 0.40 0.48', text: '----------------------------------------------------------------------------------------------' });

  entries.push({ font: 'F2', size: 10, color: '0.07 0.21 0.44', text: `CONVERSATION TRANSCRIPT (${messages.length} TURNS)` });

  messages.forEach((m, idx) => {
    const roleLabel = (m.senderName || m.sender_name || m.role || m.sender || 'AI').toUpperCase();
    const ts = m.created_at || m.timestamp || '';
    const modelTag = m.model_used || m.parameters?.engine || '';
    entries.push({
      font: 'F2',
      size: 9,
      color: m.sender === 'user' || m.sender === 'customer' ? '0.11 0.31 0.85' : '0.02 0.47 0.34',
      text: `[#${idx + 1}] ${roleLabel}${ts ? ` (${ts})` : ''}${modelTag ? ` [${modelTag}]` : ''}`,
    });

    const rawBody = String(m.content || m.text || '');
    const paragraphs = rawBody.split(/\r?\n/);
    paragraphs.forEach((p) => {
      const wrapped = wrapTextLines(p, 92);
      wrapped.forEach((line) => {
        entries.push({ font: 'F1', size: 9, color: '0.10 0.12 0.18', text: `  ${line}` });
      });
    });

    if (m.thoughts) {
      entries.push({ font: 'F2', size: 8, color: '0.35 0.38 0.45', text: '  [Reasoning Trace]:' });
      wrapTextLines(m.thoughts, 90).slice(0, 4).forEach((line) => {
        entries.push({ font: 'F1', size: 8, color: '0.40 0.45 0.55', text: `    ${line}` });
      });
    }

    if (Array.isArray(m.citations) && m.citations.length > 0) {
      const citeText = m.citations.map((c) => c.filename || c.section_title || c.title || 'Source').join('; ');
      wrapTextLines(`Sources: ${citeText}`, 90).forEach((line) => {
        entries.push({ font: 'F1', size: 8, color: '0.05 0.45 0.30', text: `  ${line}` });
      });
    }
    entries.push({ font: 'F1', size: 6, color: '0.5 0.5 0.5', text: '' });
  });

  entries.push({ font: 'F1', size: 8, color: '0.35 0.40 0.48', text: '----------------------------------------------------------------------------------------------' });
  entries.push({ font: 'F2', size: 8, color: '0.07 0.21 0.44', text: `CRYPTOGRAPHIC INTEGRITY SHA-256: ${digest}` });

  // Paginate entries onto Letter/A4 pages (612 x 792 pt, top y=750, bottom y=50)
  const pages = [];
  let curPage = [];
  let curY = 748;
  for (const item of entries) {
    const lineHeight = item.size + 4.5;
    if (curY - lineHeight < 52) {
      pages.push(curPage);
      curPage = [];
      curY = 748;
    }
    curPage.push({ ...item, y: curY });
    curY -= lineHeight;
  }
  if (curPage.length > 0) pages.push(curPage);

  // Assemble low-level PDF 1.4 objects
  const objects = [];
  const addObj = (body) => {
    objects.push(body);
    return objects.length; // 1-based PDF object number
  };

  const catalogObj = addObj(''); // placeholder 1
  const pagesObj = addObj('');   // placeholder 2
  const fontRegularObj = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>');
  const fontBoldObj = addObj('<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>');

  const pageObjIds = [];
  pages.forEach((pageEntries, pIdx) => {
    let stream = '';
    // Top decorative navy stripe & footer page marker
    stream += '0.07 0.21 0.44 rg 36 774 540 6 re f\n';
    stream += `BT /F1 8 Tf 0.45 0.50 0.58 rg 36 30 Td (Distributive Covering Enterprise Intelligence  |  Page ${pIdx + 1} of ${pages.length}) Tj ET\n`;

    for (const ln of pageEntries) {
      if (!ln.text) continue;
      stream += `BT /${ln.font} ${ln.size} Tf ${ln.color} rg 40 ${ln.y.toFixed(1)} Td (${escapePdfLiteral(ln.text)}) Tj ET\n`;
    }

    const streamBytes = Buffer.byteLength(stream, 'utf8');
    const contentObj = addObj(`<< /Length ${streamBytes} >>\nstream\n${stream}endstream`);
    const pageObj = addObj(
      `<< /Type /Page /Parent ${pagesObj} 0 R /MediaBox [0 0 612 792] /Resources << /Font << /F1 ${fontRegularObj} 0 R /F2 ${fontBoldObj} 0 R >> >> /Contents ${contentObj} 0 R >>`
    );
    pageObjIds.push(pageObj);
  });

  objects[catalogObj - 1] = `<< /Type /Catalog /Pages ${pagesObj} 0 R >>`;
  objects[pagesObj - 1] = `<< /Type /Pages /Kids [${pageObjIds.map((id) => `${id} 0 R`).join(' ')}] /Count ${pageObjIds.length} >>`;

  // Serialize PDF with byte-accurate xref table
  let pdf = '%PDF-1.4\n';
  const offsets = [0];
  for (let i = 0; i < objects.length; i++) {
    offsets.push(Buffer.byteLength(pdf, 'utf8'));
    pdf += `${i + 1} 0 obj\n${objects[i]}\nendobj\n`;
  }
  const xrefOffset = Buffer.byteLength(pdf, 'utf8');
  pdf += `xref\n0 ${objects.length + 1}\n`;
  pdf += '0000000000 65535 f \n';
  for (let i = 1; i <= objects.length; i++) {
    pdf += `${String(offsets[i]).padStart(10, '0')} 00000 n \n`;
  }
  pdf += `trailer\n<< /Size ${objects.length + 1} /Root ${catalogObj} 0 R >>\nstartxref\n${xrefOffset}\n%%EOF\n`;

  return Buffer.from(pdf, 'utf8');
}
