"use client"

import { useState, useEffect } from "react"
import { useRouter } from "next/navigation"
import { formatRupee, formatShortId } from "@/lib/utils"
import { HandCoins, FileText, IndianRupee, Wallet, HeartHandshake, AlertCircle, Plus, X } from "lucide-react"
import { recordObligationPayment, recordObligationAda } from "@/app/actions/obligations"
import { sileo } from "sileo"
import { SmartNumberInput } from "./ui/SmartNumberInput"

interface QuotationDue {
  quotationId: string
  clientName: string
  date: Date
  totalValue: number
  amountPaid: number
  dueAmount: number
  expectedDueAmount: number
  totalProfit: number
  realizedProfit: number
}

interface ObligationPaymentItem {
  id: string
  amount: number
  date: Date
  notes: string | null
}

interface ObligationDashboardProps {
  type: "KHUMUS" | "ZAKAAT"
  title: string
  description: string
  totalExpectedDue: number
  totalDue: number
  totalPaid: number
  totalAda: number
  holdingBalance: number
  outstanding: number
  quotations: QuotationDue[]
  payments: ObligationPaymentItem[]
  adas: ObligationPaymentItem[]
}

export function ObligationDashboard({
  type,
  title,
  description,
  totalExpectedDue,
  totalDue,
  totalAda,
  holdingBalance,
  outstanding,
  quotations,
  payments,
  adas,
}: ObligationDashboardProps) {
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
    const res = await recordObligationPayment({
      type,
      amount: amountPaise,
      date: new Date(),
      notes,
    })

    setIsSubmitting(false)
    if (res.success) {
      sileo.success({
        title: "Transfer Recorded",
        description: `${formatRupee(amountPaise)} moved to Paid account for ${title}.`,
      })
      setIsPaymentModalOpen(false)
      setAmountStr("")
      setNotes("")
      router.refresh()
    } else {
      sileo.error({ title: "Transfer Failed", description: res.error || "Could not record payment." })
    }
  }

  const handleRecordAda = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!amountStr) return

    const amountPaise = Math.round(parseFloat(amountStr) * 100)
    if (!amountPaise || amountPaise <= 0) return

    setIsSubmitting(true)
    const res = await recordObligationAda({
      type,
      amount: amountPaise,
      date: new Date(),
      notes,
    })

    setIsSubmitting(false)
    if (res.success) {
      sileo.success({
        title: "Marked as Ada",
        description: `${formatRupee(amountPaise)} recorded as Ada for ${title}.`,
      })
      setIsAdaModalOpen(false)
      setAmountStr("")
      setNotes("")
      router.refresh()
    } else {
      sileo.error({ title: "Failed to Record Ada", description: res.error || "Could not record Ada." })
    }
  }

  const modalInputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-900 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-500"

  return (
    <div className="w-full space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-orange-50 border border-orange-200 flex items-center justify-center text-orange-600 shrink-0">
            <HandCoins className="w-5 h-5" />
          </div>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title} Tracking</h1>
            <p className="text-sm text-slate-500 mt-0.5">{description}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-2.5">
          <button
            type="button"
            onClick={() => setIsPaymentModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs text-slate-700 bg-white hover:bg-slate-50 transition-colors border border-slate-200 shadow-2xs cursor-pointer btn-press"
          >
            <Plus className="w-4 h-4 text-slate-500" />
            Transfer to Paid
          </button>
          <button
            type="button"
            onClick={() => setIsAdaModalOpen(true)}
            className="flex items-center gap-2 px-4 py-2 rounded-xl font-semibold text-xs text-white bg-orange-600 hover:bg-orange-700 transition-colors shadow-xs cursor-pointer btn-press"
          >
            <HeartHandshake className="w-4 h-4 text-white" />
            <span className="text-white">Mark as Ada</span>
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
                {formatRupee(totalExpectedDue)}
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
                {formatRupee(totalDue)}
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
              <p className="text-[11px] font-bold text-emerald-700 uppercase tracking-wider" title="Amount transferred to separate holding account">
                In Paid Account
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-emerald-700 mt-0.5">
                {formatRupee(holdingBalance)}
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
              <p className="text-[11px] font-bold text-slate-500 uppercase tracking-wider" title="Amount handed over (Ada)">
                Total Ada
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-slate-900 mt-0.5">
                {formatRupee(totalAda)}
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
              <p className="text-[11px] font-bold text-amber-800 uppercase tracking-wider" title="Remaining to transfer to Paid account">
                Outstanding
              </p>
              <h3 className="text-xl font-bold font-mono tabular-nums text-amber-900 mt-0.5">
                {formatRupee(outstanding)}
              </h3>
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <FileText className="w-4 h-4 text-orange-600" />
            <h2 className="text-sm font-bold text-slate-900">Generated {title} Due</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] font-bold uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Quotation</th>
                  <th className="px-4 py-3 text-right">% Paid</th>
                  <th className="px-4 py-3 text-right">Realized / Exp</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quotations.map((q) => (
                  <tr key={q.quotationId} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <div className="font-mono font-bold text-xs text-slate-900">
                        #{formatShortId(q.quotationId)}
                      </div>
                      <div className="text-xs text-slate-500 truncate max-w-[160px]" title={q.clientName}>
                        {q.clientName}
                      </div>
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-semibold text-slate-700">
                      {Math.round((q.amountPaid / (q.totalValue || 1)) * 100)}%
                    </td>
                    <td className="px-4 py-3 text-right">
                      <div className="font-mono font-bold text-slate-900">{formatRupee(q.dueAmount)}</div>
                      <div className="text-[11px] font-mono text-slate-400">
                        Exp: {formatRupee(q.expectedDueAmount)}
                      </div>
                    </td>
                  </tr>
                ))}
                {quotations.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-10 text-center text-slate-500 text-xs">
                      No realized profit recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <Wallet className="w-4 h-4 text-emerald-600" />
            <h2 className="text-sm font-bold text-slate-900">Paid Ledger</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] font-bold uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3">Notes</th>
                  <th className="px-4 py-3 text-right">Amount Paid</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {payments.map((p) => (
                  <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3 text-xs text-slate-700 font-mono whitespace-nowrap">
                      {new Date(p.date).toLocaleDateString("en-GB", {
                        day: "2-digit",
                        month: "short",
                        year: "numeric",
                      })}
                    </td>
                    <td className="px-4 py-3 text-xs text-slate-500">{p.notes || "—"}</td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-emerald-700">
                      {formatRupee(p.amount)}
                    </td>
                  </tr>
                ))}
                {payments.length === 0 && (
                  <tr>
                    <td colSpan={3} className="px-4 py-10 text-center text-slate-500 text-xs">
                      No transfers recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 flex items-center gap-2">
            <HeartHandshake className="w-4 h-4 text-orange-600" />
            <h2 className="text-sm font-bold text-slate-900">Ada Ledger</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead className="text-[11px] font-bold uppercase bg-slate-50 text-slate-500 border-b border-slate-200">
                <tr>
                  <th className="px-4 py-3">Date</th>
                  <th className="px-4 py-3 text-right">Amount Ada</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {adas.map((a) => (
                  <tr key={a.id} className="hover:bg-slate-50/80 transition-colors">
                    <td className="px-4 py-3">
                      <div className="text-xs font-mono text-slate-700">
                        {new Date(a.date).toLocaleDateString("en-GB", {
                          day: "2-digit",
                          month: "short",
                          year: "numeric",
                        })}
                      </div>
                      {a.notes && <div className="text-xs text-slate-500 mt-0.5">{a.notes}</div>}
                    </td>
                    <td className="px-4 py-3 text-right font-mono font-bold text-slate-900">
                      {formatRupee(a.amount)}
                    </td>
                  </tr>
                ))}
                {adas.length === 0 && (
                  <tr>
                    <td colSpan={2} className="px-4 py-10 text-center text-slate-500 text-xs">
                      No Ada recorded yet.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {isPaymentModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`Transfer ${title} to Paid Account`}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
          onClick={() => !isSubmitting && setIsPaymentModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">Transfer to Paid Account</h2>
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
                  Outstanding Due: <span className="font-mono font-semibold text-slate-800">{formatRupee(outstanding)}</span>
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
          aria-label={`Mark ${title} as Ada`}
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-[100] flex items-center justify-center p-4"
          onClick={() => !isSubmitting && setIsAdaModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl shadow-2xl w-full max-w-md overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between px-6 py-4 border-b border-slate-100 bg-slate-50">
              <h2 className="text-base font-bold text-slate-900">Mark as Ada</h2>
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
              <p className="text-xs text-slate-600">Hand over the collected amount.</p>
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
                  Holding Balance Available:{" "}
                  <span className="font-mono font-bold text-emerald-700">{formatRupee(holdingBalance)}</span>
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
