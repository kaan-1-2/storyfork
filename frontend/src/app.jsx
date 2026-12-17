import { BrowserRouter, Route, Routes } from 'react-router-dom';
import { Layout } from './components/layout.jsx';
import { HomePage } from './pages/home-page.jsx';
import { StatusPage } from './pages/status-page.jsx';
import { ComingSoonPage } from './pages/coming-soon-page.jsx';
import { NotFoundPage } from './pages/not-found-page.jsx';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<Layout />}>
          <Route index element={<HomePage />} />
          <Route path="status" element={<StatusPage />} />
          <Route path="stories" element={<ComingSoonPage />} />
          <Route path="community" element={<ComingSoonPage />} />
          <Route path="stories/:storyId" element={<ComingSoonPage />} />
          <Route path="community/:storyId" element={<ComingSoonPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
