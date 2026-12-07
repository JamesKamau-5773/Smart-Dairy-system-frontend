import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import CowPhoto from '../CowPhoto';
import { setDataSaverEnabled } from '../../../lib/dataSaver';
import { commonCopy } from '../../../i18n/common';

const SRC = '/uploads/neema.jpg';

const renderOpenable = (props = {}) => render(
  <CowPhoto src={SRC} alt="Neema" size={64} fallback="NE" openable {...props} />,
);

const openViewer = () => {
  const opener = screen.getByRole('button', { name: commonCopy.photo.view });
  opener.focus();
  fireEvent.click(opener);
  return screen.getByRole('dialog', { name: 'Neema' });
};

describe('CowPhoto openable', () => {
  beforeEach(() => localStorage.clear());
  afterEach(() => {
    cleanup();
    localStorage.clear();
  });

  it('opens the full photo on tap and moves focus into the viewer', () => {
    renderOpenable();
    const dialog = openViewer();

    expect(dialog.querySelector('img').getAttribute('src')).toBe(SRC);
    expect(dialog.contains(document.activeElement)).toBe(true);
  });

  it('closes with the close button and returns focus to the photo', () => {
    renderOpenable();
    openViewer();
    fireEvent.click(screen.getByRole('button', { name: commonCopy.modal.close }));

    expect(screen.queryByRole('dialog')).toBeNull();
    expect(document.activeElement).toBe(screen.getByRole('button', { name: commonCopy.photo.view }));
  });

  it('closes with Escape', () => {
    renderOpenable();
    openViewer();
    fireEvent.keyDown(document, { key: 'Escape' });

    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('closes on a tap outside the photo but not on the photo itself', () => {
    renderOpenable();
    const dialog = openViewer();
    fireEvent.click(dialog.querySelector('img'));
    expect(screen.getByRole('dialog')).toBeTruthy();

    fireEvent.click(dialog);
    expect(screen.queryByRole('dialog')).toBeNull();
  });

  it('shows the fallback when the photo fails to load inside the viewer', () => {
    renderOpenable();
    const dialog = openViewer();
    fireEvent.error(dialog.querySelector('img'));

    expect(dialog.querySelector('img')).toBeNull();
    expect(dialog.textContent).toContain('NE');
  });

  it('offers nothing to open without a photo, after a failed load, or before data saver reveals it', () => {
    renderOpenable({ src: null });
    expect(screen.queryByRole('button', { name: commonCopy.photo.view })).toBeNull();
    cleanup();

    renderOpenable();
    fireEvent.error(screen.getByRole('img', { name: 'Neema' }));
    expect(screen.getByText('NE')).toBeTruthy();
    expect(screen.queryByRole('button', { name: commonCopy.photo.view })).toBeNull();
    cleanup();

    setDataSaverEnabled(true);
    renderOpenable();
    expect(screen.queryByRole('button', { name: commonCopy.photo.view })).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: commonCopy.photo.show }));
    expect(screen.getByRole('button', { name: commonCopy.photo.view })).toBeTruthy();
  });

  it('stays a plain photo when not openable', () => {
    render(<CowPhoto src={SRC} alt="Neema" size={64} fallback="NE" />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(screen.getByRole('img', { name: 'Neema' })).toBeTruthy();
  });
});
