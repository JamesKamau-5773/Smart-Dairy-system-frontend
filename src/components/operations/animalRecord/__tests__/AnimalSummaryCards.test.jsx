import { cleanup, render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it } from 'vitest';
import AnimalSummaryCards from '../AnimalSummaryCards';
import { normalizeAnimal } from '../../../../lib/animalUtils';

const profile = (fields) => normalizeAnimal({ id: 'cow-7', photo_url: '/uploads/cow-7.jpg', ...fields });

describe('AnimalSummaryCards photo', () => {
  afterEach(cleanup);

  it('names the photo after the cow', () => {
    render(<AnimalSummaryCards animal={profile({ name: 'Neema', ear_tag: 'KE-014' })} isLoading={false} />);
    expect(screen.getByRole('img', { name: 'Photo of Neema' })).toBeTruthy();
  });

  it('uses the ear tag when the cow has no name, never "null" or the placeholder', () => {
    render(<AnimalSummaryCards animal={profile({ name: null, ear_tag: 'KE-014' })} isLoading={false} />);
    const alt = screen.getByRole('img').getAttribute('alt');
    expect(alt).toBe('Photo of KE-014');
    expect(alt).not.toMatch(/null|Unnamed/);
  });
});
