import {
  createBrowserRouter,
  createRoutesFromElements,
  Outlet,
  Route,
  RouterProvider,
} from 'react-router-dom';

import { Layout } from './components/layout.jsx';
import { HomePage } from './pages/home-page.jsx';
import { StatusPage } from './pages/status-page.jsx';
import { NotFoundPage } from './pages/not-found-page.jsx';

import { AuthProvider } from './features/auth/auth-provider.jsx';
import { ProtectedRoute } from './features/auth/protected-route.jsx';
import { AuthPage } from './pages/auth-page.jsx';
import { AccountPage } from './pages/account-page.jsx';

import { DiscoveryPage } from './pages/discovery-page.jsx';
import { StoryDetailsPage } from './pages/story-details-page.jsx';
import { MyStoriesPage } from './pages/my-stories-page.jsx';
import { StoryEditorPage } from './pages/story-editor-page.jsx';
import { EnterStoryPage } from './pages/enter-story-page.jsx';
import { ReaderPage } from './pages/reader-page.jsx';
import { AdminPage } from './pages/admin-page.jsx';
import { AdminOpeningEditorPage } from './pages/admin-opening-editor-page.jsx';
import { CommunityDiscoveryPage } from './pages/community-discovery-page.jsx';
import { CommunityReadingPage } from './pages/community-reading-page.jsx';
import { LibraryPage } from './pages/library-page.jsx';
import { ContributionsPage } from './pages/contributions-page.jsx';
import { BookmarkAction } from './features/personal/saved-actions.jsx';

function AuthLayout() {
  return (
    <AuthProvider>
      <Outlet />
    </AuthProvider>
  );
}

const router = createBrowserRouter(
  createRoutesFromElements(
    <Route element={<AuthLayout />}>
      <Route element={<Layout />}>
        <Route index element={<HomePage />} />

        <Route path="status" element={<StatusPage />} />

        <Route path="stories" element={<DiscoveryPage />} />

        <Route path="stories/:storyId" element={<StoryDetailsPage />} />

        <Route path="community" element={<CommunityDiscoveryPage />} />

        <Route
          path="community/:storyId"
          element={
            <CommunityReadingPage
              renderBookmarkAction={(position) => <BookmarkAction position={position} />}
            />
          }
        />

        <Route
          path="community/:storyId/parts/:partId"
          element={
            <CommunityReadingPage
              renderBookmarkAction={(position) => <BookmarkAction position={position} />}
            />
          }
        />

        <Route path="login" element={<AuthPage />} />

        <Route path="register" element={<AuthPage mode="register" />} />

        <Route element={<ProtectedRoute />}>
          <Route path="account" element={<AccountPage />} />

          <Route path="my-stories" element={<MyStoriesPage />} />

          <Route path="editor/:storyId" element={<StoryEditorPage />} />

          <Route path="read/:playthroughId" element={<ReaderPage />} />

          <Route path="enter/:storyId" element={<EnterStoryPage />} />

          <Route path="library" element={<LibraryPage />} />

          <Route path="contributions" element={<ContributionsPage />} />
        </Route>

        <Route element={<ProtectedRoute admin />}>
          <Route path="admin" element={<AdminPage />} />

          <Route path="admin/openings/:openingId" element={<AdminOpeningEditorPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Route>,
  ),
);

export function App() {
  return <RouterProvider router={router} />;
}
