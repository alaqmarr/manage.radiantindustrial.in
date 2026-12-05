"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { Receipt, Loader2, X, AlertCircle, Check } from "lucide-react"
import { createProformaFromQuotation } from "@/app/actions/proforma"
import { PAYMENT_TERMS_PRESETS } from "@/lib/proformaPresets"
import { formatShortId } from "@/lib/utils"
import { sileo } from "sileo"

export function GenerateProformaButton({
  quotation,
  variant = "action",
}: {
  quotation: {
    id: string
    prNo?: string | null
    rfqNo?: string | null
    paymentTerms?: string | null
    client?: { name?: string | null } | null
  }
  variant?: "action" | "compact"
}) {
  const router = useRouter()
  const [isGenerating, setIsGenerating] = useState(false)
  const [isModalOpen, setIsModalOpen] = useState(false)
  const [paymentTerms, setPaymentTerms] = useState(quotation.paymentTerms || "")
  const [clientPoRef, setClientPoRef] = useState(quotation.prNo || quotation.rfqNo || "")
  const [deliveryTerms, setDeliveryTerms] = useState("Ex-Works / Door Delivery")
  const [validUntil, setValidUntil] = useState(() => {
    const d = new Date()
    d.setDate(d.getDate() + 15)
    return d.toISOString().split("T")[0]
  })
  const [notes, setNotes] = useState("")
  const [validationError, setValidationError] = useState("")

  useEffect(() => {
    if (!isModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isGenerating) setIsModalOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isModalOpen, isGenerating])

  const submitGeneration = async (termsToUse: string, fromModal: boolean) => {
    const cleanedTerms = termsToUse.trim()
    if (!cleanedTerms) {
      setValidationError("Payment terms are compulsory to generate a Proforma Invoice.")
      if (!fromModal) {
        setIsModalOpen(true)
      }
      return
    }

    setValidationError("")
    setIsGenerating(true)
    try {
      const res = await createProformaFromQuotation({
        quotationId: quotation.id,
        paymentTerms: cleanedTerms,
        clientPoRef: fromModal ? clientPoRef : quotation.prNo || quotation.rfqNo || "",
        deliveryTerms: fromModal ? deliveryTerms : undefined,
        validUntil: fromModal ? validUntil : undefined,
        notes: fromModal ? notes : undefined,
      })

      if (res.code === "PAYMENT_TERMS_REQUIRED") {
        setValidationError("Payment terms are compulsory to generate a Proforma Invoice.")
        setIsModalOpen(true)
        return
      }

      if (res.error || !res.id) {
        sileo.error({
          title: "Proforma Generation Failed",
          description: res.error || "Could not generate Proforma Invoice.",
        })
        return
      }

      sileo.success({
        title: `Proforma Invoice ${res.piNumber || formatShortId(res.id)} Ready`,
        description: "Opening Proforma PDF & share options...",
      })
      setIsModalOpen(false)
      router.push(`/proforma-invoices/${res.id}?print=1`)
    } catch {
      sileo.error({
        title: "Error",
        description: "Failed to generate Proforma Invoice.",
      })
    } finally {
      setIsGenerating(false)
    }
  }

  const handleOneClick = () => {
    const existingTerms = (quotation.paymentTerms || "").trim()
    if (!existingTerms) {
      setPaymentTerms("")
      setValidationError("")
      setIsModalOpen(true)
      return
    }
    submitGeneration(existingTerms, false)
  }

  return (
    <>
      {variant === "compact" ? (
        <button
          type="button"
          onClick={handleOneClick}
          disabled={isGenerating}
          title={
            quotation.paymentTerms?.trim()
              ? "Generate Proforma Invoice & Open PDF in 1 Click"
              : "Generate Proforma Invoice (Payment Terms required)"
          }
          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-md text-xs font-semibold bg-amber-50 text-amber-800 hover:bg-amber-100 border border-amber-200 transition-colors cursor-pointer disabled:opacity-50"
        >
          {isGenerating ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Receipt className="w-3.5 h-3.5" />
          )}
          <span>Proforma</span>
        </button>
      ) : (
        <button
          type="button"
          onClick={handleOneClick}
          disabled={isGenerating}
          title={
            quotation.paymentTerms?.trim()
              ? `1-Click Proforma PDF (${quotation.paymentTerms})`
              : "Generate Proforma Invoice (Payment Terms compulsory)"
          }
          className="flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 hover:bg-amber-100 text-amber-800 border border-amber-300 text-xs font-semibold rounded-lg shadow-2xs transition-colors cursor-pointer disabled:opacity-50"
        >
          {isGenerating ? (
            <Loader2 className="w-4 h-4 animate-spin text-amber-700" />
          ) : (
            <Receipt className="w-4 h-4 text-amber-700" />
          )}
          <span>{isGenerating ? "Generating PI..." : "1-Click Proforma PDF"}</span>
        </button>
      )}

      {isModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-xs"
          onClick={() => !isGenerating && setIsModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="proforma-terms-modal-title"
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-lg overflow-hidden flex flex-col max-h-[90vh]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-800 border border-amber-200 flex items-center justify-center shrink-0">
                  <Receipt className="w-4 h-4" />
                </div>
                <div>
                  <h2 id="proforma-terms-modal-title" className="text-base font-bold text-slate-900">
                    Generate Proforma Invoice
                  </h2>
                  <p className="text-xs text-slate-500">
                    Quotation #{formatShortId(quotation.id)} ·{" "}
                    {quotation.client?.name || "Client"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsModalOpen(false)}
                disabled={isGenerating}
                className="text-slate-400 hover:text-slate-700 p-1.5 rounded-lg transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form
              onSubmit={(e) => {
                e.preventDefault()
                submitGeneration(paymentTerms, true)
              }}
              className="p-6 space-y-4 overflow-y-auto"
            >
              <div className="bg-amber-50/80 border border-amber-200 rounded-xl p-3 flex items-start gap-2.5 text-xs text-amber-900">
                <AlertCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <strong>Payment Terms Compulsory:</strong> Specify payment terms before issuing
                  this Proforma Invoice. These terms will also be saved to the quotation for instant
                  1-click re-generation later.
                </div>
              </div>

              {validationError && (
                <div
                  role="alert"
                  className="bg-rose-50 border border-rose-200 rounded-lg px-3 py-2 text-xs font-semibold text-rose-700"
                >
                  {validationError}
                </div>
              )}

              <div>
                <label
                  htmlFor="pi-payment-terms"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5"
                >
                  Payment Terms * <span className="text-rose-600">(Compulsory)</span>
                </label>
                <div className="flex flex-wrap gap-1.5 mb-2">
                  {PAYMENT_TERMS_PRESETS.map((preset) => (
                    <button
                      key={preset}
                      type="button"
                      onClick={() => {
                        setPaymentTerms(preset)
                        setValidationError("")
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
                <textarea
                  id="pi-payment-terms"
                  required
                  autoFocus
                  rows={2}
                  value={paymentTerms}
                  onChange={(e) => {
                    setPaymentTerms(e.target.value)
                    if (e.target.value.trim()) setValidationError("")
                  }}
                  placeholder="Enter exact payment terms (e.g., 100% Advance against Proforma Invoice)"
                  className="w-full bg-white border border-slate-300 rounded-lg px-3.5 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Client PR / PO Ref
                  </label>
                  <input
                    type="text"
                    value={clientPoRef}
                    onChange={(e) => setClientPoRef(e.target.value)}
                    placeholder="e.g. PO-2026-041"
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
                  />
                </div>
                <div>
                  <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                    Valid Until
                  </label>
                  <input
                    type="date"
                    value={validUntil}
                    onChange={(e) => setValidUntil(e.target.value)}
                    className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Delivery Terms
                </label>
                <input
                  type="text"
                  value={deliveryTerms}
                  onChange={(e) => setDeliveryTerms(e.target.value)}
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
                />
              </div>

              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1">
                  Additional Remarks / Bank Note (Optional)
                </label>
                <input
                  type="text"
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  placeholder="Any dispatch or billing notes..."
                  className="w-full bg-white border border-slate-300 rounded-lg px-3 py-2 text-sm text-slate-900 focus:outline-none focus:border-orange-600"
                />
              </div>

              <div className="pt-3 border-t border-slate-100 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  disabled={isGenerating}
                  className="px-4 py-2 text-xs font-semibold text-slate-600 hover:text-slate-900 rounded-lg hover:bg-slate-100 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isGenerating || !paymentTerms.trim()}
                  className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 disabled:opacity-50 text-white text-xs font-semibold rounded-xl shadow-xs transition-colors cursor-pointer"
                >
                  {isGenerating ? (
                    <Loader2 className="w-4 h-4 animate-spin text-white" />
                  ) : (
                    <Check className="w-4 h-4 text-white" />
                  )}
                  <span className="text-white">
                    {isGenerating ? "Generating..." : "Generate Proforma & Open PDF"}
                  </span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </>
  )
}
