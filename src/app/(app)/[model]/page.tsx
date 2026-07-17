import { notFound } from "next/navigation";
import { DataTable } from "@/components/data-table";
import { PageHeading } from "@/components/page-heading";
import { modelPages } from "@/data/mock";

export default async function ModelPage({ params }: { params: Promise<{ model: string }> }) {
  const { model } = await params; const data = modelPages[model as keyof typeof modelPages]; if (!data) notFound();
  return <main className="page data-page"><PageHeading title={data.title} description={data.description} action={data.action}/><DataTable columns={[...data.columns]} rows={data.rows.map(row => [...row])} kind={data.title}/></main>;
}
