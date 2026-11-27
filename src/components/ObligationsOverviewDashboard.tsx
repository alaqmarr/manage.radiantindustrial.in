"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { formatRupee } from "@/lib/utils"
import { FileText, IndianRupee, Wallet, AlertCircle, Plus, Layers, HeartHandshake, X } from "lucide-react"
import { recordCombinedObligationPayment, recordCombinedObligationAda } from "@/app/actions/obligations"
import { sileo } from "sileo"
import { SmartNumberInput } from "./ui/SmartNumberInput"

interface Summary {
  totalExpectedDue: number
  totalDue: number
  totalPaid: number
  totalAda: number
  holdingBalance: number
  outstanding: number
}

interface ObligationsOverviewDashboardProps {
  khumusSummary: Summary
  zakaatSummary: Summary
}

export function ObligationsOverviewDashboard({
  khumusSummary,
  zakaatSummary,
}: ObligationsOverviewDashboardProps) {
  const router = useRouter()
  const [isPaymentModalOpen, setIsPaymentModalOpen] = useState(false)
  const [isAdaModalOpen, setIsAdaModalOpen] = useState(false)
  const [amountStr, setAmountStr] = useState("")
  const [notes, setNotes] = useState("")
  const [isSubmitting, setIsSubmitting] = useState(false)

  useEffect(() => {
    if (!isPaymentModalOpen && !isAdaModalOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSubmitting) {
        setIsPaymentModalOpen(false)
        setIsAdaModalOpen(false)
      }
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [isPaymentModalOpen, isAdaModalOpen, isSubmitting])

  const handleRecordPayment = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amountStr) return

    const amountPaise = Math.round(parseFloat(amountStr) * 100)
    if (!amountPaise || amountPaise <= 0) return

    setIsSubmitting(true)
    try {
      const result = await recordCombinedObligationPayment({
        amount: amountPaise,
        date: new Date(),
        notes,
      })

      if (result.success) {
        sileo.success({
          title: "Combined Payment Recorded",
          description: `${formatRupee(amountPaise)} allocated to Khumus & Zakaat.`,
        })
        setIsPaymentModalOpen(false)
        setAmountStr("")
        setNotes("")
        router.refresh()
      } else {
        sileo.error({ title: "Payment Failed", description: result.error || "Could not record payment." })
      }
    } catch {
      sileo.error({ title: "Error", description: "Error saving combined payment." })
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleRecordAda = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amountStr) return

    const amountPaise = Math.round(parseFloat(amountStr) * 100)
    if (!amountPaise || amountPaise <= 0) return

    setIsSubmitting(true)
    try {
      const result = await recordCombinedObligationAda({
        amount: amountPaise,
        date: new Date(),
        notes,
      })

      if (result.success) {
        sileo.success({ title: "Combined Ada Recorded", description: `${formatRupee(amountPaise)} marked as Ada.` })
        setIsAdaModalOpen(false)
        setAmountStr("")
        setNotes("")
        router.refresh()
      } else {
        sileo.error({ title: "Failed to Record Ada", description: result.error || "Could not record Ada." })
      }
    } catch {
      sileo.error({ title: "Error", description: "Error saving combined Ada." })
    } finally {
      setIsSubmitting(false)
    }
  }

  const combinedExpected = khumusSummary.totalExpectedDue + zakaatSummary.totalExpectedDue
  const combinedDue = khumusSummary.totalDue + zakaatSummary.totalDue
  const combinedAda = khumusSummary.totalAda + zakaatSummary.totalAda
  const combinedHolding = khumusSummary.holdingBalance + zakaatSummary.holdingBalance
  const combinedOutstanding = khumusSummary.outstanding + zakaatSummary.outstanding

  const modalInputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
            <Layers className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">
              Religious Obligations Overview
            </h1>
            <p className="text-sm text-slate-500 mt-0.5">
              Combined tracking for Khumus and Zakaat obligations, transfers, and disbursements.
            </p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setIsPaymentModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer shadow-2xs btn-press"
          >
            <Plus className="w-4 h-4 text-slate-500" />
            Combined Payment
          </button>
          <button
            type="button"
            onClick={() => setIsAdaModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs text-white bg-orange-600 hover:bg-orange-700 transition-colors cursor-pointer shadow-xs btn-press"
          >
            <HeartHandshake className="w-4 h-4 text-white" />
            <span className="text-white">Mark Combined Ada</span>
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-5 gap-4">
        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-blue-50 border border-blue-200 flex items-center justify-center shrink-0">
              <FileText className="w-5 h-5 text-blue-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider" title="Expected total once all invoices are paid">
                Total Expected
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {formatRupee(combinedExpected)}
              </h3>
            </div>
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-rose-50 border border-rose-200 flex items-center justify-center shrink-0">
              <IndianRupee className="w-5 h-5 text-rose-600" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider" title="Actually generated from received payments">
                Total Due (Realized)
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {formatRupee(combinedDue)}
              </h3>
            </div>
          </div>
        </div>

        <div className="p-5 bg-emerald-50/50 border border-emerald-200 rounded-xl shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-emerald-100 border border-emerald-200 flex items-center justify-center shrink-0">
              <Wallet className="w-5 h-5 text-emerald-700" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider">
                In Paid Account
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                {formatRupee(combinedHolding)}
              </h3>
            </div>
          </div>
        </div>

        <div className="p-5 bg-white border border-slate-200 rounded-xl shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center shrink-0">
              <HeartHandshake className="w-5 h-5 text-slate-700" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider">
                Total Ada
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {formatRupee(combinedAda)}
              </h3>
            </div>
          </div>
        </div>

        <div className="p-5 bg-amber-50/60 border border-amber-200 rounded-xl shadow-xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-xl bg-amber-100 border border-amber-200 flex items-center justify-center shrink-0">
              <AlertCircle className="w-5 h-5 text-amber-700" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider">
                Outstanding
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-amber-900 mt-0.5">
                {formatRupee(combinedOutstanding)}
              </h3>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">Khumus Breakdown</h2>
          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">Total Expected</span>
              <span className="text-slate-900 font-mono font-semibold">{formatRupee(khumusSummary.totalExpectedDue)}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">Total Due (Realized)</span>
              <span className="text-slate-900 font-mono font-semibold">{formatRupee(khumusSummary.totalDue)}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">In Paid Account</span>
              <span className="text-emerald-700 font-mono font-bold">{formatRupee(khumusSummary.holdingBalance)}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">Total Ada</span>
              <span className="text-slate-800 font-mono font-semibold">{formatRupee(khumusSummary.totalAda)}</span>
            </div>
            <div className="flex justify-between items-center pt-0.5">
              <span className="text-slate-700 font-semibold">Outstanding Balance</span>
              <span className="text-rose-700 font-mono font-bold">{formatRupee(khumusSummary.outstanding)}</span>
            </div>
          </div>
        </div>

        <div className="p-6 bg-white border border-slate-200 rounded-2xl shadow-xs">
          <h2 className="text-base font-bold text-slate-900 mb-4">Zakaat Breakdown</h2>
          <div className="space-y-3.5 text-sm">
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">Total Expected</span>
              <span className="text-slate-900 font-mono font-semibold">{formatRupee(zakaatSummary.totalExpectedDue)}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">Total Due (Realized)</span>
              <span className="text-slate-900 font-mono font-semibold">{formatRupee(zakaatSummary.totalDue)}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">In Paid Account</span>
              <span className="text-emerald-700 font-mono font-bold">{formatRupee(zakaatSummary.holdingBalance)}</span>
            </div>
            <div className="flex justify-between items-center pb-2.5 border-b border-slate-100">
              <span className="text-slate-600">Total Ada</span>
              <span className="text-slate-800 font-mono font-semibold">{formatRupee(zakaatSummary.totalAda)}</span>
            </div>
            <div className="flex justify-between items-center pt-0.5">
              <span className="text-slate-700 font-semibold">Outstanding Balance</span>
              <span className="text-rose-700 font-mono font-bold">{formatRupee(zakaatSummary.outstanding)}</span>
            </div>
          </div>
        </div>
      </div>

      {isPaymentModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Transfer to Paid Account"
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
          onClick={() => !isSubmitting && setIsPaymentModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">Transfer to Paid Account (Combined)</h2>
              <button
                type="button"
                onClick={() => setIsPaymentModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordPayment} className="p-6 space-y-4">
              <p className="text-xs text-slate-600">Payment will be allocated to Khumus first, then Zakaat.</p>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Amount (₹) *
                </label>
                <SmartNumberInput
                  required
                  value={amountStr}
                  onValueChange={(_, str) => setAmountStr(str)}
                  className={`${modalInputClass} font-mono font-bold`}
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  Total Outstanding: <span className="font-mono font-semibold text-slate-800">{formatRupee(combinedOutstanding)}</span>
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`${modalInputClass} min-h-[80px]`}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsPaymentModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-white bg-orange-600 hover:bg-orange-700 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer btn-press"
                >
                  <span className="text-white">{isSubmitting ? "Saving..." : "Confirm"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAdaModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Mark Combined Ada"
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
          onClick={() => !isSubmitting && setIsAdaModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">Mark as Ada (Combined)</h2>
              <button
                type="button"
                onClick={() => setIsAdaModalOpen(false)}
                aria-label="Close modal"
                className="p-1 text-slate-400 hover:text-slate-700 rounded-lg cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleRecordAda} className="p-6 space-y-4">
              <p className="text-xs text-slate-600">Hand over the collected amount. Allocated to Khumus first, then Zakaat.</p>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Amount (₹) *
                </label>
                <SmartNumberInput
                  required
                  value={amountStr}
                  onValueChange={(_, str) => setAmountStr(str)}
                  className={`${modalInputClass} font-mono font-bold`}
                  placeholder="0.00"
                />
                <p className="text-xs text-slate-500 mt-1.5">
                  Combined Holding Available:{" "}
                  <span className="font-mono font-bold text-emerald-700">{formatRupee(combinedHolding)}</span>
                </p>
              </div>
              <div>
                <label className="block text-xs font-bold uppercase tracking-wider text-slate-700 mb-1.5">
                  Notes (Optional)
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  className={`${modalInputClass} min-h-[80px]`}
                />
              </div>
              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setIsAdaModalOpen(false)}
                  disabled={isSubmitting}
                  className="px-4 py-2 text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-5 py-2 text-white bg-orange-600 hover:bg-orange-700 rounded-xl text-xs font-semibold transition-colors disabled:opacity-50 cursor-pointer btn-press"
                >
                  <span className="text-white">{isSubmitting ? "Saving..." : "Confirm"}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
