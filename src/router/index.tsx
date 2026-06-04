import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { useAuth } from '@/hooks/useAuth';
import { AppShell } from '@/components/layout/AppShell';
import { LoginPage } from '@/pages/auth/LoginPage';
import { Spinner } from '@/components/ui/Spinner';
import type { Role } from '@/types';
import { ROLE_ROUTES } from '@/lib/constants';

import { StagiaireDashboard } from '@/pages/stagiaire/DashboardPage';
import { EdtPage } from '@/pages/stagiaire/EdtPage';
import { PresencePage } from '@/pages/stagiaire/PresencePage';
import { NotesPage as StagNotesPage } from '@/pages/stagiaire/NotesPage';
import { CoursPage } from '@/pages/stagiaire/CoursPage';
import { EvenementsPage as StagEvenementsPage } from '@/pages/stagiaire/EvenementsPage';
import { DemandesPage as StagDemandesPage } from '@/pages/stagiaire/DemandesPage';
import { TerrainPage } from '@/pages/stagiaire/TerrainPage';
import { LostFoundPage } from '@/pages/stagiaire/LostFoundPage';
import { FormateurDashboard } from '@/pages/formateur/DashboardPage';
import { ClassDashboardPage } from '@/pages/formateur/ClassDashboardPage';
import { PresenceSessionPage } from '@/pages/formateur/PresenceSessionPage';
import { NotesPage as FormNotesPage } from '@/pages/formateur/NotesPage';
import { UploadCoursPage } from '@/pages/formateur/UploadCoursPage';
import { AbsencesPage as FormAbsencesPage } from '@/pages/formateur/AbsencesPage';
import { ReclamationsPage } from '@/pages/formateur/ReclamationsPage';
import { FormateurEdtPage } from '@/pages/formateur/EdtPage';

import { AdminDashboard } from '@/pages/admin/DashboardPage';
import { EdtBuilderPage } from '@/pages/admin/EdtBuilderPage';
import { DemandesPage as AdminDemandesPage } from '@/pages/admin/DemandesPage';
import { TerrainsPage } from '@/pages/admin/TerrainsPage';
import { AbsencesPage as AdminAbsencesPage } from '@/pages/admin/AbsencesPage';
import { EvenementsPage } from '@/pages/admin/EvenementsPage';
import { StagiairesPage } from '@/pages/admin/StagiairesPage';

import { ChefPoleDashboard } from '@/pages/chefpole/DashboardPage';
import { EdtGestionPage } from '@/pages/chefpole/EdtGestionPage';
import { AffectationsPage } from '@/pages/chefpole/AffectationsPage';
import { GestionnaireDashboard } from '@/pages/gestionnaire/DashboardPage';
import { GestionnaireDemandesPage } from '@/pages/gestionnaire/DemandesPage';

function ProtectedRoute({ allowedRole }: { allowedRole: Role }) {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={ROLE_ROUTES[user.role]} replace />;
  }

  return <Outlet />;
}

function PublicRoute() {
  const { user, loading } = useAuth();
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Spinner size={32} />
      </div>
    );
  }
  if (user) return <Navigate to={ROLE_ROUTES[user.role]} replace />;
  return <Outlet />;
}

function RoleLayout({ role }: { role: Role }) {
  return <AppShell role={role} />;
}

const router = createBrowserRouter([
  {
    path: '/',
    element: <Navigate to="/login" replace />,
  },
  {
    path: '/login',
    element: <PublicRoute />,
    children: [{ index: true, element: <LoginPage /> }],
  },
  {
    path: '/stagiaire',
    element: <ProtectedRoute allowedRole="stagiaire" />,
    children: [
      {
        element: <RoleLayout role="stagiaire" />,
        children: [
          { path: 'dashboard', element: <StagiaireDashboard /> },
          { path: 'edt', element: <EdtPage /> },
          { path: 'presence', element: <PresencePage /> },
          { path: 'notes', element: <StagNotesPage /> },
          { path: 'cours', element: <CoursPage /> },
          { path: 'evenements', element: <StagEvenementsPage /> },
          { path: 'demandes', element: <StagDemandesPage /> },
          { path: 'terrain', element: <TerrainPage /> },
          { path: 'lost-found', element: <LostFoundPage /> },
        ],
      },
    ],
  },
  {
    path: '/formateur',
    element: <ProtectedRoute allowedRole="formateur" />,
    children: [
      {
        element: <RoleLayout role="formateur" />,
        children: [
          { path: 'dashboard', element: <FormateurDashboard /> },
          { path: 'classes/:classId', element: <ClassDashboardPage /> },
          { path: 'presence', element: <PresenceSessionPage /> },
          { path: 'notes', element: <FormNotesPage /> },
          { path: 'reclamations', element: <ReclamationsPage /> },
          { path: 'edt', element: <FormateurEdtPage /> },
          { path: 'upload', element: <UploadCoursPage /> },
          { path: 'absences', element: <FormAbsencesPage /> },
        ],
      },
    ],
  },
  {
    path: '/admin',
    element: <ProtectedRoute allowedRole="admin" />,
    children: [
      {
        element: <RoleLayout role="admin" />,
        children: [
          { path: 'dashboard', element: <AdminDashboard /> },
          { path: 'edt-builder', element: <EdtBuilderPage /> },
          { path: 'demandes', element: <AdminDemandesPage /> },
          { path: 'terrains', element: <TerrainsPage /> },
          { path: 'absences', element: <AdminAbsencesPage /> },
          { path: 'evenements', element: <EvenementsPage /> },
          { path: 'stagiaires', element: <StagiairesPage /> },
        ],
      },
    ],
  },
  {
    path: '/chefpole',
    element: <ProtectedRoute allowedRole="chefpole" />,
    children: [
      {
        element: <RoleLayout role="chefpole" />,
        children: [
          { path: 'dashboard', element: <ChefPoleDashboard /> },
          { path: 'edt', element: <EdtGestionPage /> },
          { path: 'affectations', element: <AffectationsPage /> },
        ],
      },
    ],
  },
  {
    path: '/gestionnaire',
    element: <ProtectedRoute allowedRole="gestionnaire" />,
    children: [
      {
        element: <RoleLayout role="gestionnaire" />,
        children: [
          { path: 'dashboard', element: <GestionnaireDashboard /> },
          { path: 'demandes', element: <GestionnaireDemandesPage /> },
        ],
      },
    ],
  },
  { path: '*', element: <Navigate to="/login" replace /> },
]);

export function AppRouter() {
  return <RouterProvider router={router} />;
}
