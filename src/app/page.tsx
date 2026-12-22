import { loadInitialWorkspaces } from "@/lib/server/workspace-loader";
import { WorkspaceClient } from "@/components/shell/WorkspaceClient";

/**
 * Server Component raíz: resuelve en servidor los contextos iniciales aislados por `empresa_id`
 * sin exponer credenciales sensibles (`SUPABASE_SERVICE_ROLE_KEY`, `GEMINI_API_KEY`, R2) al cliente.
 */
export default async function HomePage() {
  const workspaces = await loadInitialWorkspaces();
  return <WorkspaceClient initialWorkspaces={workspaces} />;
}
