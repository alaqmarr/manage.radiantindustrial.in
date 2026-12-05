import { prisma } from "@/lib/prisma"
import type { Prisma } from "@/generated/prisma/client"
import { Metadata } from "next"
import Link from "next/link"
import { Plus, Receipt, Building2, FileText, Printer, CheckCircle2, Info } from "lucide-react"
import { formatRupee, formatShortId } from "@/lib/utils"
import { SelectionProvider } from "@/components/selection/SelectionContext"
import { SelectAllCheckbox } from "@/components/selection/SelectAllCheckbox"
import { RowCheckbox } from "@/components/selection/RowCheckbox"
import { BatchDeleteButton } from "@/components/selection/BatchDeleteButton"
import { deleteProformaInvoicesBatch } from "@/app/actions/batchDelete"
import { SearchBar } from "@/components/SearchBar"

export const metadata: Metadata = {
  title: "Proforma Invoices",
}

export default async function ProformaInvoicesPage(props: {
  searchParams: Promise<{ search?: string }>
}) {
  const { search = "" } = await props.searchParams

  const where: Prisma.ProformaInvoiceWhereInput = search
    ? {
        OR: [
          { id: { contains: search } },
          { piNumber: { contains: search } },
          { clientPoRef: { contains: search } },
          { paymentTerms: { contains: search } },
          { client: { name: { contains: search } } },
        ],
      }
    : {}

  const proformas = await prisma.proformaInvoice.findMany({
    where,
    orderBy: { createdAt: "desc" },
    include: {
      client: { select: { id: true, name: true } },
      items: { select: { id: true } },
    },
  })

  const totalValue = proformas
    .filter((p) => p.status !== "CANCELLED")
    .reduce((acc, p) => acc + p.totalAmount + p.totalGst, 0)
  const issuedCount = proformas.filter((p) => p.status === "ISSUED").length
  const paidCount = proformas.filter((p) => p.status === "PAID").length

  return (
    <SelectionProvider>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <span className="px-2 py-0.5 rounded-md bg-amber-100 text-amber-800 text-[11px] font-black uppercase tracking-wider">
                Commercial Billing
              </span>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Proforma Invoices
              </h1>
            </div>
            <p className="text-slate-500 text-sm mt-1">
              Issue GST Proforma Invoices with compulsory payment terms, export PDFs, and share live client links.
            </p>
          </div>
          <div className="flex items-center gap-2.5 flex-wrap">
            <SearchBar placeholder="Search PI #, client, payment terms..." />
            <BatchDeleteButton
              deleteAction={deleteProformaInvoicesBatch}
              entityName="proforma invoices"
            />
            <Link
              href="/proforma-invoices/new"
              className="flex items-center gap-2 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-lg shadow-xs transition-colors"
            >
              <Plus className="w-4 h-4 text-white" />
              <span className="text-white">New Proforma</span>
            </Link>
          </div>
        </div>

        {/* Guide Banner */}
        <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-8 h-8 rounded-lg bg-amber-600 text-white flex items-center justify-center shrink-0 mt-0.5">
              <Info className="w-4 h-4" />
            </div>
            <div>
              <h2 className="text-xs font-bold uppercase tracking-wider text-amber-950">
                1-Click Proforma PDF &amp; Compulsory Payment Terms
              </h2>
              <p className="text-xs text-amber-900 mt-0.5 leading-relaxed">
                Generate Proforma Invoices in 1 click directly from any{" "}
                <Link href="/quotations" className="underline font-semibold">
                  Quotation
                </Link>{" "}
                with your bank details pre-attached. Payment terms are mandatory on every Proforma
                before generating or sharing its PDF.
              </p>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Total Proforma Value (Incl. GST)
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-slate-900 mt-1">
              {formatRupee(totalValue)}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Active Issued Proformas
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-blue-700 mt-1">
              {issuedCount}
            </p>
          </div>
          <div className="bg-white rounded-xl p-4 border border-slate-200 shadow-xs">
            <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
              Settled / Paid Proformas
            </p>
            <p className="text-2xl font-bold font-mono tabular-nums text-emerald-700 mt-1">
              {paidCount}
            </p>
          </div>
        </div>

        {/* Table */}
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] uppercase bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3.5 w-10">
                    <SelectAllCheckbox allIds={proformas.map((p) => p.id)} />
                  </th>
                  <th className="px-4 py-3.5">Proforma #</th>
                  <th className="px-4 py-3.5">Client</th>
                  <th className="px-4 py-3.5">Payment Terms</th>
                  <th className="px-4 py-3.5">Source Quote</th>
                  <th className="px-4 py-3.5">Status</th>
                  <th className="px-4 py-3.5 text-right">Amount (Incl. GST)</th>
                  <th className="px-4 py-3.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {proformas.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="px-6 py-12 text-center text-slate-500">
                      <Receipt className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                      No Proforma Invoices created yet. Open any Quotation and click{" "}
                      <strong>1-Click Proforma PDF</strong>, or create one manually.
                    </td>
                  </tr>
                ) : (
                  proformas.map((pi) => {
                    const piLabel = pi.piNumber || formatShortId(pi.id)
                    const grandTotal = pi.totalAmount + pi.totalGst
                    return (
                      <tr key={pi.id} className="hover:bg-slate-50/80 transition-colors">
                        <td className="px-4 py-3.5">
                          <RowCheckbox id={pi.id} />
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/proforma-invoices/${pi.id}`}
                            className="font-mono font-bold text-xs text-slate-900 hover:text-orange-600 block"
                          >
                            #{piLabel}
                          </Link>
                          <div className="text-[11px] text-slate-400 mt-0.5">
                            {new Date(pi.issueDate).toLocaleDateString()} · {pi.items.length} item(s)
                          </div>
                        </td>
                        <td className="px-4 py-3.5">
                          <Link
                            href={`/clients/${pi.clientId}`}
                            className="font-semibold text-slate-900 hover:text-orange-600 inline-flex items-center gap-1.5 text-xs"
                          >
                            <Building2 className="w-3.5 h-3.5 text-slate-400" />
                            <span>{pi.client.name}</span>
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 max-w-xs">
                          <span className="inline-block px-2 py-0.5 rounded bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium">
                            {pi.paymentTerms}
                          </span>
                        </td>
                        <td className="px-4 py-3.5">
                          {pi.quotationId ? (
                            <Link
                              href={`/quotations/${pi.quotationId}`}
                              className="inline-flex items-center gap-1 font-mono text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 px-2 py-0.5 rounded hover:bg-blue-100"
                            >
                              <FileText className="w-3 h-3" />#{formatShortId(pi.quotationId)}
                            </Link>
                          ) : (
                            <span className="text-xs text-slate-400">Standalone</span>
                          )}
                        </td>
                        <td className="px-4 py-3.5">
                          <span
                            className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-bold border ${
                              pi.status === "PAID"
                                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                : pi.status === "CANCELLED"
                                ? "bg-rose-50 text-rose-700 border-rose-200"
                                : pi.status === "DRAFT"
                                ? "bg-slate-100 text-slate-600 border-slate-200"
                                : "bg-blue-50 text-blue-700 border-blue-200"
                            }`}
                          >
                            {pi.status === "PAID" && <CheckCircle2 className="w-3 h-3" />}
                            {pi.status}
                          </span>
                        </td>
                        <td className="px-4 py-3.5 text-right font-mono tabular-nums font-bold text-slate-900">
                          {formatRupee(grandTotal)}
                        </td>
                        <td className="px-4 py-3.5 text-right">
                          <div className="flex items-center justify-end gap-1.5">
                            <Link
                              href={`/proforma-invoices/${pi.id}?print=1`}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-orange-50 hover:bg-orange-100 text-orange-700 border border-orange-200 rounded-md text-xs font-semibold transition-colors"
                              title="Open & Print PDF"
                            >
                              <Printer className="w-3.5 h-3.5" />
                              <span>PDF</span>
                            </Link>
                            <Link
                              href={`/proforma-invoices/${pi.id}`}
                              className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-md text-xs font-semibold transition-colors"
                            >
                              Open
                            </Link>
                          </div>
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </SelectionProvider>
  )
}
