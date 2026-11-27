"use client"

import { useState, useRef, useEffect } from "react"
import { Copy, Check, Mail, Sparkles, Send, PartyPopper, Landmark, X, Loader2, CheckCircle2, AlertCircle, XCircle } from "lucide-react"
import { sendEmailAction } from "@/app/actions/email"
import { sileo } from "sileo"

type TemplateType = 'custom' | 'intro' | 'followup' | 'festive' | 'bank'

interface EmailTemplateBuilderProps {
  settings: any
  data?: any
}

export function EmailTemplateBuilder({ settings, data }: EmailTemplateBuilderProps) {
  const [selectedTemplate, setSelectedTemplate] = useState<TemplateType>('custom')
  const [copied, setCopied] = useState(false)
  const emailContainerRef = useRef<HTMLDivElement>(null)

  // Form State
  const [clientName, setClientName] = useState("")
  const [subject, setSubject] = useState("")
  const [customBody, setCustomBody] = useState("")
  const [festiveOccasion, setFestiveOccasion] = useState("Diwali")
  const [quotationId, setQuotationId] = useState("")

  // Send Modal State
  const [isSendModalOpen, setIsSendModalOpen] = useState(false)
  const [validEmails, setValidEmails] = useState<string[]>([])
  const [emailInput, setEmailInput] = useState("")
  const [isSending, setIsSending] = useState(false)
  const [sendResults, setSendResults] = useState<{email: string, status: 'success'|'failed', error?: string}[] | null>(null)

  useEffect(() => {
    if (data) {
      const defaultEmail = data.client?.email || data.supplier?.email || "";
      if (defaultEmail) {
        setValidEmails([defaultEmail]);
      }
    }
  }, [data]);

  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  const parseEmails = (input: string) => {
    const parts = input.split(/[\s,;]+/);
    const newValidEmails = [...validEmails];
    let hasChanges = false;

    parts.forEach(part => {
      const trimmed = part.trim();
      if (trimmed && emailRegex.test(trimmed)) {
        if (!newValidEmails.includes(trimmed)) {
          newValidEmails.push(trimmed);
          hasChanges = true;
        }
      }
    });

    if (hasChanges) {
      setValidEmails(newValidEmails);
    }
  };

  const handleEmailInputChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    setEmailInput(val);
    
    if (val.endsWith(' ') || val.endsWith(',') || val.endsWith(';')) {
      parseEmails(val);
      setEmailInput('');
    }
  };

  const handleEmailInputPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pastedText = e.clipboardData.getData('text');
    parseEmails(pastedText);
  };

  const removeEmail = (emailToRemove: string) => {
    setValidEmails(validEmails.filter(e => e !== emailToRemove));
  };

  const handleCopyEmail = async () => {
    if (!emailContainerRef.current) return;
    
    try {
      const htmlContent = emailContainerRef.current.innerHTML;
      
      const blobHtml = new Blob([htmlContent], { type: "text/html" });
      const blobText = new Blob([emailContainerRef.current.innerText], { type: "text/plain" });
      
      const data = [new ClipboardItem({
        "text/html": blobHtml,
        "text/plain": blobText,
      })];
      
      await navigator.clipboard.write(data);
      setCopied(true);
      sileo.success({ title: "Copied to Clipboard", description: "Formatted email HTML copied. Paste directly into Gmail or Outlook." });
      setTimeout(() => setCopied(false), 2000);
    } catch (err) {
      console.error("Failed to copy email", err);
      sileo.error({ title: "Copy Failed", description: "Failed to copy email template to clipboard." });
    }
  }

  const handleSendEmail = async () => {
    if (!emailContainerRef.current) return;
    
    let finalEmails = [...validEmails];
    if (emailInput.trim() && emailRegex.test(emailInput.trim())) {
      if (!finalEmails.includes(emailInput.trim())) finalEmails.push(emailInput.trim());
    }

    if (finalEmails.length === 0) {
      sileo.warning({ title: "Missing Recipient", description: "Please enter at least one valid recipient email address." });
      return;
    }

    setValidEmails(finalEmails);
    setEmailInput('');
    setIsSending(true);
    setSendResults(null);
    try {
      const htmlContent = emailContainerRef.current.innerHTML;
      
      let finalSubject = subject;
      if (!finalSubject) {
        if (selectedTemplate === 'intro') finalSubject = `Introduction: ${settings?.companyName || "Radiant Industrial"}`;
        if (selectedTemplate === 'followup') finalSubject = `Following up on Quotation ${quotationId}`;
        if (selectedTemplate === 'festive') finalSubject = `Happy ${festiveOccasion}!`;
        if (selectedTemplate === 'bank') finalSubject = `Banking Details - ${settings?.companyName}`;
      }

      const result = await sendEmailAction({
        to: finalEmails,
        subject: finalSubject,
        html: htmlContent
      });

      if (result.error && !result.results) {
        sileo.error({ title: "Send Failed", description: result.error });
      } else if (result.results) {
        setSendResults(result.results as any);
        const sentCount = result.results.filter((r: any) => r.status === 'success').length;
        if (sentCount > 0) {
          sileo.success({ title: "Email Dispatched", description: `Sent to ${sentCount} of ${result.results.length} recipients.` });
        }
      }
    } catch (err) {
      console.error("Failed to send email", err);
      sileo.error({ title: "Network Error", description: "Failed to send email due to a network error." });
    } finally {
      setIsSending(false);
    }
  }

  useEffect(() => {
    if (!isSendModalOpen || isSending) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setIsSendModalOpen(false)
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isSendModalOpen, isSending])

  const templates = [
    { id: 'custom', label: 'Custom Message', icon: Mail, description: 'A blank canvas with your company header and footer.' },
    { id: 'intro', label: 'Company Introduction', icon: Sparkles, description: 'Standard intro reaching out to new leads.' },
    { id: 'followup', label: 'Quotation Follow-up', icon: Send, description: 'Polite nudge regarding a sent quotation.' },
    { id: 'festive', label: 'Festive Greeting', icon: PartyPopper, description: 'Holiday wishes (Diwali, New Year, etc.).' },
    { id: 'bank', label: 'Banking Details', icon: Landmark, description: 'Share your account details for payments.' },
  ] as const

  const inputClass =
    "w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-500/20 transition-colors"

  return (
    <>
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 min-h-[540px] lg:h-[calc(100dvh-13rem)]">
        {/* LEFT PANEL: Builder Controls */}
        <div className="bg-white border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col h-full rounded-2xl">
          <h2 className="text-lg font-bold text-slate-900 mb-4 font-heading">Template Builder</h2>

          <div className="space-y-5 flex-1 overflow-y-auto custom-scrollbar pr-1">
            {/* Template Selection */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {templates.map(t => (
                <button
                  key={t.id}
                  type="button"
                  onClick={() => setSelectedTemplate(t.id as TemplateType)}
                  className={`p-3.5 rounded-xl text-left transition-colors border cursor-pointer btn-press ${
                    selectedTemplate === t.id
                      ? 'bg-orange-50 border-orange-500 text-slate-900 ring-2 ring-orange-500/15'
                      : 'bg-slate-50/70 border-slate-200 text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    <t.icon className={`w-4 h-4 ${selectedTemplate === t.id ? 'text-orange-600' : 'text-slate-400'}`} />
                    <span className="font-semibold text-sm text-slate-900">{t.label}</span>
                  </div>
                  <p className="text-xs text-slate-500 leading-relaxed">{t.description}</p>
                </button>
              ))}
            </div>

            <hr className="border-slate-200" />

            {/* Form Inputs */}
            <div className="space-y-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Client Name</label>
                <input
                  type="text"
                  value={clientName}
                  onChange={(e) => setClientName(e.target.value)}
                  placeholder="e.g. Acme Engineering Pvt Ltd"
                  className={inputClass}
                />
              </div>

              {selectedTemplate === 'festive' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Occasion</label>
                  <input
                    type="text"
                    value={festiveOccasion}
                    onChange={(e) => setFestiveOccasion(e.target.value)}
                    placeholder="e.g. Diwali, New Year, Eid"
                    className={inputClass}
                  />
                </div>
              )}

              {selectedTemplate === 'followup' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Quotation / PR No.</label>
                  <input
                    type="text"
                    value={quotationId}
                    onChange={(e) => setQuotationId(e.target.value)}
                    placeholder="e.g. QT-10293 or PR-491"
                    className={inputClass}
                  />
                </div>
              )}

              {selectedTemplate === 'custom' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">Subject (Optional)</label>
                  <input
                    type="text"
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    placeholder="Email subject..."
                    className={inputClass}
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">
                  {selectedTemplate === 'custom' ? 'Message Body' : 'Additional Notes (Optional)'}
                </label>
                <textarea
                  value={customBody}
                  onChange={(e) => setCustomBody(e.target.value)}
                  placeholder="Type your message here..."
                  rows={5}
                  className={`${inputClass} resize-none`}
                />
              </div>
            </div>
          </div>

          <div className="pt-5 mt-4 border-t border-slate-200 grid grid-cols-2 gap-3">
            <button
              type="button"
              onClick={handleCopyEmail}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-2xs btn-press"
            >
              {copied ? <Check className="w-4 h-4 text-emerald-600" /> : <Copy className="w-4 h-4 text-slate-500" />}
              <span>{copied ? "Copied!" : "Copy HTML"}</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setIsSendModalOpen(true)
                setSendResults(null)
              }}
              className="flex items-center justify-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-xs btn-press"
            >
              <Send className="w-4 h-4 text-white" />
              <span className="text-white">Send Directly</span>
            </button>
          </div>
        </div>

        {/* RIGHT PANEL: Live Preview */}
        <div className="bg-white border border-slate-200 shadow-xs p-5 sm:p-6 flex flex-col h-full rounded-2xl overflow-hidden relative">
          <h2 className="text-lg font-bold text-slate-900 mb-4 font-heading shrink-0">Live Preview</h2>

          <div className="flex-1 bg-slate-50 border border-slate-200 rounded-xl overflow-y-auto custom-scrollbar p-5 sm:p-8 text-slate-900">
            {/* This ref holds the HTML we actually copy */}
            <div ref={emailContainerRef} style={{ color: "#1f2937", width: "100%", maxWidth: "600px", margin: "0 auto", boxSizing: "border-box", fontSize: "14px", lineHeight: "1.6", fontFamily: "Arial, sans-serif" }}>
              
              {/* Header */}
              <table width="100%" border={0} cellPadding={0} cellSpacing={0} style={{ borderBottom: "2px solid #f3f4f6", paddingBottom: "16px", marginBottom: "24px" }}>
                <tbody>
                  <tr>
                    <td valign="middle" align="center">
                      {settings?.logoUrl ? (
                        <img src={settings.logoUrl} alt={settings.companyName} style={{ maxHeight: "60px" }} />
                      ) : (
                        <h1 style={{ margin: "0", fontSize: "24px", fontWeight: "700", color: "#111827" }}>{settings?.companyName || "Company Name"}</h1>
                      )}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Banner (For Festive only) */}
              {selectedTemplate === 'festive' && (
                <table width="100%" border={0} cellPadding={0} cellSpacing={0} style={{ marginBottom: "24px" }}>
                  <tbody>
                    <tr>
                      <td align="center" style={{ backgroundColor: "#fff7ed", padding: "30px", borderRadius: "8px", border: "1px solid #ffedd5" }}>
                        <h2 style={{ margin: "0 0 10px 0", color: "#ea580c", fontSize: "28px", fontWeight: "800", textTransform: "uppercase", letterSpacing: "2px" }}>Happy {festiveOccasion || "Holidays"}!</h2>
                        <p style={{ margin: "0", color: "#9a3412", fontSize: "16px" }}>Wishing you joy and prosperity from our entire team.</p>
                      </td>
                    </tr>
                  </tbody>
                </table>
              )}

              {/* Greeting */}
              <p style={{ margin: "0 0 16px 0", fontSize: "15px" }}>
                Dear {clientName || "[Client Name]"},
              </p>

              {/* Custom Subject (if custom) */}
              {selectedTemplate === 'custom' && subject && (
                <h3 style={{ margin: "0 0 16px 0", fontSize: "18px", color: "#111827" }}>{subject}</h3>
              )}

              {/* Intro Template Body */}
              {selectedTemplate === 'intro' && (
                <div style={{ marginBottom: "20px" }}>
                  <p style={{ margin: "0 0 12px 0" }}>We would like to take this opportunity to introduce <strong>{settings?.companyName || "our company"}</strong>. We are a premier supplier and distributor specializing in high-quality industrial and marine products.</p>
                  <p style={{ margin: "0 0 12px 0" }}>Our product range includes valves, pipes, fittings, flanges, and various hardware tools sourced from trusted manufacturers. We pride ourselves on delivering competitive pricing without compromising on quality or delivery timelines.</p>
                  <p style={{ margin: "0 0 12px 0" }}>We would love to discuss how we can support your upcoming projects and supply chain needs. Please find our comprehensive product catalog attached for your reference.</p>
                </div>
              )}

              {/* Follow-up Template Body */}
              {selectedTemplate === 'followup' && (
                <div style={{ marginBottom: "20px" }}>
                  <p style={{ margin: "0 0 12px 0" }}>I hope this email finds you well.</p>
                  <p style={{ margin: "0 0 12px 0" }}>I am writing to follow up on the quotation {quotationId ? `(Ref: ${quotationId}) ` : ''}we submitted recently. We wanted to check if you had the opportunity to review our proposal and if you require any further clarifications or technical details regarding the offered products.</p>
                  <p style={{ margin: "0 0 12px 0" }}>Please let us know if we can assist you further to help finalize your requirements.</p>
                </div>
              )}

              {/* Banking Details Template Body */}
              {selectedTemplate === 'bank' && (
                <div style={{ marginBottom: "20px" }}>
                  <p style={{ margin: "0 0 12px 0" }}>As requested, please find our banking details below for processing the payment.</p>
                  <table width="100%" border={0} cellPadding={12} cellSpacing={0} style={{ backgroundColor: "#f9fafb", border: "1px solid #e5e7eb", borderRadius: "6px", marginBottom: "16px" }}>
                    <tbody>
                      <tr>
                        <td width="30%" style={{ borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontSize: "13px" }}>Bank Name:</td>
                        <td style={{ borderBottom: "1px solid #e5e7eb", fontWeight: "600", color: "#111827" }}>{settings?.bankName || "-"}</td>
                      </tr>
                      <tr>
                        <td width="30%" style={{ borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontSize: "13px" }}>Account Name:</td>
                        <td style={{ borderBottom: "1px solid #e5e7eb", fontWeight: "600", color: "#111827" }}>{settings?.accountName || "-"}</td>
                      </tr>
                      <tr>
                        <td width="30%" style={{ borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontSize: "13px" }}>Account Number:</td>
                        <td style={{ borderBottom: "1px solid #e5e7eb", fontWeight: "600", color: "#111827" }}>{settings?.accountNumber || "-"}</td>
                      </tr>
                      <tr>
                        <td width="30%" style={{ borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontSize: "13px" }}>IFSC Code:</td>
                        <td style={{ borderBottom: "1px solid #e5e7eb", fontWeight: "600", color: "#111827" }}>{settings?.ifscCode || "-"}</td>
                      </tr>
                      {settings?.swiftCode && (
                        <tr>
                          <td width="30%" style={{ borderBottom: "1px solid #e5e7eb", color: "#6b7280", fontSize: "13px" }}>SWIFT Code:</td>
                          <td style={{ borderBottom: "1px solid #e5e7eb", fontWeight: "600", color: "#111827" }}>{settings?.swiftCode}</td>
                        </tr>
                      )}
                      {settings?.bankAddress && (
                        <tr>
                          <td width="30%" style={{ color: "#6b7280", fontSize: "13px" }}>Branch / Address:</td>
                          <td style={{ fontWeight: "600", color: "#111827" }}>{settings?.bankAddress}</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                  <p style={{ margin: "0 0 12px 0" }}>Please let us know once the transfer is completed so we can proceed accordingly.</p>
                </div>
              )}

              {/* Custom Body Text (Common for all) */}
              {customBody && (
                <div style={{ marginBottom: "24px", whiteSpace: "pre-wrap" }}>
                  {customBody}
                </div>
              )}

              {/* Sign off */}
              <p style={{ margin: "0 0 24px 0" }}>
                {selectedTemplate === 'festive' ? 'Warm regards,' : 'Best regards,'}
              </p>

              {/* Footer Signature */}
              <table width="100%" border={0} cellPadding={0} cellSpacing={0} style={{ borderTop: "2px solid #f3f4f6", paddingTop: "20px", marginTop: "24px" }}>
                <tbody>
                  <tr>
                    <td valign="top" style={{ paddingRight: "16px", width: "80px" }}>
                       {settings?.logoUrl && (
                          <img src={settings.logoUrl} alt="Logo" style={{ width: "80px", height: "auto" }} />
                       )}
                    </td>
                    <td valign="top" style={{ borderLeft: "2px solid #ea580c", paddingLeft: "16px" }}>
                      <p style={{ margin: "0 0 4px 0", fontWeight: "700", color: "#111827", fontSize: "16px" }}>{settings?.companyName || "Radiant Industrial Co."}</p>
                      {settings?.phone && <p style={{ margin: "0 0 2px 0", color: "#4b5563", fontSize: "13px" }}>📞 {settings.phone}</p>}
                      {settings?.email && <p style={{ margin: "0 0 2px 0", color: "#4b5563", fontSize: "13px" }}>✉️ {settings.email}</p>}
                      {settings?.address && <p style={{ margin: "0 0 0 0", color: "#4b5563", fontSize: "13px" }}>🏢 {settings.address}</p>}
                    </td>
                  </tr>
                </tbody>
              </table>

              {/* Terms and Conditions / Additional Footer */}
              {settings?.bottomDetails && (
                <div 
                  style={{ marginTop: "24px", paddingTop: "20px", borderTop: "1px solid #e5e7eb", fontSize: "12px", color: "#6b7280", lineHeight: "1.6" }}
                  dangerouslySetInnerHTML={{ __html: settings.bottomDetails }}
                />
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Send Email Modal */}
      {isSendModalOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Send Email Directly"
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4"
          onClick={() => !isSending && setIsSendModalOpen(false)}
        >
          <div
            className="bg-white border border-slate-200 rounded-2xl w-full max-w-2xl p-6 shadow-2xl relative max-h-[90dvh] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {!isSending && (
              <button
                type="button"
                aria-label="Close send email dialog"
                onClick={() => setIsSendModalOpen(false)}
                className="absolute top-4 right-4 p-1.5 text-slate-400 hover:text-slate-700 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            )}

            <h3 className="text-lg font-bold text-slate-900 mb-1 font-heading">
              {sendResults ? 'Sending Complete' : isSending ? 'Sending Emails...' : 'Send Email Directly'}
            </h3>

            {!sendResults && !isSending && (
              <p className="text-slate-500 text-xs mb-5">
                Paste or type recipient email addresses. Press Enter, Space, or Comma to add recipients.
              </p>
            )}

            <div className="flex-1 overflow-y-auto custom-scrollbar pr-1 space-y-5">
              {!sendResults && !isSending ? (
                <div className="space-y-4">
                  <div>
                    <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1.5">To</label>
                    <div
                      className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 flex flex-wrap gap-2 items-start min-h-[100px] focus-within:border-orange-500 focus-within:bg-white focus-within:ring-2 focus-within:ring-orange-500/20 transition-colors cursor-text"
                      onClick={() => document.getElementById('email-input')?.focus()}
                    >
                      {validEmails.map(email => (
                        <div key={email} className="flex items-center gap-1.5 bg-orange-50 border border-orange-200 text-orange-700 px-2.5 py-1 rounded-lg text-xs font-semibold">
                          <span>{email}</span>
                          <button
                            type="button"
                            aria-label={`Remove ${email}`}
                            onClick={(e) => { e.stopPropagation(); removeEmail(email); }}
                            className="hover:text-orange-950 transition-colors cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ))}

                      <input
                        id="email-input"
                        type="text"
                        value={emailInput}
                        onChange={handleEmailInputChange}
                        onPaste={handleEmailInputPaste}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter') {
                            e.preventDefault();
                            if (emailInput.trim()) {
                              parseEmails(emailInput);
                              setEmailInput('');
                            }
                          } else if (e.key === 'Backspace' && !emailInput && validEmails.length > 0) {
                            const newEmails = [...validEmails];
                            newEmails.pop();
                            setValidEmails(newEmails);
                          }
                        }}
                        placeholder={validEmails.length === 0 ? "client@example.com, other@company.com" : ""}
                        className="flex-1 bg-transparent border-none outline-none text-slate-900 placeholder:text-slate-400 min-w-[200px] py-1 text-sm"
                        autoFocus
                      />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-5 py-2">
                  <div className="grid grid-cols-3 gap-3">
                    <div className="bg-slate-50 border border-slate-200 rounded-xl p-4 text-center">
                      <div className="text-2xl font-black font-mono text-slate-900">{validEmails.length + (emailInput.trim() && emailRegex.test(emailInput.trim()) && !validEmails.includes(emailInput.trim()) ? 1 : 0)}</div>
                      <div className="text-[11px] text-slate-500 font-bold uppercase tracking-wider mt-1">Total</div>
                    </div>
                    <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-4 text-center">
                      <div className="text-2xl font-black font-mono text-emerald-700">
                        {sendResults ? sendResults.filter(r => r.status === 'success').length : (isSending ? '-' : '0')}
                      </div>
                      <div className="text-[11px] text-emerald-700 font-bold uppercase tracking-wider mt-1">Sent</div>
                    </div>
                    <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 text-center">
                      <div className="text-2xl font-black font-mono text-rose-700">
                        {sendResults ? sendResults.filter(r => r.status === 'failed').length : (isSending ? '-' : '0')}
                      </div>
                      <div className="text-[11px] text-rose-700 font-bold uppercase tracking-wider mt-1">Failed</div>
                    </div>
                  </div>

                  {isSending && !sendResults && (
                    <div className="flex flex-col items-center justify-center py-6 space-y-3">
                      <Loader2 className="w-10 h-10 text-orange-600 animate-spin" />
                      <p className="text-slate-600 text-sm font-medium">Dispatching emails, please keep this window open...</p>
                    </div>
                  )}

                  {sendResults && (
                    <div className="mt-4">
                      <h4 className="text-xs font-bold uppercase tracking-wider text-slate-600 mb-2">Delivery Log</h4>
                      <div className="border border-slate-200 rounded-xl overflow-hidden">
                        <table className="w-full text-left text-xs">
                          <thead className="bg-slate-50 border-b border-slate-200 text-slate-500 uppercase">
                            <tr>
                              <th className="px-4 py-2.5 font-semibold">Email</th>
                              <th className="px-4 py-2.5 font-semibold">Status</th>
                              <th className="px-4 py-2.5 font-semibold">Details</th>
                            </tr>
                          </thead>
                          <tbody className="divide-y divide-slate-100 bg-white">
                            {sendResults.map((result, idx) => (
                              <tr key={idx} className="hover:bg-slate-50/70 transition-colors">
                                <td className="px-4 py-2.5 text-slate-900 font-medium">{result.email}</td>
                                <td className="px-4 py-2.5">
                                  {result.status === 'success' ? (
                                    <span className="inline-flex items-center gap-1 text-emerald-700 text-xs font-bold">
                                      <CheckCircle2 className="w-3.5 h-3.5" /> Sent
                                    </span>
                                  ) : (
                                    <span className="inline-flex items-center gap-1 text-rose-700 text-xs font-bold">
                                      <XCircle className="w-3.5 h-3.5" /> Failed
                                    </span>
                                  )}
                                </td>
                                <td className="px-4 py-2.5 text-slate-500 font-mono [overflow-wrap:anywhere] max-w-[200px]">
                                  {result.error || 'Delivered'}
                                </td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div className="mt-5 pt-4 border-t border-slate-200">
              {!sendResults && !isSending ? (
                <button
                  type="button"
                  onClick={handleSendEmail}
                  className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer shadow-xs btn-press"
                >
                  <Send className="w-4 h-4 text-white" />
                  <span className="text-white">Send Emails</span>
                </button>
              ) : sendResults ? (
                <button
                  type="button"
                  onClick={() => setIsSendModalOpen(false)}
                  className="w-full flex items-center justify-center gap-2 px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold rounded-xl transition-colors cursor-pointer btn-press"
                >
                  <span className="text-white">Done</span>
                </button>
              ) : null}
            </div>
          </div>
        </div>
      )}
    </>
  )
}
