import { EdtManagementPage } from '@/pages/edt/EdtManagementPage';

/** Gestion EDT — espace CMC (chef de pôle) */
export function EdtGestionPage() {
  return (
    <EdtManagementPage
      dashboardPath="/chefpole/dashboard"
      managerActorId="chef-pole"
    />
  );
}
