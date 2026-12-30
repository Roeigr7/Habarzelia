// The English site is not written by hand: it is made from the finished Hebrew pages, so every design change reaches both.
// This file finds the texts of a page. One text = the content of one element (or one attribute, or one string of the JSON-LD).
// Tags inside a text are numbered: "קורס <1>נפחות</1> <2/>", so a translation can move them but holds no markup of its own.
const { parse } = require('parse5');
const HEB = /[\u0590-\u05FF]/;
const ATTRS = new Set(['alt', 'title', 'aria-label', 'placeholder', 'content', 'data-video-title', 'data-caption', 'data-title', 'data-label', 'data-cap']);
const VOID = new Set(['br', 'img', 'input', 'source', 'wbr', 'hr']);
const norm = (s) => s.replace(/\s+/g, ' ').trim();

function walkPage(html, onText, onAttr, onJson) {
  const doc = parse(html, { sourceCodeLocationInfo: true });
  const edits = [];
  const attrs = (el, base = 0, src = html) => {
    // attribute edits of one opening tag, returned as the new tag
    const t = el.sourceCodeLocation.startTag || el.sourceCodeLocation;
    let tag = src.slice(t.startOffset - base, t.endOffset - base);
    const list = Object.entries((el.sourceCodeLocation.startTag || el.sourceCodeLocation).attrs || el.sourceCodeLocation.attrs || {})
      .sort((a, b) => b[1].startOffset - a[1].startOffset);
    for (const [name, loc] of list) {
      const value = el.attrs.find((a) => a.name === name)?.value ?? '';
      const next = onAttr(el, name, value);
      if (next != null && next !== value) {
        tag = tag.slice(0, loc.startOffset - t.startOffset) + `${name}="${next.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}"` + tag.slice(loc.endOffset - t.startOffset);
      }
    }
    return tag;
  };
  const outer = (el) => { const l = el.sourceCodeLocation; return html.slice(l.startOffset, l.endOffset); };

  const unit = (el) => {
    const tags = []; // [open, close] or [whole]
    const ser = (node) => (node.childNodes || []).map((c) => {
      if (c.nodeName === '#text') return html.slice(c.sourceCodeLocation.startOffset, c.sourceCodeLocation.endOffset);
      if (c.nodeName === '#comment') return '';
      const n = tags.length + 1;
      if (VOID.has(c.nodeName)) { tags.push([attrs(c)]); return `<${n}/>`; }
      if (!hasHeb(c)) { tags.push([rebuild(c)]); return `<${n}/>`; }
      const slot = []; tags.push(slot);
      const inner = ser(c);
      const e = c.sourceCodeLocation.endTag;
      slot.push(attrs(c), e ? html.slice(e.startOffset, e.endOffset) : '');
      return `<${n}>${inner}</${n}>`;
    }).join('');
    const key = norm(ser(el));
    const out = onText(key, el);
    if (out == null) return;
    const text = out.replace(/<(\/?)(\d+)(\/?)>/g, (_, close, n) => { const t = tags[n - 1]; if (!t) throw new Error(`No tag ${n} in: ${key}`); return close ? t[1] : t[0]; });
    const l = el.sourceCodeLocation;
    edits.push([l.startTag.endOffset, l.endTag ? l.endTag.startOffset : l.endOffset, text]);
  };
  // an element without Hebrew text inside a sentence (an icon, a number, a photo): kept whole, its attributes still translated
  const rebuild = (el) => {
    const l = el.sourceCodeLocation;
    let s = outer(el); const inner = [];
    const dig = (n) => { if (n.sourceCodeLocation && n.attrs) inner.push(n); (n.childNodes || []).forEach(dig); };
    dig(el);
    inner.sort((a, b) => b.sourceCodeLocation.startOffset - a.sourceCodeLocation.startOffset).forEach((n) => {
      const t = n.sourceCodeLocation.startTag || n.sourceCodeLocation;
      s = s.slice(0, t.startOffset - l.startOffset) + attrs(n) + s.slice(t.endOffset - l.startOffset);
    });
    return s;
  };
  const hasHeb = (n) => n.nodeName === '#text' ? HEB.test(n.value) : (n.nodeName !== 'svg' && n.nodeName !== 'script' && (n.childNodes || []).some(hasHeb));

  const visit = (el) => {
    if (el.nodeName === 'script') {
      if (el.attrs.some((a) => a.name === 'type' && a.value === 'application/ld+json')) {
        const l = el.sourceCodeLocation;
        edits.push([l.startTag.endOffset, l.endTag.startOffset, '\n' + JSON.stringify(onJson(JSON.parse(el.childNodes[0].value))) + '\n']);
      }
      return;
    }
    if (el.nodeName === 'style') return;
    if (el.sourceCodeLocation && el.attrs) {
      const t = el.sourceCodeLocation.startTag || el.sourceCodeLocation;
      const tag = attrs(el);
      if (tag !== html.slice(t.startOffset, t.endOffset)) edits.push([t.startOffset, t.endOffset, tag]);
    }
    if (el.nodeName === 'svg') return;
    if ((el.childNodes || []).some((c) => c.nodeName === '#text' && HEB.test(c.value))) return unit(el);
    (el.childNodes || []).forEach(visit);
  };
  visit(doc);
  edits.sort((a, b) => b[0] - a[0]);
  let out = html;
  for (const [a, b, s] of edits) out = out.slice(0, a) + s + out.slice(b);
  return out;
}
module.exports = { walkPage, HEB, ATTRS, norm };
