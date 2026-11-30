import { act, cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import { setLocale } from '../../i18n/locale';
import { previewCopy as en } from '../../i18n/preview.en';
import { previewCopy as sw } from '../../i18n/preview.sw';
import NoApiPage from '../NoApiPage';

afterEach(() => {
  cleanup();
  act(() => setLocale('en'));
  localStorage.clear();
});

describe('NoApiPage', () => {
  it('says the preview has no API and links to the public home page', () => {
    render(<NoApiPage />);
    expect(screen.getByRole('heading', { level: 1, name: 'No API in preview builds' })).toBeTruthy();
    expect(screen.getByRole('link', { name: en.home }).getAttribute('href')).toBe('/');
  });

  it('has the same text keys in Kiswahili', () => {
    expect(Object.keys(sw)).toEqual(Object.keys(en));
    Object.values(sw).forEach((text) => expect(text).toBeTruthy());
  });
});
