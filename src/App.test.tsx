// Comprueba que React, jsdom y Testing Library están bien configurados.
// App.tsx es todavía la plantilla de Vite: este test se reemplaza en la F1 por los de app/.
import { fireEvent, render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';

import App from './App';

describe('App (plantilla)', () => {
  it('renderiza y responde a un clic', () => {
    render(<App />);
    const button = screen.getByRole('button', { name: /count is 0/i });

    fireEvent.click(button);

    expect(screen.getByRole('button', { name: /count is 1/i })).toBeInTheDocument();
  });
});
