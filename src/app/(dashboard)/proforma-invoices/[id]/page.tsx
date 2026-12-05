import { Suspense } from "react"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { redirect } from "next/navigation"
import Link from "next/link"
import { ArrowLeft, FileText, CreditCard } from "lucide-react"
import { Metadata } from "next"
import { formatRupee, formatShortId, numberToWordsRupees } from "@/lib/utils"
import { ProformaActions } from "@/components/ProformaActions"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>
}): Promise<Metadata> {
  const { id } = await params
  return {
    title: `Proforma Invoice #${formatShortId(id)}`,
  }
}

export default async function ProformaDetailPage({
  params,
}: {
  params: Promise<{ id: string }>
}) {
  const session = await auth()
  if (!session?.user) redirect("/login")

  const { id } = await params

  const [proforma, settings] = await Promise.all([
    prisma.proformaInvoice.findUnique({
      where: { id },
      include: {
        client: true,
        quotation: { select: { id: true, prNo: true, status: true } },
        items: {
          include: { product: true },
        },
      },
    }),
    prisma.companySettings.findUnique({
      where: { id: "default" },
    }),
  ])

  if (!proforma) redirect("/proforma-invoices")

  const piDisplayNo = proforma.piNumber || formatShortId(proforma.id)
  const grandTotal = proforma.totalAmount + proforma.totalGst

  return (
    <div className="space-y-6 pb-20">
      {/* Top Bar */}
      <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4 bg-white p-5 rounded-xl border border-slate-200 shadow-xs print:hidden">
        <div>
          <Link
            href="/proforma-invoices"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-800 mb-1.5 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> Back to Proforma Invoices
          </Link>
          <div className="flex items-center gap-3 flex-wrap">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 font-mono">
              Proforma #{piDisplayNo}
            </h1>
            <span
              className={`px-2.5 py-0.5 rounded-full text-xs font-bold border ${
                proforma.status === "PAID"
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                  : proforma.status === "CANCELLED"
                  ? "bg-rose-50 text-rose-700 border-rose-200"
                  : proforma.status === "DRAFT"
                  ? "bg-slate-100 text-slate-600 border-slate-200"
                  : "bg-blue-50 text-blue-700 border-blue-200"
              }`}
            >
              {proforma.status}
            </span>
            {proforma.quotationId && (
              <Link
                href={`/quotations/${proforma.quotationId}`}
                className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-md bg-slate-100 hover:bg-orange-50 text-slate-700 hover:text-orange-700 border border-slate-200 text-xs font-mono font-semibold transition-colors"
              >
                <FileText className="w-3 h-3" /> Quote #{formatShortId(proforma.quotationId)}
              </Link>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-1">
            Client:{" "}
            <Link
              href={`/clients/${proforma.clientId}`}
              className="font-bold text-slate-800 hover:text-orange-600 underline decoration-slate-300 underline-offset-2"
            >
              {proforma.client.name}
            </Link>{" "}
            • Issued {new Date(proforma.issueDate).toLocaleDateString()}
          </p>
        </div>

        <Suspense fallback={<div className="h-9" />}>
          <ProformaActions proforma={proforma} settings={settings || {}} />
        </Suspense>
      </div>

      {/* Compulsory Payment Terms Highlight */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 print:hidden">
        <div className="flex items-start gap-3">
          <div className="w-8 h-8 rounded-lg bg-orange-600 text-white flex items-center justify-center shrink-0">
            <CreditCard className="w-4 h-4" />
          </div>
          <div>
            <div className="text-[11px] font-bold uppercase tracking-wider text-orange-700">
              Payment Terms (Compulsory)
            </div>
            <div className="text-sm font-bold text-slate-900 mt-0.5">{proforma.paymentTerms}</div>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-4 text-xs text-slate-600">
          {proforma.deliveryTerms && (
            <div>
              <span className="text-slate-400">Delivery:</span>{" "}
              <strong className="text-slate-800">{proforma.deliveryTerms}</strong>
            </div>
          )}
          {proforma.validUntil && (
            <div>
              <span className="text-slate-400">Valid Until:</span>{" "}
              <strong className="text-slate-800">
                {new Date(proforma.validUntil).toLocaleDateString()}
              </strong>
            </div>
          )}
        </div>
      </div>

      {/* Preview Card */}
      <div className="bg-white p-6 sm:p-8 rounded-xl border border-slate-200 shadow-xs print:hidden">
        <div className="flex flex-col sm:flex-row justify-between items-start gap-6 mb-8 border-b border-slate-200 pb-6">
          <div>
            <img
              src={settings?.logoUrl || "/logo-long.png"}
              alt="Radiant Industrial Co."
              className="h-12 object-contain mb-4"
            />
            <div className="text-slate-600 text-sm space-y-1">
              <p>
                <strong className="text-slate-900">Bill To:</strong> {proforma.client.name}
              </p>
              {proforma.client.gstNumber && (
                <p className="font-mono text-xs">
                  <strong>GSTIN:</strong> {proforma.client.gstNumber}
                </p>
              )}
              {proforma.clientPoRef && (
                <p>
                  <strong className="text-slate-900">Client PR / PO Ref:</strong>{" "}
                  {proforma.clientPoRef}
                </p>
              )}
            </div>
          </div>
          <div className="sm:text-right text-slate-600 text-sm space-y-1 bg-slate-50 p-4 rounded-xl border border-slate-200">
            <p>
              <strong className="text-slate-900">Proforma No:</strong>{" "}
              <span className="font-mono font-bold text-slate-900">{piDisplayNo}</span>
            </p>
            <p>
              <strong className="text-slate-900">Issue Date:</strong>{" "}
              {new Date(proforma.issueDate).toLocaleDateString()}
            </p>
            <p>
              <strong className="text-slate-900">Payment Terms:</strong> {proforma.paymentTerms}
            </p>
          </div>
        </div>

        <div className="overflow-x-auto mb-8">
          <table className="w-full text-sm text-left border-collapse">
            <thead className="text-xs uppercase bg-slate-50 text-slate-500 border-y border-slate-200">
              <tr>
                <th className="py-3 px-4 font-semibold w-28">Code</th>
                <th className="py-3 px-4 font-semibold min-w-[260px]">Description</th>
                <th className="py-3 px-4 font-semibold text-center w-24">Qty</th>
                <th className="py-3 px-4 font-semibold text-center w-20">GST</th>
                <th className="py-3 px-4 font-semibold text-right w-32">Unit Rate</th>
                <th className="py-3 px-4 font-semibold text-right w-32">Line Amount</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {proforma.items.map((item) => (
                <tr key={item.id} className="hover:bg-slate-50/70">
                  <td className="py-3.5 px-4 font-mono text-xs font-semibold text-slate-900">
                    {item.product.materialCode}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="font-medium text-slate-900">
                      {item.itemDescription || item.product.materialDescription}
                    </div>
                    {(item.itemSpecification ?? item.product.specification) && (
                      <div className="text-xs text-slate-500 mt-0.5 whitespace-pre-wrap">
                        {item.itemSpecification ?? item.product.specification}
                      </div>
                    )}
                    {item.comment && (
                      <div className="text-xs text-orange-700 font-medium mt-0.5">
                        Note: {item.comment}
                      </div>
                    )}
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono">
                    {item.quantity}{" "}
                    <span className="text-xs text-slate-400">
                      {item.itemUnit || item.product.unit}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-center font-mono text-slate-600">
                    {item.gstRate}%
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums text-slate-700">
                    {formatRupee(item.unitPrice)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-slate-900">
                    {formatRupee(Math.round(item.unitPrice * item.quantity))}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="flex flex-col md:flex-row justify-between items-start gap-6 pt-4 border-t border-slate-200">
          <div className="space-y-2 max-w-lg">
            <div className="text-xs uppercase font-bold tracking-wider text-slate-400">
              Amount in Words (Incl. GST)
            </div>
            <p className="text-sm font-semibold italic text-slate-900">
              {numberToWordsRupees(grandTotal)}
            </p>
            {(settings?.bankName || settings?.accountNumber) && (
              <div className="mt-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 space-y-0.5">
                <div className="font-bold uppercase tracking-wider text-[10px] text-slate-500 mb-1">
                  Remittance Bank Details
                </div>
                {settings.bankName && (
                  <div>
                    <strong>Bank:</strong> {settings.bankName}
                  </div>
                )}
                {settings.accountNumber && (
                  <div className="font-mono">
                    <strong>A/C:</strong> {settings.accountNumber} | <strong>IFSC:</strong>{" "}
                    {settings.ifscCode || "—"}
                  </div>
                )}
              </div>
            )}
          </div>

          <div className="w-full md:w-72 bg-slate-50 rounded-xl border border-slate-200 p-4 space-y-2">
            <div className="flex justify-between text-xs text-slate-600">
              <span>Subtotal (Excl. GST)</span>
              <span className="font-mono font-bold text-slate-900">
                {formatRupee(proforma.totalAmount)}
              </span>
            </div>
            <div className="flex justify-between text-xs text-slate-600">
              <span>Total GST</span>
              <span className="font-mono font-bold text-slate-900">
                {formatRupee(proforma.totalGst)}
              </span>
            </div>
            <div className="flex justify-between items-center pt-2 border-t border-slate-200">
              <span className="text-xs font-bold uppercase text-slate-900">Grand Total</span>
              <span className="text-lg font-black font-mono tabular-nums text-orange-600">
                {formatRupee(grandTotal)}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
