"use client"

import {
  Printer,
  Copy,
  Check,
  Edit,
  Trash2,
  Send,
  X,
  Loader2,
  CheckCircle2,
  XCircle,
  Link2,
  Share2,
  Ban,
} from "lucide-react"
import { useState, useRef, useEffect } from "react"
import { useRouter, useSearchParams } from "next/navigation"
import { deleteProformaInvoices, updateProformaStatus } from "@/app/actions/proforma"
import { sendEmailAction } from "@/app/actions/email"
import { formatRupee, formatShortId } from "@/lib/utils"
import { sileo } from "sileo"
import {
  DocumentPrintPortal,
  CorporateDocumentTemplate,
  buildSmartPdfFilename,
  triggerPrintWithFilename,
} from "./DocumentTemplate"
import { ConfirmDeleteModal } from "./ConfirmDeleteModal"

export function ProformaActions({
  proforma,
  settings,
}: {
  proforma: any
  settings: any
}) {
  const router = useRouter()
  const searchParams = useSearchParams()
  const emailTableRef = useRef<HTMLDivElement>(null)
  const autoPrintedRef = useRef(false)

  const [copied, setCopied] = useState(false)
  const [copiedLink, setCopiedLink] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [isUpdating, setIsUpdating] = useState(false)
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false)

  const [isSendModalOpen, setIsSendModalOpen] = useState(false)
  const [validEmails, setValidEmails] = useState<string[]>([])
  const [emailInput, setEmailInput] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [sendResults, setSendResults] = useState<
    { email: string; status: "success" | "failed"; error?: string }[] | null
  >(null)

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/
  const piDisplayNo = proforma.piNumber || formatShortId(proforma.id)
  const grandTotalPaise = (proforma.totalAmount || 0) + (proforma.totalGst || 0)

  const pdfFilename = buildSmartPdfFilename({
    docType: "ProformaInvoice",
    docNumber: piDisplayNo,
    partyName: proforma.client?.name,
    referenceNo: proforma.clientPoRef || (proforma.quotationId ? formatShortId(proforma.quotationId) : undefined),
    date: proforma.issueDate || proforma.createdAt,
  })

  useEffect(() => {
    if (searchParams.get("print") === "1" && !autoPrintedRef.current) {
      autoPrintedRef.current = true
      const timer = setTimeout(() => {
        triggerPrintWithFilename(pdfFilename, `Proforma Invoice ${piDisplayNo}`)
      }, 250)
      return () => clearTimeout(timer)
    }
  }, [searchParams, pdfFilename, piDisplayNo])

  useEffect(() => {
    if (!isSendModalOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && !isSending) setIsSendModalOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isSendModalOpen, isSending])

  const getPublicShareUrl = () => {
    if (typeof window === "undefined" || !proforma.publicToken) return ""
    return `${window.location.origin}/proforma-share/${proforma.publicToken}`
  }

  const handlePrint = () => {
    triggerPrintWithFilename(pdfFilename, `Proforma Invoice ${piDisplayNo}`)
  }

  const handleCopyShareLink = async () => {
    const shareUrl = getPublicShareUrl()
    if (!shareUrl) return
    try {
      await navigator.clipboard.writeText(shareUrl)
      setCopiedLink(true)
      sileo.success({
        title: "Proforma Share Link Copied",
        description: "Client can view & download/save the PDF directly from this link without login.",
      })
      setTimeout(() => setCopiedLink(false), 2000)
    } catch {
      sileo.error({
        title: "Copy Failed",
        description: "Could not copy share link to clipboard.",
      })
    }
  }

  const handleSharePdfAndLink = async () => {
    const shareUrl = getPublicShareUrl()
    const summaryText = `Proforma Invoice ${piDisplayNo} from ${
      settings?.companyName || "Radiant Industrial Company"
    }\nAmount: ${formatRupee(grandTotalPaise)} (Incl. GST)\nPayment Terms: ${
      proforma.paymentTerms
    }${shareUrl ? `\nView / Download PDF: ${shareUrl}` : ""}`

    if (typeof navigator !== "undefined" && navigator.share) {
      try {
        await navigator.share({
          title: `Proforma Invoice ${piDisplayNo}`,
          text: summaryText,
          url: shareUrl || undefined,
        })
        return
      } catch (err: any) {
        if (err?.name === "AbortError") return
      }
    }

    if (shareUrl) {
      const waUrl = `https://wa.me/?text=${encodeURIComponent(summaryText)}`
      window.open(waUrl, "_blank", "noopener,noreferrer")
    } else {
      handleCopyEmail()
    }
  }

  const handleCopyEmail = async () => {
    if (!emailTableRef.current) return
    const htmlStr = emailTableRef.current.innerHTML

    try {
      const blobHtml = new Blob([htmlStr], { type: "text/html" })
      const blobText = new Blob([emailTableRef.current.innerText], { type: "text/plain" })
      await navigator.clipboard.write([
        new ClipboardItem({
          "text/html": blobHtml,
          "text/plain": blobText,
        }),
      ])
      setCopied(true)
      sileo.success({
        title: "Proforma Copied for Email",
        description: `Formatted HTML Proforma Invoice ${piDisplayNo} is ready to paste.`,
      })
      setTimeout(() => setCopied(false), 2000)
    } catch {
      sileo.error({
        title: "Clipboard Copy Failed",
        description: "Browser blocked clipboard access. Use Print / Save PDF or Copy Link.",
      })
    }
  }

  const parseEmails = (input: string) => {
    const parts = input.split(/[\s,;]+/)
    const next = [...validEmails]
    let changed = false
    parts.forEach((p) => {
      const t = p.trim()
      if (t && emailRegex.test(t) && !next.includes(t)) {
        next.push(t)
        changed = true
      }
    })
    if (changed) setValidEmails(next)
  }

  const handleEmailInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value
    setEmailInput(val)
    if (val.endsWith(" ") || val.endsWith(",") || val.endsWith(";")) {
      parseEmails(val)
      setEmailInput("")
    }
  }

  const handleSendEmail = async () => {
    if (!emailTableRef.current) return
    const finalEmails = [...validEmails]
    if (emailInput.trim() && emailRegex.test(emailInput.trim()) && !finalEmails.includes(emailInput.trim())) {
      finalEmails.push(emailInput.trim())
    }
    if (finalEmails.length === 0) {
      sileo.warning({
        title: "No Recipient Emails",
        description: "Please enter at least one valid client email address.",
      })
      return
    }

    setValidEmails(finalEmails)
    setEmailInput("")
    setIsSending(true)
    setSendResults(null)
    try {
      const shareUrl = getPublicShareUrl()
      const linkFooter = shareUrl
        ? `<div style="margin-top:16px;padding:12px 16px;background:#fff7ed;border:1px solid #fed7aa;border-radius:8px;font-family:sans-serif;font-size:13px;"><strong>Direct PDF / Online View:</strong> <a href="${shareUrl}" style="color:#c2410c;font-weight:700;">Open &amp; Download Proforma Invoice ${piDisplayNo} PDF</a></div>`
        : ""

      const result = await sendEmailAction({
        to: finalEmails,
        subject: `Proforma Invoice ${piDisplayNo} from ${
          settings?.companyName || "Radiant Industrial Company"
        }`,
        html: `${emailTableRef.current.innerHTML}${linkFooter}`,
      })

      if (result.error && !result.results) {
        sileo.error({ title: "Email Failed", description: result.error })
      } else if (result.results) {
        setSendResults(result.results as any)
        const sentCount = (result.results as any[]).filter((r) => r.status === "success").length
        sileo.success({
          title: "Proforma Sent",
          description: `Sent ${piDisplayNo} to ${sentCount} recipient(s).`,
        })
      }
    } catch {
      sileo.error({ title: "Network Error", description: "Failed to dispatch email." })
    } finally {
      setIsSending(false)
    }
  }

  const handleStatusChange = async (nextStatus: string) => {
    setIsUpdating(true)
    try {
      const res = await updateProformaStatus(proforma.id, nextStatus)
      if (res.error) {
        sileo.error({ title: "Status Update Failed", description: res.error })
      } else {
        sileo.success({
          title: `Marked as ${nextStatus}`,
          description: `Proforma ${piDisplayNo} updated.`,
        })
        router.refresh()
      }
    } finally {
      setIsUpdating(false)
    }
  }

  const handleDelete = async () => {
    setIsDeleting(true)
    try {
      const res = await deleteProformaInvoices([proforma.id])
      if (res.success) {
        sileo.success({
          title: "Proforma Deleted",
          description: `${piDisplayNo} removed.`,
        })
        setIsDeleteModalOpen(false)
        router.push("/proforma-invoices")
        router.refresh()
      } else {
        sileo.error({ title: "Delete Failed", description: res.error || "Could not delete Proforma." })
      }
    } finally {
      setIsDeleting(false)
    }
  }

  return (
    <>
      <ConfirmDeleteModal
        isOpen={isDeleteModalOpen}
        onClose={() => !isDeleting && setIsDeleteModalOpen(false)}
        onConfirm={handleDelete}
        isDeleting={isDeleting}
        title={`Delete Proforma Invoice ${piDisplayNo}?`}
        description="Are you sure you want to delete this Proforma Invoice? Its share link will stop working immediately."
      />

      <div className="flex flex-wrap items-center gap-2 print:hidden">
        {proforma.status !== "PAID" && proforma.status !== "CANCELLED" && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => handleStatusChange("PAID")}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer disabled:opacity-50"
          >
            <CheckCircle2 className="w-4 h-4 text-white" />
            <span className="text-white">Mark Paid</span>
          </button>
        )}

        {proforma.status === "DRAFT" && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => handleStatusChange("ISSUED")}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-50 hover:bg-blue-100 text-blue-700 border border-blue-200 text-xs font-semibold rounded-lg transition-colors cursor-pointer disabled:opacity-50"
          >
            <Check className="w-4 h-4" />
            <span>Mark Issued</span>
          </button>
        )}

        {proforma.status !== "CANCELLED" && (
          <button
            type="button"
            disabled={isUpdating}
            onClick={() => handleStatusChange("CANCELLED")}
            className="flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-rose-50 text-rose-600 border border-rose-200 text-xs font-medium rounded-lg transition-colors cursor-pointer disabled:opacity-50"
            title="Cancel Proforma Invoice"
          >
            <Ban className="w-3.5 h-3.5" />
            <span>Cancel</span>
          </button>
        )}

        {proforma.publicToken && (
          <button
            type="button"
            onClick={handleCopyShareLink}
            className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
          >
            {copiedLink ? (
              <Check className="w-4 h-4 text-emerald-600" />
            ) : (
              <Link2 className="w-4 h-4 text-orange-600" />
            )}
            <span>{copiedLink ? "Share Link Copied!" : "Copy Share Link"}</span>
          </button>
        )}

        <button
          type="button"
          onClick={handleSharePdfAndLink}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
        >
          <Share2 className="w-4 h-4 text-emerald-700" />
          <span>Share PDF / WhatsApp</span>
        </button>

        <button
          type="button"
          onClick={handleCopyEmail}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors border border-slate-200 shadow-xs cursor-pointer"
        >
          {copied ? (
            <Check className="w-4 h-4 text-emerald-600" />
          ) : (
            <Copy className="w-4 h-4 text-slate-500" />
          )}
          <span>{copied ? "Copied!" : "Copy HTML"}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsSendModalOpen(true)
            setSendResults(null)
            if (proforma.client?.email) {
              setValidEmails([proforma.client.email])
            }
          }}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors cursor-pointer"
        >
          <Send className="w-3.5 h-3.5 text-white" />
          <span className="text-white">Email Client</span>
        </button>

        <button
          type="button"
          onClick={() => router.push(`/proforma-invoices/${proforma.id}/edit`)}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg transition-colors border border-slate-200 shadow-xs cursor-pointer"
        >
          <Edit className="w-4 h-4 text-slate-600" />
          <span>Edit</span>
        </button>

        <button
          type="button"
          onClick={() => setIsDeleteModalOpen(true)}
          disabled={isDeleting}
          className="flex items-center gap-1.5 px-3.5 py-2 bg-white hover:bg-rose-50 disabled:opacity-50 text-rose-600 text-xs font-medium rounded-lg transition-colors border border-rose-200 shadow-xs cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Delete</span>
        </button>

        <button
          type="button"
          onClick={handlePrint}
          title={`Auto-filename: ${pdfFilename}.pdf`}
          className="flex items-center gap-1.5 px-4 py-2 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-lg shadow-sm btn-press transition-colors cursor-pointer"
        >
          <Printer className="w-4 h-4 text-white" />
          <span className="text-white">Print / Save PDF</span>
        </button>
      </div>

      <DocumentPrintPortal filename={pdfFilename}>
        <CorporateDocumentTemplate
          ref={emailTableRef}
          docType="PROFORMA INVOICE"
          docNumber={piDisplayNo}
          date={proforma.issueDate || proforma.createdAt}
          filename={pdfFilename}
          settings={settings}
          showBankDetails={true}
          paymentTerms={proforma.paymentTerms}
          metaRows={[
            ...(proforma.clientPoRef ? [{ label: "Client PR / PO Ref", value: proforma.clientPoRef }] : []),
            ...(proforma.quotationId ? [{ label: "Quotation Ref", value: formatShortId(proforma.quotationId) }] : []),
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
          ]}
          partyBox={{
            heading: "Bill To (Client)",
            name: proforma.client?.name || "Client",
            address: proforma.client?.address,
            location: proforma.client?.location,
            gstNumber: proforma.client?.gstNumber,
            contact: proforma.client?.contact,
            email: proforma.client?.email,
          }}
          summaryBox={{
            heading: "Proforma Summary & Terms",
            rows: [
              { label: "Total Line Items", value: `${proforma.items.length} item(s)` },
              { label: "Currency", value: "INR (₹)" },
              { label: "Payment Terms", value: proforma.paymentTerms },
              ...(proforma.deliveryTerms
                ? [{ label: "Delivery Terms", value: proforma.deliveryTerms }]
                : []),
              { label: "Invoice Status", value: proforma.status },
            ],
          }}
          columns={[
            { label: "#", width: "6%", align: "center" },
            { label: "Material Code", width: "16%", align: "left" },
            { label: "Description & Specification", width: "36%", align: "left" },
            { label: "Qty / UOM", width: "10%", align: "center" },
            { label: "GST", width: "7%", align: "center" },
            { label: "Unit Rate", width: "12%", align: "right" },
            { label: "Amount", width: "13%", align: "right" },
          ]}
          rows={proforma.items.map((item: any, idx: number) => [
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
          ])}
          totals={{
            subtotal: proforma.totalAmount,
            totalGst: proforma.totalGst,
            grandTotal: grandTotalPaise,
          }}
          notesBox={
            proforma.notes
              ? {
                  heading: "Notes & Dispatch Instructions",
                  text: proforma.notes,
                }
              : null
          }
        />
      </DocumentPrintPortal>

      {isSendModalOpen && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-4 print:hidden"
          onClick={() => !isSending && setIsSendModalOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Email Proforma Invoice"
            className="bg-white border border-slate-200 rounded-xl w-full max-w-xl p-6 shadow-xl relative max-h-[90vh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {!isSending && (
              <button
                type="button"
                aria-label="Close modal"
                onClick={() => setIsSendModalOpen(false)}
                className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <h3 className="text-lg font-bold text-slate-900 mb-1">
              {sendResults
                ? "Email Delivery Summary"
                : isSending
                ? "Sending Proforma Invoice..."
                : `Email Proforma ${piDisplayNo}`}
            </h3>

            {!sendResults && !isSending && (
              <p className="text-slate-500 text-sm mb-5">
                Enter client email addresses below. A direct link to download the Proforma PDF is
                automatically included alongside the formatted invoice.
              </p>
            )}

            <div className="flex-1 overflow-y-auto pr-1 space-y-5">
              {!sendResults && !isSending ? (
                <div>
                  <label className="block text-xs font-semibold text-slate-600 uppercase tracking-wider mb-2">
                    Recipients
                  </label>
                  <div
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-2.5 flex flex-wrap gap-2 items-start min-h-[90px] focus-within:border-orange-600 focus-within:bg-white transition-colors cursor-text"
                    onClick={() => document.getElementById("pi-email-input")?.focus()}
                  >
                    {validEmails.map((email) => (
                      <div
                        key={email}
                        className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 text-orange-700 px-2.5 py-1 rounded-md text-xs font-medium"
                      >
                        <span>{email}</span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation()
                            setValidEmails(validEmails.filter((v) => v !== email))
                          }}
                          className="hover:text-orange-900"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    ))}
                    <input
                      id="pi-email-input"
                      type="text"
                      value={emailInput}
                      onChange={handleEmailInputChange}
                      onPaste={(e) => {
                        e.preventDefault()
                        parseEmails(e.clipboardData.getData("text"))
                      }}
                      onKeyDown={(e) => {
                        if (e.key === "Enter") {
                          e.preventDefault()
                          if (emailInput.trim()) {
                            parseEmails(emailInput)
                            setEmailInput("")
                          }
                        }
                      }}
                      placeholder={validEmails.length === 0 ? "accounts@client.com" : ""}
                      className="flex-1 bg-transparent border-none outline-none text-slate-900 min-w-[180px] py-1 text-sm"
                      autoFocus
                    />
                  </div>
                </div>
              ) : (
                <div className="space-y-4 py-2">
                  {isSending && !sendResults && (
                    <div className="flex flex-col items-center justify-center py-6 space-y-3">
                      <Loader2 className="w-8 h-8 text-orange-600 animate-spin" />
                      <p className="text-slate-600 text-sm font-medium">
                        Dispatching Proforma Invoice email...
                      </p>
                    </div>
                  )}

                  {sendResults && (
                    <div className="border border-slate-200 rounded-lg overflow-hidden">
                      <table className="w-full text-left text-xs">
                        <thead className="bg-slate-50 border-b border-slate-200 text-slate-600">
                          <tr>
                            <th className="px-3 py-2.5 font-semibold">Recipient</th>
                            <th className="px-3 py-2.5 font-semibold">Status</th>
                            <th className="px-3 py-2.5 font-semibold">Details</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-200">
                          {sendResults.map((r, i) => (
                            <tr key={i}>
                              <td className="px-3 py-2.5 text-slate-900 font-medium">{r.email}</td>
                              <td className="px-3 py-2.5">
                                {r.status === "success" ? (
                                  <span className="inline-flex items-center gap-1 text-emerald-600 font-semibold">
                                    <CheckCircle2 className="w-3.5 h-3.5" /> Sent
                                  </span>
                                ) : (
                                  <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                                    <XCircle className="w-3.5 h-3.5" /> Failed
                                  </span>
                                )}
                              </td>
                              <td className="px-3 py-2.5 text-slate-500 font-mono">
                                {r.error || "Delivered"}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200 flex justify-end gap-2">
              {!sendResults && !isSending ? (
                <>
                  <button
                    type="button"
                    onClick={() => setIsSendModalOpen(false)}
                    className="px-4 py-2 text-xs font-medium text-slate-600 hover:text-slate-900"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    onClick={handleSendEmail}
                    className="flex items-center gap-1.5 px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white text-xs font-semibold rounded-lg shadow-xs transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-white" />
                    <span className="text-white">Send Proforma</span>
                  </button>
                </>
              ) : (
                !isSending && (
                  <button
                    type="button"
                    onClick={() => setIsSendModalOpen(false)}
                    className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold rounded-lg"
                  >
                    <span className="text-white">Done</span>
                  </button>
                )
              )}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
