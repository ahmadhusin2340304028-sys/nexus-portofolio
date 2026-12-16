import { lazy, Suspense } from 'react';
import { Link, Route, Routes } from 'react-router-dom';
import Hub from './hub/Hub';

const Admin = lazy(() => import('./pages/admin/Admin'));

export default function App() {
  return (
    <Routes>
      <Route path="admin" element={
        <Suspense fallback={<p className="wrap">Memuat…</p>}>
          <p className="wrap"><Link to="/">← Kembali ke situs</Link></p>
          <Admin />
        </Suspense>} />
      <Route path="*" element={<Hub />} />
    </Routes>
  );
}
