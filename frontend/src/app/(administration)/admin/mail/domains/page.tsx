import { AdminShell } from "@/components/layout/AdminShell";
import { DomainTable } from "@/components/admin/DomainTable";
import { fetchDomains } from "@/lib/queries/admin";

export default async function DomainsPage({
  searchParams,
}: {
  searchParams: Promise<{ page?: string }>;
}) {
  const sp = await searchParams;
  const page = Math.max(1, Number(sp.page ?? "1") || 1);
  const perPage = 25;
  const data = await fetchDomains(page, perPage);

  return (
    <AdminShell activeMenu="domains">
      <DomainTable model={{ items: data.items, total: data.total, page, perPage }} />
    </AdminShell>
  );
}
