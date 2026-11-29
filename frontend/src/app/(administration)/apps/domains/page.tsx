import { AdminShell } from "@/components/layout/AdminShell";
import { DomainTable } from "@/components/admin/DomainTable";
import { DomainListModel } from "@/lib/models/DomainModel";
import { fetchDomains } from "@/lib/queries/admin";

export default async function DomainsPage() {
  const data = await fetchDomains();
  const model = new DomainListModel(data.items, data.total);

  return (
    <AdminShell activeMenu="domains">
      <DomainTable model={model} />
    </AdminShell>
  );
}
