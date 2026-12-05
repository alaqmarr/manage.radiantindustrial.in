import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { formatShortId } from "@/lib/utils"
import { ProformaForm } from "@/components/ProformaForm"

export default async function EditProformaPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const { id } = await params

  const [proforma, clients, products, quotations] = await Promise.all([
    prisma.proformaInvoice.findUnique({
      where: { id },
      include: {
        items: { include: { product: true } },
      },
    }),
    prisma.client.findMany({
      orderBy: { name: "asc" },
      select: { id: true, name: true },
    }),
    prisma.product.findMany({
      orderBy: { materialCode: "asc" },
      select: {
        id: true,
        materialCode: true,
        materialDescription: true,
        specification: true,
        unit: true,
        sellingPrice: true,
        gstRate: true,
      },
    }),
    prisma.quotation.findMany({
      orderBy: { createdAt: "desc" },
      take: 100,
      include: {
        client: { select: { id: true, name: true } },
        items: { include: { product: true } },
      },
    }),
  ])

  if (!proforma) redirect("/proforma-invoices")

  return (
    <div className="space-y-6">
      <div>
        <Link
          href={`/proforma-invoices/${id}`}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-2 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Proforma #
          {proforma.piNumber || formatShortId(id)}
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Edit Proforma Invoice #{proforma.piNumber || formatShortId(id)}
        </h1>
      </div>

      <ProformaForm
        proformaId={proforma.id}
        clients={clients}
        products={products}
        quotations={quotations}
        initialData={proforma}
      />
    </div>
  )
}
