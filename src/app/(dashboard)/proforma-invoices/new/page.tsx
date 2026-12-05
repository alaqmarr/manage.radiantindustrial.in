import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft } from "lucide-react"
import { ProformaForm } from "@/components/ProformaForm"

export const metadata = {
  title: "New Proforma Invoice",
}

export default async function NewProformaPage(props: {
  searchParams: Promise<{ quotationId?: string; clientId?: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const { quotationId, clientId } = await props.searchParams

  const [clients, products, quotations] = await Promise.all([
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

  const matchedQuotation = quotationId
    ? quotations.find((q) => q.id === quotationId)
    : undefined

  const initialData = matchedQuotation
    ? {
        clientId: matchedQuotation.clientId,
        quotationId: matchedQuotation.id,
        clientPoRef: matchedQuotation.prNo || matchedQuotation.rfqNo || "",
        paymentTerms: matchedQuotation.paymentTerms || "",
        items: matchedQuotation.items.filter((i) => i.isConfirmed !== false),
      }
    : clientId
    ? { clientId, items: [] }
    : undefined

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/proforma-invoices"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-2 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> Back to Proforma Invoices
        </Link>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Create Proforma Invoice
        </h1>
        <p className="text-slate-500 text-sm mt-1">
          Specify compulsory payment terms and commercial items to issue and share a Proforma PDF.
        </p>
      </div>

      <ProformaForm
        clients={clients}
        products={products}
        quotations={quotations}
        initialData={initialData}
      />
    </div>
  )
}
