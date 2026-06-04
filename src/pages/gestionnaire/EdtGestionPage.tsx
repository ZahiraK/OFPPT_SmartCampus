import { EdtManagementPage } from '@/pages/edt/EdtManagementPage';

/** Gestion EDT — espace OFPPT (gestionnaire) */
export function GestionnaireEdtGestionPage() {
  return (
    <EdtManagementPage
      dashboardPath="/gestionnaire/dashboard"
      managerActorId="gestionnaire"
    />
  );
}
