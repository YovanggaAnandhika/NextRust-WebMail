import { AdminShell } from "@/components/layout/AdminShell";
import { DomainTable } from "@/components/admin/DomainTable";
import { fetchDomains } from "@/lib/queries/admin";

export default async function DomainsPage() {
  const data = await fetchDomains();

  return (
    <AdminShell activeMenu="domains">
      <DomainTable model={{ items: data.items, total: data.total }} />
    </AdminShell>
  );
}
