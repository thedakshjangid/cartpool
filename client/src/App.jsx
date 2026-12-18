import { Route, Routes } from 'react-router-dom';
import { AuthProvider } from './auth/AuthContext';
import { RequireAuth } from './auth/RequireAuth';
import { Layout } from './components/Layout';
import { LoginPage, RegisterPage } from './pages/AuthPages';
import { BoardPage } from './pages/BoardPage';
import { CartPage } from './pages/CartPage';
import { JoinPage } from './pages/JoinPage';
import { NewCartPage } from './pages/NewCartPage';
import { NotFoundPage } from './pages/NotFoundPage';
import { SavingsPage } from './pages/SavingsPage';

export function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route index element={<BoardPage />} />
          <Route path="/carts/new" element={<NewCartPage />} />
          <Route path="/carts/:id" element={<CartPage />} />
          <Route path="/join/:code" element={<JoinPage />} />
          <Route path="/savings" element={<SavingsPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <AppRoutes />
    </AuthProvider>
  );
}
