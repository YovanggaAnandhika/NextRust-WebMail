import { notFound } from "next/navigation";
import { AdminShell } from "@/components/layout/AdminShell";
import { DnsVerificationPanel } from "@/components/admin/DnsVerificationPanel";
import { DomainDetailModel } from "@/lib/models/DomainModel";
import { fetchDomains } from "@/lib/queries/admin";

export default async function DomainDetailPage({
  params,
}: {
  params: Promise<{ domainId: string }>;
}) {
  const { domainId } = await params;
  const data = await fetchDomains();
  const domain = data.items.find((d) => d.id === domainId);

  if (!domain) {
    notFound();
  }

  return (
    <AdminShell activeMenu="domains">
      <DnsVerificationPanel model={new DomainDetailModel(domain)} />
    </AdminShell>
  );
}
