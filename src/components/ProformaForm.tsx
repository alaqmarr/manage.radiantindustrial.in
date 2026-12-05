"use client"

import { useState, useMemo } from "react"
import { useRouter } from "next/navigation"
import { createProformaInvoice, updateProformaInvoice } from "@/app/actions/proforma"
import { PAYMENT_TERMS_PRESETS } from "@/lib/proformaPresets"
import { formatRupee, formatShortId } from "@/lib/utils"
import { SmartNumberInput } from "./ui/SmartNumberInput"
import { sileo } from "sileo"
import {
  Check,
  Loader2,
  Plus,
  Search,
  Trash2,
  AlertCircle,
  FileText,
  Receipt,
} from "lucide-react"

interface ProformaFormLineItem {
  lineId: string
  productId: string
  materialCode: string
  materialDescription: string
  specification?: string | null
  unit: string
  quantity: number
  unitPricePaise: number
  gstRate: number
  comment?: string
}

export function ProformaForm({
  proformaId,
  clients,
  products,
  quotations,
  initialData,
}: {
  proformaId?: string
  clients: { id: string; name: string }[]
  products: {
    id: string
    materialCode: string
    materialDescription: string
    specification?: string | null
    unit: string
    sellingPrice: number
    gstRate: number
  }[]
  quotations: any[]
  initialData?: any
}) {
  const router = useRouter()
  const isEditing = Boolean(proformaId)

  const [clientId, setClientId] = useState(initialData?.clientId || "")
  const [quotationId, setQuotationId] = useState(initialData?.quotationId || "")
  const [piNumber, setPiNumber] = useState(initialData?.piNumber || "")
  const [status, setStatus] = useState(initialData?.status || "ISSUED")
  const [clientPoRef, setClientPoRef] = useState(initialData?.clientPoRef || "")
  const [paymentTerms, setPaymentTerms] = useState(initialData?.paymentTerms || "")
  const [deliveryTerms, setDeliveryTerms] = useState(
    initialData?.deliveryTerms || "Ex-Works / Door Delivery"
  )
  const [issueDate, setIssueDate] = useState(() => {
    const d = initialData?.issueDate ? new Date(initialData.issueDate) : new Date()
    return d.toISOString().split("T")[0]
  })
  const [validUntil, setValidUntil] = useState(() => {
    if (initialData?.validUntil) {
      return new Date(initialData.validUntil).toISOString().split("T")[0]
    }
    const d = new Date()
    d.setDate(d.getDate() + 15)
    return d.toISOString().split("T")[0]
  })
  const [notes, setNotes] = useState(initialData?.notes || "")

  const [items, setItems] = useState<ProformaFormLineItem[]>(() =>
    (initialData?.items || []).map((item: any, idx: number) => ({
      lineId: item.id || `pi-line-${idx + 1}`,
      productId: item.productId || item.product?.id,
      materialCode: item.product?.materialCode || "",
      materialDescription:
        item.itemDescription || item.product?.materialDescription || "",
      specification: item.itemSpecification ?? item.product?.specification ?? null,
      unit: item.itemUnit || item.product?.unit || "NOS",
      quantity: item.quantity ?? 1,
      unitPricePaise: item.unitPrice ?? item.spSnapshot ?? item.product?.sellingPrice ?? 0,
      gstRate: item.gstRate ?? item.gstSnapshot ?? item.product?.gstRate ?? 18,
      comment: item.comment || "",
    }))
  )

  const [searchTerm, setSearchTerm] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [paymentTermsError, setPaymentTermsError] = useState("")

  const filteredProducts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase()
    if (!q) return []
    return products
      .filter(
        (p) =>
          p.materialCode.toLowerCase().includes(q) ||
          p.materialDescription.toLowerCase().includes(q)
      )
      .slice(0, 12)
  }, [products, searchTerm])

  const handleImportQuotation = (qId: string) => {
    setQuotationId(qId)
    if (!qId) return
    const q = quotations.find((item) => item.id === qId)
    if (!q) return

    setClientId(q.clientId)
    if (q.prNo || q.rfqNo) setClientPoRef(q.prNo || q.rfqNo)
    if (q.paymentTerms?.trim()) {
      setPaymentTerms(q.paymentTerms.trim())
      setPaymentTermsError("")
    }

    const activeItems = (q.items || []).filter((i: any) => i.isConfirmed !== false)
    const priced = activeItems.filter((i: any) => (i.spSnapshot || 0) > 0)
    const source = priced.length > 0 ? priced : activeItems

    setItems(
      source.map((i: any, idx: number) => ({
        lineId: `imp-${q.id}-${idx}-${Date.now().toString(36)}`,
        productId: i.productId || i.product?.id,
        materialCode: i.product?.materialCode || "",
        materialDescription:
          i.itemDescription || i.product?.materialDescription || "",
        specification: i.itemSpecification ?? i.product?.specification ?? null,
        unit: i.itemUnit || i.product?.unit || "NOS",
        quantity: i.quantity || 1,
        unitPricePaise: i.spSnapshot || i.product?.sellingPrice || 0,
        gstRate: i.gstSnapshot ?? i.product?.gstRate ?? 18,
        comment: i.comment || "",
      }))
    )

    sileo.success({
      title: `Imported from Quotation #${formatShortId(q.id)}`,
      description: q.paymentTerms?.trim()
        ? `Loaded ${source.length} item(s) and quotation payment terms.`
        : `Loaded ${source.length} item(s). Please specify compulsory Payment Terms before saving.`,
    })
  }

  const handleAddProduct = (p: (typeof products)[number]) => {
    setItems((prev) => [
      ...prev,
      {
        lineId: `pi-${p.id}-${Date.now().toString(36)}`,
        productId: p.id,
        materialCode: p.materialCode,
        materialDescription: p.materialDescription,
        specification: p.specification || null,
        unit: p.unit || "NOS",
        quantity: 1,
        unitPricePaise: p.sellingPrice || 0,
        gstRate: p.gstRate ?? 18,
        comment: "",
      },
    ])
    setSearchTerm("")
  }

  const totals = useMemo(() => {
    let subtotal = 0
    let totalGst = 0
    for (const item of items) {
      const sub = Math.round((Number(item.quantity) || 0) * (item.unitPricePaise || 0))
      const gst = Math.round(sub * ((Number(item.gstRate) || 0) / 100))
      subtotal += sub
      totalGst += gst
    }
    return { subtotal, totalGst, grandTotal: subtotal + totalGst }
  }, [items])

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()

    if (!clientId) {
      sileo.warning({ title: "Client Required", description: "Please select a client organization." })
      return
    }
    if (!paymentTerms.trim()) {
      setPaymentTermsError("Payment terms are compulsory to generate a Proforma Invoice.")
      sileo.warning({
        title: "Payment Terms Compulsory",
        description: "Please enter or choose payment terms before generating this Proforma Invoice.",
      })
      return
    }
    if (items.length === 0) {
      sileo.warning({ title: "Items Required", description: "Add at least one item line." })
      return
    }

    setPaymentTermsError("")
    setIsSubmitting(true)
    try {
      const payload = {
        clientId,
        quotationId: quotationId || null,
        piNumber: piNumber.trim() || null,
        status,
        clientPoRef: clientPoRef.trim() || null,
        paymentTerms: paymentTerms.trim(),
        deliveryTerms: deliveryTerms.trim() || null,
        issueDate,
        validUntil: validUntil || null,
        notes: notes.trim() || null,
        items: items.map((i) => ({
          productId: i.productId,
          quantity: Number(i.quantity) || 0,
          unitPrice: Math.round(i.unitPricePaise || 0),
          gstRate: Number(i.gstRate) || 0,
          comment: i.comment?.trim() || null,
          itemDescription: i.materialDescription,
          itemSpecification: i.specification || null,
          itemUnit: i.unit,
        })),
      }

      if (isEditing) {
        const res = await updateProformaInvoice(proformaId!, payload)
        if ("error" in res && res.error) {
          if ("code" in res && res.code === "PAYMENT_TERMS_REQUIRED") {
            setPaymentTermsError(res.error)
          }
          sileo.error({ title: "Could Not Save Proforma", description: res.error })
          return
        }
        sileo.success({
          title: "Proforma Invoice Updated",
          description: `${piNumber || formatShortId(proformaId!)} saved.`,
        })
        router.push(`/proforma-invoices/${proformaId}`)
        router.refresh()
      } else {
        const res = await createProformaInvoice(payload)
        if ("error" in res && res.error) {
          if ("code" in res && res.code === "PAYMENT_TERMS_REQUIRED") {
            setPaymentTermsError(res.error)
          }
          sileo.error({ title: "Could Not Save Proforma", description: res.error })
          return
        }
        if ("id" in res && res.id) {
          sileo.success({
            title: `Proforma Invoice ${res.piNumber || formatShortId(res.id)} Created`,
            description: "Opening Proforma PDF & share controls...",
          })
          router.push(`/proforma-invoices/${res.id}?print=1`)
          router.refresh()
        }
      }
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {/* Header & Quotation Import */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
              <Receipt className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {isEditing ? "Update Proforma Invoice" : "New Proforma Invoice Details"}
              </h2>
              <p className="text-xs text-slate-500">
                Link a quotation for 1-click item import or add products directly below.
              </p>
            </div>
          </div>

          <div className="w-full md:w-80">
            <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-500 mb-1">
              Import from Client Quotation (Optional)
            </label>
            <select
              value={quotationId}
              onChange={(e) => handleImportQuotation(e.target.value)}
              className="w-full bg-slate-50 border border-slate-300 rounded-lg px-3 py-2 text-xs font-medium text-slate-900 focus:bg-white focus:outline-none focus:border-orange-600"
            >
              <option value="">-- Select Quotation to Auto-Fill --</option>
              {quotations.map((q) => (
                <option key={q.id} value={q.id}>
                  #{formatShortId(q.id)} · {q.client?.name} (
                  {formatRupee((q.totalAmount || 0) + (q.totalGst || 0))})
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Client Organization *
            </label>
            <select
              required
              value={clientId}
              onChange={(e) => setClientId(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600"
            >
              <option value="">Select a client...</option>
              {clients.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Proforma Number (Auto if blank)
            </label>
            <input
              type="text"
              value={piNumber}
              onChange={(e) => setPiNumber(e.target.value)}
              placeholder="e.g. WCO-PI-1"
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm font-mono text-slate-900 focus:outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Client PR / PO Reference
            </label>
            <input
              type="text"
              value={clientPoRef}
              onChange={(e) => setClientPoRef(e.target.value)}
              placeholder="e.g. PO-2026-102"
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Issue Date
            </label>
            <input
              type="date"
              value={issueDate}
              onChange={(e) => setIssueDate(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Valid Until
            </label>
            <input
              type="date"
              value={validUntil}
              onChange={(e) => setValidUntil(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
            />
          </div>

          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
            >
              <option value="ISSUED">ISSUED</option>
              <option value="DRAFT">DRAFT</option>
              <option value="PAID">PAID</option>
              <option value="CANCELLED">CANCELLED</option>
            </select>
          </div>
        </div>

        {/* COMPULSORY PAYMENT TERMS SECTION */}
        <div className="pt-4 border-t border-slate-100 space-y-2">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="form-payment-terms"
              className="text-xs font-bold uppercase tracking-wider text-slate-900 flex items-center gap-1.5"
            >
              <span>Payment Terms *</span>
              <span className="px-2 py-0.5 rounded bg-rose-50 text-rose-700 border border-rose-200 text-[10px] font-bold normal-case">
                Compulsory
              </span>
            </label>
            <div className="flex flex-wrap gap-1.5">
              {PAYMENT_TERMS_PRESETS.map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => {
                    setPaymentTerms(preset)
                    setPaymentTermsError("")
                  }}
                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors cursor-pointer ${
                    paymentTerms === preset
                      ? "bg-orange-600 text-white border-orange-600"
                      : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <span className={paymentTerms === preset ? "text-white" : ""}>{preset}</span>
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="form-payment-terms"
            required
            rows={2}
            value={paymentTerms}
            onChange={(e) => {
              setPaymentTerms(e.target.value)
              if (e.target.value.trim()) setPaymentTermsError("")
            }}
            placeholder="Required: e.g. 100% Advance against Proforma Invoice"
            className={`w-full bg-white border rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:outline-none focus:ring-2 ${
              paymentTermsError
                ? "border-rose-400 focus:ring-rose-500/20 focus:border-rose-600"
                : "border-slate-300 focus:ring-orange-500/20 focus:border-orange-600"
            }`}
          />
          {paymentTermsError && (
            <div role="alert" className="flex items-center gap-1.5 text-xs font-semibold text-rose-700">
              <AlertCircle className="w-3.5 h-3.5 shrink-0" />
              <span>{paymentTermsError}</span>
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Delivery Terms
            </label>
            <input
              type="text"
              value={deliveryTerms}
              onChange={(e) => setDeliveryTerms(e.target.value)}
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
            />
          </div>
          <div>
            <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1.5">
              Remarks / Billing Notes (Optional)
            </label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="Dispatch, freight or billing notes..."
              className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
            />
          </div>
        </div>
      </div>

      {/* Line Items */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-slate-900">Invoice Line Items ({items.length})</h3>
            <p className="text-xs text-slate-500">
              Adjust quantities, unit selling rates, GST %, or line descriptions.
            </p>
          </div>
          <div className="relative w-full sm:w-80">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Add catalog product by code or name..."
              className="w-full bg-slate-50 border border-slate-300 rounded-lg pl-9 pr-3 py-2 text-xs text-slate-900 focus:bg-white focus:outline-none focus:border-orange-600"
            />
            {filteredProducts.length > 0 && (
              <div className="absolute left-0 right-0 top-full mt-1 bg-white border border-slate-200 rounded-xl shadow-xl z-40 max-h-60 overflow-y-auto divide-y divide-slate-100">
                {filteredProducts.map((p) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => handleAddProduct(p)}
                    className="w-full text-left px-3 py-2.5 hover:bg-orange-50/70 flex items-center justify-between gap-2 cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="font-mono text-xs font-bold text-orange-700">
                        {p.materialCode}
                      </div>
                      <div className="text-xs text-slate-700 truncate">{p.materialDescription}</div>
                    </div>
                    <span className="font-mono text-xs font-bold text-slate-900 shrink-0">
                      {formatRupee(p.sellingPrice)}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        </div>

        <div className="border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="text-[11px] uppercase bg-slate-50 text-slate-500 font-bold border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Item</th>
                <th className="px-3 py-3 w-28 text-center">Qty</th>
                <th className="px-3 py-3 w-24 text-center">GST %</th>
                <th className="px-3 py-3 w-36 text-right">Unit Rate (₹)</th>
                <th className="px-4 py-3 w-36 text-right">Line Amount</th>
                <th className="px-3 py-3 w-12"></th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {items.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-6 py-10 text-center text-slate-500 text-xs">
                    <FileText className="w-8 h-8 text-slate-300 mx-auto mb-2" />
                    Import a Quotation above or search Catalog Products to add items.
                  </td>
                </tr>
              ) : (
                items.map((item) => {
                  const lineSub = Math.round(item.quantity * item.unitPricePaise)
                  return (
                    <tr key={item.lineId} className="hover:bg-slate-50/60">
                      <td className="px-4 py-3">
                        <div className="font-mono text-xs font-bold text-slate-900">
                          {item.materialCode}
                        </div>
                        <input
                          type="text"
                          value={item.materialDescription}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((row) =>
                                row.lineId === item.lineId
                                  ? { ...row, materialDescription: e.target.value }
                                  : row
                              )
                            )
                          }
                          className="w-full mt-1 bg-transparent border-b border-transparent focus:border-orange-500 focus:outline-none text-xs text-slate-700 font-medium"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <SmartNumberInput
                          value={item.quantity}
                          onValueChange={(val) =>
                            setItems((prev) =>
                              prev.map((row) =>
                                row.lineId === item.lineId
                                  ? { ...row, quantity: Math.max(0.01, val || 0) }
                                  : row
                              )
                            )
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-center font-mono text-xs font-bold text-slate-900"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <input
                          type="number"
                          step="0.1"
                          value={item.gstRate}
                          onChange={(e) =>
                            setItems((prev) =>
                              prev.map((row) =>
                                row.lineId === item.lineId
                                  ? { ...row, gstRate: parseFloat(e.target.value) || 0 }
                                  : row
                              )
                            )
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg px-2 py-1.5 text-center font-mono text-xs text-slate-900"
                        />
                      </td>
                      <td className="px-3 py-3">
                        <SmartNumberInput
                          value={(item.unitPricePaise / 100).toString()}
                          onValueChange={(val) =>
                            setItems((prev) =>
                              prev.map((row) =>
                                row.lineId === item.lineId
                                  ? { ...row, unitPricePaise: Math.round((val || 0) * 100) }
                                  : row
                              )
                            )
                          }
                          className="w-full bg-white border border-slate-300 rounded-lg px-2.5 py-1.5 text-right font-mono text-xs font-bold text-slate-900"
                        />
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-bold text-slate-900 tabular-nums">
                        {formatRupee(lineSub)}
                      </td>
                      <td className="px-3 py-3 text-right">
                        <button
                          type="button"
                          aria-label="Remove item"
                          onClick={() =>
                            setItems((prev) => prev.filter((row) => row.lineId !== item.lineId))
                          }
                          className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </td>
                    </tr>
                  )
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Sticky Footer Totals & Submit */}
        <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex flex-wrap items-center gap-6">
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Subtotal (Excl. GST)
              </div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-900">
                {formatRupee(totals.subtotal)}
              </div>
            </div>
            <div>
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                Total GST
              </div>
              <div className="text-base font-bold font-mono tabular-nums text-slate-700">
                {formatRupee(totals.totalGst)}
              </div>
            </div>
            <div className="pl-4 border-l border-slate-200">
              <div className="text-[10px] font-bold uppercase tracking-wider text-orange-600">
                Proforma Grand Total
              </div>
              <div className="text-xl font-black font-mono tabular-nums text-orange-600">
                {formatRupee(totals.grandTotal)}
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={isSubmitting || !paymentTerms.trim() || items.length === 0}
            className="inline-flex items-center justify-center gap-2 px-6 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-sm font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
          >
            {isSubmitting ? (
              <Loader2 className="w-4 h-4 animate-spin text-white" />
            ) : (
              <Check className="w-4 h-4 text-white" />
            )}
            <span className="text-white">
              {isSubmitting
                ? "Saving..."
                : isEditing
                ? "Save Proforma Invoice"
                : "Generate Proforma & Open PDF"}
            </span>
          </button>
        </div>
      </div>
    </form>
  )
}
