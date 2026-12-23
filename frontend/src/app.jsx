import { lazy } from 'react';
import {
  createBrowserRouter,
  createRoutesFromElements,
  Outlet,
  Route,
  RouterProvider,
} from 'react-router-dom';

import { Layout } from './components/layout.jsx';
import { HomePage } from './pages/home-page.jsx';
import { NotFoundPage } from './pages/not-found-page.jsx';
import { PageError } from './components/page-error.jsx';

import { AuthProvider } from './features/auth/auth-provider.jsx';
import { ProtectedRoute } from './features/auth/protected-route.jsx';

import { BookmarkAction } from './features/personal/saved-actions.jsx';

// Every page is its own download, so the first visit only fetches what it shows.
const page = (load, name) => lazy(async () => ({ default: (await load())[name] }));

const StatusPage = page(() => import('./pages/status-page.jsx'), 'StatusPage');
const AuthPage = page(() => import('./pages/auth-page.jsx'), 'AuthPage');
const AccountPage = page(() => import('./pages/account-page.jsx'), 'AccountPage');
const DiscoveryPage = page(() => import('./pages/discovery-page.jsx'), 'DiscoveryPage');
const StoryDetailsPage = page(() => import('./pages/story-details-page.jsx'), 'StoryDetailsPage');
const MyStoriesPage = page(() => import('./pages/my-stories-page.jsx'), 'MyStoriesPage');
const StoryEditorPage = page(() => import('./pages/story-editor-page.jsx'), 'StoryEditorPage');
const EnterStoryPage = page(() => import('./pages/enter-story-page.jsx'), 'EnterStoryPage');
const ReaderPage = page(() => import('./pages/reader-page.jsx'), 'ReaderPage');
const AdminPage = page(() => import('./pages/admin-page.jsx'), 'AdminPage');
const AdminOpeningEditorPage = page(
  () => import('./pages/admin-opening-editor-page.jsx'),
  'AdminOpeningEditorPage',
);
const CommunityDiscoveryPage = page(
  () => import('./pages/community-discovery-page.jsx'),
  'CommunityDiscoveryPage',
);
const CommunityReadingPage = page(
  () => import('./pages/community-reading-page.jsx'),
  'CommunityReadingPage',
);
const LibraryPage = page(() => import('./pages/library-page.jsx'), 'LibraryPage');
const ContributionsPage = page(() => import('./pages/contributions-page.jsx'), 'ContributionsPage');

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
      <Route element={<Layout />} errorElement={<PageError />}>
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
