import { render } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import { AuthProvider } from '../auth/AuthContext';
import { AppRoutes } from '../App';
import { http, tokenStore } from '../api/http';
import { mockAdapter, resetMockState } from '../mocks/adapter';

// Route every request through the in-memory mock API for UI tests.
export function useMockApi() {
  http.defaults.adapter = mockAdapter;
  resetMockState();
}

export function loginAs(userId) {
  tokenStore.set(`mock-token.${userId}`);
}

function LocationProbe() {
  const location = useLocation();
  return <div data-testid="location">{location.pathname + location.search}</div>;
}

export function renderApp(path = '/') {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <AppRoutes />
        <LocationProbe />
      </AuthProvider>
    </MemoryRouter>,
  );
}
