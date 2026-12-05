"use client"

import { Printer, Share2, ShieldCheck } from "lucide-react"
import { sileo } from "sileo"
import {
  DocumentPrintPortal,
  CorporateDocumentTemplate,
  buildSmartPdfFilename,
  triggerPrintWithFilename,
} from "./DocumentTemplate"
import { formatRupee, formatShortId } from "@/lib/utils"

export function PublicProformaView({
  proforma,
  settings,
}: {
  proforma: any
  settings: any
}) {
  const piDisplayNo = proforma.piNumber || formatShortId(proforma.id)
  const pdfFilename = buildSmartPdfFilename({
    docType: "ProformaInvoice",
    docNumber: piDisplayNo,
    partyName: proforma.client?.name,
    referenceNo: proforma.clientPoRef || proforma.quotationId,
    date: proforma.issueDate || proforma.createdAt,
  })

  const handlePrint = () => {
    triggerPrintWithFilename(pdfFilename, `Proforma Invoice ${piDisplayNo}`)
  }

  const handleCopyShareLink = async () => {
    try {
      await navigator.clipboard.writeText(window.location.href)
      sileo.success({
        title: "Link Copied",
        description: "Shareable Proforma PDF link copied to clipboard.",
      })
    } catch {
      sileo.error({
        title: "Copy Failed",
        description: "Unable to copy URL to clipboard.",
      })
    }
  }

  const docProps = {
    docType: "PROFORMA INVOICE" as const,
    docNumber: piDisplayNo,
    date: proforma.issueDate || proforma.createdAt,
    filename: pdfFilename,
    settings,
    showBankDetails: true,
    paymentTerms: proforma.paymentTerms,
    metaRows: [
      ...(proforma.clientPoRef ? [{ label: "Client PR / PO Ref", value: proforma.clientPoRef }] : []),
      ...(proforma.quotationId
        ? [{ label: "Quotation Ref", value: formatShortId(proforma.quotationId) }]
        : []),
      ...(proforma.validUntil
        ? [
            {
              label: "Valid Until",
              value: new Date(proforma.validUntil).toLocaleDateString("en-IN", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }),
            },
          ]
        : []),
    ],
    partyBox: {
      heading: "Bill To (Client)",
      name: proforma.client?.name || "Client",
      address: proforma.client?.address,
      location: proforma.client?.location,
      gstNumber: proforma.client?.gstNumber,
      contact: proforma.client?.contact,
      email: proforma.client?.email,
    },
    summaryBox: {
      heading: "Commercial Summary & Terms",
      rows: [
        { label: "Total Line Items", value: `${proforma.items.length} item(s)` },
        { label: "Currency", value: "INR (₹)" },
        { label: "Payment Terms", value: proforma.paymentTerms },
        ...(proforma.deliveryTerms
          ? [{ label: "Delivery Terms", value: proforma.deliveryTerms }]
          : []),
        { label: "Invoice Status", value: proforma.status },
      ],
    },
    columns: [
      { label: "#", width: "6%", align: "center" as const },
      { label: "Material Code", width: "16%", align: "left" as const },
      { label: "Description & Specification", width: "36%", align: "left" as const },
      { label: "Qty / UOM", width: "10%", align: "center" as const },
      { label: "GST", width: "7%", align: "center" as const },
      { label: "Unit Rate", width: "12%", align: "right" as const },
      { label: "Amount", width: "13%", align: "right" as const },
    ],
    rows: proforma.items.map((item: any, idx: number) => [
      <span key="idx" style={{ color: "#64748b", fontSize: "11px" }}>
        {idx + 1}
      </span>,
      <span
        key="code"
        style={{
          fontFamily: "monospace",
          fontSize: "11px",
          fontWeight: 700,
          color: "#0f172a",
        }}
      >
        {item.product.materialCode}
      </span>,
      <div key="desc">
        <div style={{ fontWeight: 700, color: "#0f172a", fontSize: "12px" }}>
          {item.itemDescription || item.product.materialDescription}
        </div>
        {(item.itemSpecification ?? item.product.specification) && (
          <div
            style={{
              fontSize: "11px",
              color: "#475569",
              whiteSpace: "pre-wrap",
              marginTop: "3px",
            }}
          >
            {item.itemSpecification ?? item.product.specification}
          </div>
        )}
        {item.comment && (
          <div
            style={{
              fontSize: "11px",
              color: "#c2410c",
              fontWeight: 600,
              whiteSpace: "pre-wrap",
              marginTop: "3px",
            }}
          >
            Note: {item.comment}
          </div>
        )}
      </div>,
      <div key="qty">
        <span style={{ fontWeight: 700, color: "#0f172a" }}>{item.quantity}</span>
        <span style={{ fontSize: "10px", color: "#64748b", display: "block" }}>
          {item.itemUnit || item.product.unit}
        </span>
      </div>,
      <span key="gst" style={{ fontSize: "11px", color: "#475569" }}>
        {item.gstRate}%
      </span>,
      <span
        key="rate"
        style={{
          fontSize: "11.5px",
          color: "#0f172a",
          whiteSpace: "nowrap",
          fontFamily: "monospace",
        }}
      >
        {formatRupee(item.unitPrice)}
      </span>,
      <span
        key="amt"
        style={{
          fontWeight: 700,
          color: "#0f172a",
          fontSize: "11.5px",
          whiteSpace: "nowrap",
          fontFamily: "monospace",
        }}
      >
        {formatRupee(Math.round(item.unitPrice * item.quantity))}
      </span>,
    ]),
    totals: {
      subtotal: proforma.totalAmount,
      totalGst: proforma.totalGst,
      grandTotal: proforma.totalAmount + proforma.totalGst,
    },
    notesBox: proforma.notes
      ? {
          heading: "Notes & Dispatch Instructions",
          text: proforma.notes,
        }
      : null,
  }

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900">
      <header className="bg-white border-b border-slate-200 px-4 sm:px-8 py-4 print:hidden">
        <div className="max-w-5xl mx-auto flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <img
              src={settings?.logoUrl || "/logo-long.png"}
              alt={settings?.companyName || "Radiant Industrial Company"}
              className="h-8 w-auto object-contain"
            />
            <div className="border-l border-slate-200 pl-3">
              <div className="text-xs font-bold text-slate-900 flex items-center gap-1.5">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
                Proforma Invoice #{piDisplayNo}
              </div>
              <div className="text-[11px] text-slate-500">
                Issued for {proforma.client.name} · Payment Terms: {proforma.paymentTerms}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={handleCopyShareLink}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg text-xs font-semibold shadow-2xs transition-colors cursor-pointer"
            >
              <Share2 className="w-3.5 h-3.5 text-slate-500" />
              <span>Copy Link</span>
            </button>
            <button
              type="button"
              onClick={handlePrint}
              className="inline-flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white rounded-lg text-xs font-semibold shadow-sm transition-colors cursor-pointer btn-press"
            >
              <Printer className="w-4 h-4 text-white" />
              <span className="text-white">Download / Print PDF</span>
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-5xl mx-auto px-4 sm:px-8 py-6 print:hidden">
        <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-8 overflow-x-auto">
          <CorporateDocumentTemplate {...docProps} />
        </div>
      </main>

      <DocumentPrintPortal filename={pdfFilename}>
        <CorporateDocumentTemplate {...docProps} />
      </DocumentPrintPortal>
    </div>
  )
}
