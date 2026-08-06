import { describe, it, expect } from 'vitest';
import { getTextNodes, replaceTextInNode } from '../src/content/dom-utils';

describe('DOM utils - getTextNodes', () => {
  it('should extract text from paragraph elements', () => {
    document.body.innerHTML = `
      <p>Hello world</p>
      <p>Goodbye world</p>
    `;

    const nodes = getTextNodes(document.body);
    const texts = nodes.map((n) => n.nodeValue);
    expect(texts).toContain('Hello world');
    expect(texts).toContain('Goodbye world');
  });

  it('should skip script and style elements', () => {
    document.body.innerHTML = `
      <p>Visible text</p>
      <script>var x = 'hidden';</script>
      <style>.hidden { color: red; }</style>
    `;

    const nodes = getTextNodes(document.body);
    const texts = nodes.map((n) => n.nodeValue);
    expect(texts).toContain('Visible text');
    expect(texts.some((t) => t?.includes('hidden'))).toBe(false);
  });

  it('should skip empty or whitespace-only text nodes', () => {
    document.body.innerHTML = `
      <p>Real content</p>
      <div>   </div>
    `;

    const nodes = getTextNodes(document.body);
    const texts = nodes.map((n) => n.nodeValue);
    expect(texts).toContain('Real content');
    expect(texts.every((t) => t && t.trim().length > 0)).toBe(true);
  });
});

describe('DOM utils - replaceTextInNode', () => {
  it('should replace text content in a text node', () => {
    document.body.innerHTML = '<p>Hello world</p>';
    const p = document.querySelector('p')!;
    const textNode = p.firstChild as Text;

    replaceTextInNode(textNode, '你好世界');

    expect(p.textContent).toBe('你好世界');
  });
});
