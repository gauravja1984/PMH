import { escapeHtml, renderMarkdown, slugify } from './markdown';
import { toneFor } from './tone';

describe('markdown renderer', () => {
  it('escapes raw HTML', () => {
    expect(renderMarkdown('<script>x</script>').html).not.toContain('<script>');
    expect(escapeHtml('<a>&')).toBe('&lt;a&gt;&amp;');
  });
  it('renders headings with ids and collects them', () => {
    const r = renderMarkdown('# Title\n\n## Sub Part');
    expect(r.html).toContain('<h1 id="title">Title</h1>');
    expect(r.headings.map((h) => h.id)).toEqual(['title', 'sub-part']);
  });
  it('renders lists, code and tables', () => {
    const r = renderMarkdown('- a\n- `b`\n\n```ts\nconst x = 1 < 2;\n```\n\n| A | B |\n|---|---|\n| 1 | 2 |');
    expect(r.html).toContain('<ul><li>a</li><li><code>b</code></li></ul>');
    expect(r.html).toContain('1 &lt; 2');
    expect(r.html).toContain('<td>2</td>');
  });
  it('slugifies', () => expect(slugify('Phase 0: Gate!')).toBe('phase-0-gate'));
});

describe('toneFor', () => {
  it('never maps unknown words to ok', () => {
    expect(toneFor('up')).toBe('ok');
    expect(toneFor('down')).toBe('bad');
    expect(toneFor('degraded')).toBe('neutral');
    expect(toneFor(undefined)).toBe('neutral');
  });
});
