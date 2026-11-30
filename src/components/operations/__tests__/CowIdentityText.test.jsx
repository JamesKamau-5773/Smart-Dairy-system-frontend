import React from 'react';
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import CowIdentityText from '../CowIdentityText';
import { formatCowIdentity } from '../../../lib/cowIdentity';

void React;
afterEach(cleanup);

const shown = (cow, fallback) => render(<p><CowIdentityText cow={cow} fallback={fallback} /></p>).container.firstChild;
const nowrapParts = (element) => [...element.querySelectorAll('.whitespace-nowrap')].map((span) => span.textContent);

describe('CowIdentityText', () => {
  it('keeps the tag and its "·" on one line, while the name may wrap between words', () => {
    const cow = { cowName: 'Nyokabi wa Mlima Kenya Mkubwa Sana', cowTag: 'SF-009' };
    const text = shown(cow);
    // The tag, hyphen included, is never split: it sits whole in one no-wrap span.
    expect(nowrapParts(text)).toEqual(['· SF-009']);
    // The name is plain text outside it, so it can wrap at its spaces.
    expect(text.firstChild.nodeType).toBe(Node.TEXT_NODE);
    expect(text.firstChild.textContent).toBe('Nyokabi wa Mlima Kenya Mkubwa Sana');
  });

  it('reads exactly as formatCowIdentity, for screen readers and copy-paste', () => {
    const cow = { cowName: 'Upendo', cowTag: 'SF-009' };
    expect(shown(cow).textContent).toBe(formatCowIdentity(cow));
  });

  it('keeps a tag on one line when there is no name, and shows a name or the fallback as text', () => {
    expect(nowrapParts(shown({ cowTag: 'SF-009' }))).toEqual(['SF-009']);
    expect(shown({ cowName: 'Upendo' }).textContent).toBe('Upendo');
    expect(nowrapParts(shown({ cowName: 'Upendo' }))).toEqual([]);
    expect(shown({}, 'Unknown cow').textContent).toBe('Unknown cow');
  });
});
