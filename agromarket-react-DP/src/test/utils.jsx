import { render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom'; // в React Router 7: 'react-router'
import { AuthProvider } from '../context/AuthContext'; // путь и имя — как у вас
import { CartProvider } from '../context/CartContext';

export function renderWithProviders(ui, { route = '/' } = {}) {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AuthProvider>
        <CartProvider>{ui}</CartProvider>
      </AuthProvider>
    </MemoryRouter>,
  );
}
