import { redirect } from "next/navigation";
import { WorkspaceShell } from "@/components/workspace-shell";
import { getServerSessionUser } from "@/lib/session";

export default async function WorkspaceLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const user = await getServerSessionUser();
  if (!user) redirect("/login");
  return <WorkspaceShell user={user}>{children}</WorkspaceShell>;
}
