import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it, vi } from 'vitest';

import { AppHeader, type AppSection } from './AppHeader';

function renderHeader(active?: AppSection, onLogout = vi.fn()) {
  render(
    <MemoryRouter>
      <AppHeader active={active} onLogout={onLogout} />
    </MemoryRouter>,
  );
  return { onLogout };
}

const profileButton = () => screen.getByRole('button', { name: /perfil/i });

describe('AppHeader', () => {
  it('marca la sección activa', () => {
    renderHeader('live');

    expect(screen.getByRole('link', { name: /en vivo/i })).toHaveAttribute('aria-current', 'page');
  });

  it('Historial es un enlace a /history', () => {
    renderHeader('history');

    const link = screen.getByRole('link', { name: 'Historial' });
    expect(link).toHaveAttribute('href', '/history');
    expect(link).toHaveAttribute('aria-current', 'page');
  });

  it('Educación está deshabilitada y muestra «Próximamente»', () => {
    renderHeader('live');

    expect(screen.getByRole('button', { name: /educación/i })).toBeDisabled();
    expect(screen.getByText('Próximamente')).toBeInTheDocument();
  });

  it('el botón Perfil abre un menú con Ver perfil y Cerrar sesión', () => {
    renderHeader('live');

    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(profileButton()).toHaveAttribute('aria-expanded', 'false');

    fireEvent.click(profileButton());

    expect(profileButton()).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menuitem', { name: /ver perfil/i })).toHaveAttribute(
      'href',
      '/profile',
    );
    expect(screen.getByRole('menuitem', { name: /cerrar sesión/i })).toBeInTheDocument();
  });

  it('Cerrar sesión llama a onLogout y cierra el menú', () => {
    const { onLogout } = renderHeader('live');

    fireEvent.click(profileButton());
    fireEvent.click(screen.getByRole('menuitem', { name: /cerrar sesión/i }));

    expect(onLogout).toHaveBeenCalledOnce();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('Escape y un clic fuera cierran el menú', () => {
    renderHeader('live');

    fireEvent.click(profileButton());
    fireEvent.keyDown(document, { key: 'Escape' });
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(profileButton()).toHaveFocus();

    fireEvent.click(profileButton());
    fireEvent.pointerDown(document.body);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  describe('móvil: botón «Secciones» (Figma Header/Mobile + BottomNav/Mobile)', () => {
    const toggle = () => screen.getByRole('button', { name: 'Secciones' });

    it('controla la fila de secciones y empieza abierto fuera del perfil', () => {
      renderHeader('live');

      const nav = screen.getByRole('navigation', { name: 'Secciones principales' });
      expect(toggle()).toHaveAttribute('aria-controls', nav.id);
      expect(toggle()).toHaveAttribute('aria-expanded', 'true');
    });

    it('en el perfil empieza cerrado y se abre y cierra con un clic', () => {
      renderHeader('profile');

      expect(toggle()).toHaveAttribute('aria-expanded', 'false');
      expect(document.querySelector('.app-header')).toHaveClass('app-header--sections-closed');

      fireEvent.click(toggle());
      expect(toggle()).toHaveAttribute('aria-expanded', 'true');
      expect(document.querySelector('.app-header')).not.toHaveClass('app-header--sections-closed');

      fireEvent.click(toggle());
      expect(toggle()).toHaveAttribute('aria-expanded', 'false');
    });

    it('las secciones conservan su nombre accesible con el ícono', () => {
      renderHeader('history');

      expect(screen.getByRole('link', { name: 'En vivo' })).toHaveAttribute('href', '/dashboard');
      expect(screen.getByRole('link', { name: 'Historial' })).toHaveAttribute('aria-current', 'page');
    });
  });
});
