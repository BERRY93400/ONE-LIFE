import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { ActionForm } from './ActionForm';

describe('ActionForm', () => {
  it('affiche les champs essentiels', () => {
    render(<ActionForm initialDomain="sante" onSubmit={vi.fn()} />);
    expect(screen.getByLabelText(/titre/i)).toBeInTheDocument();
    expect(screen.getByLabelText(/domaine/i)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /ajouter/i })).toBeInTheDocument();
  });
});
