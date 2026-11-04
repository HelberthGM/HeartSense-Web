import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';

import { AppHeader } from './AppHeader';

function renderHeader(active?: Parameters<typeof AppHeader>[0]['active']) {
  return render(
    <MemoryRouter>
      <AppHeader active={active} />
    </MemoryRouter>,
  );
}

describe('AppHeader', () => {
  it('lleva a la pantalla de perfil en vez de abrir un panel', () => {
    renderHeader('live');

    expect(screen.getByRole('link', { name: /perfil/i })).toHaveAttribute('href', '/profile');
    expect(screen.getByRole('link', { name: /en vivo/i })).toHaveAttribute('aria-current', 'page');
  });

  it('marca Perfil como la sección activa', () => {
    renderHeader('profile');

    expect(screen.getByRole('link', { name: /perfil/i })).toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('link', { name: /en vivo/i })).not.toHaveAttribute('aria-current');
  });
});
