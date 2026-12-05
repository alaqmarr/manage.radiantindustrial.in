"use client"

import { useState, useEffect } from "react"
import { useRouter, usePathname } from "next/navigation"
import {
  Search,
  Plus,
  User,
  FileText,
  PackagePlus,
  Users,
  Truck,
  ShoppingCart,
  ClipboardList,
  FileSpreadsheet,
  Award,
  Settings,
  LogOut,
  ChevronDown,
  Menu,
  Receipt,
} from "lucide-react"
import { signOut } from "next-auth/react"
import { MOBILE_NAV_OPEN_EVENT } from "./Sidebar"

const routeTitles: Record<string, { title: string; subtitle: string }> = {
  "/": { title: "Executive Overview", subtitle: "Real-time commercial & supply chain performance" },
  "/quotations": { title: "Client Quotations", subtitle: "Manage commercial offers, pricing margins & PO conversions" },
  "/proforma-invoices": { title: "Proforma Invoices", subtitle: "Issue GST proforma invoices with compulsory payment terms & shareable PDFs" },
  "/purchase-orders": { title: "Purchase Orders", subtitle: "Track vendor orders, fulfillment & quotation links" },
  "/rfq": { title: "Vendor RFQs", subtitle: "Request for Quotations & supplier inquiry management" },
  "/products": { title: "Product Catalog", subtitle: "Master inventory, cost prices, selling prices & price history" },
  "/clients": { title: "Client Directory", subtitle: "Customer organizations, contacts & tax identifiers" },
  "/suppliers": { title: "Supplier Directory", subtitle: "Approved vendors, contacts & procurement history" },
  "/deliveries": { title: "Deliveries (GRN)", subtitle: "Goods receipt notes & inward delivery tracking" },
  "/purchases": { title: "Purchases & Bills", subtitle: "Direct purchase records & vendor invoices" },
  "/cocs": { title: "Certificates of Conformance", subtitle: "Quality assurance & material conformance documents" },
  "/accounts": { title: "Accounts & Ledger", subtitle: "Financial transactions, balances & cashflow" },
  "/quotation-dues": { title: "Quotation Dues", subtitle: "Pending receivables & payment follow-ups" },
  "/obligations-overview": { title: "Religious Obligations", subtitle: "Khumus & Zakaat calculation and tracking" },
  "/khumus": { title: "Khumus Ledger", subtitle: "Annual Khumus obligations & distributions" },
  "/zakaat": { title: "Zakaat Ledger", subtitle: "Zakaat calculations & charitable records" },
  "/emails": { title: "Email Templates", subtitle: "Standardized templates for RFQs, Quotations & POs" },
  "/settings": { title: "System Settings", subtitle: "Application preferences & security configuration" },
}

export function TopBar() {
  const [isQuickAddOpen, setIsQuickAddOpen] = useState(false)
  const [isUserMenuOpen, setIsUserMenuOpen] = useState(false)
  const router = useRouter()
  const pathname = usePathname()

  useEffect(() => {
    if (!isQuickAddOpen && !isUserMenuOpen) return
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setIsQuickAddOpen(false)
        setIsUserMenuOpen(false)
      }
    }
    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isQuickAddOpen, isUserMenuOpen])

  const handleAction = (path: string) => {
    setIsQuickAddOpen(false)
    setIsUserMenuOpen(false)
    router.push(path)
  }

  const matchedKey =
    Object.keys(routeTitles)
      .filter((k) => k !== "/")
      .find((k) => pathname.startsWith(k)) || "/"
  const currentMeta = routeTitles[matchedKey] || routeTitles["/"]

  return (
    <header className="h-16 pt-safe border-b border-slate-200 bg-white/95 backdrop-blur-xs flex items-center justify-between gap-3 px-4 sm:px-6 lg:px-8 sticky top-0 z-30">
      {/* Left: Mobile Menu Trigger + Page Context Breadcrumb */}
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={() => window.dispatchEvent(new CustomEvent(MOBILE_NAV_OPEN_EVENT))}
          aria-label="Open navigation menu"
          className="md:hidden inline-flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg border border-slate-200 bg-slate-50 text-slate-700 hover:bg-slate-100 transition-colors shrink-0 cursor-pointer btn-press"
        >
          <Menu className="w-5 h-5" />
        </button>

        <div className="min-w-0">
          <div className="text-sm font-semibold text-slate-900 truncate">{currentMeta.title}</div>
          <div className="hidden sm:block text-xs text-slate-500 truncate">{currentMeta.subtitle}</div>
        </div>
      </div>

      {/* Right: Search + Quick Actions + User Menu */}
      <div className="flex items-center gap-2 sm:gap-3 shrink-0">
        {/* Global Command Search Trigger */}
        <button
          type="button"
          onClick={() => {
            document.dispatchEvent(new KeyboardEvent("keydown", { key: "k", metaKey: true }))
          }}
          aria-label="Quick search or jump (Command K)"
          className="flex items-center justify-center gap-2.5 text-slate-500 bg-slate-50 hover:bg-slate-100 hover:text-slate-800 transition-colors border border-slate-200 rounded-lg min-w-[40px] min-h-[40px] sm:min-h-[38px] px-2.5 sm:px-3 py-1.5 cursor-pointer select-none text-sm btn-press"
        >
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <span className="hidden md:inline text-xs font-medium text-slate-500">
            Quick search or jump...
          </span>
          <kbd className="hidden sm:inline-block bg-white px-1.5 py-0.5 rounded text-[11px] font-mono text-slate-500 border border-slate-200 shadow-2xs">
            ⌘K
          </kbd>
        </button>

        {/* Quick Create Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={isQuickAddOpen}
            onClick={() => {
              setIsQuickAddOpen(!isQuickAddOpen)
              setIsUserMenuOpen(false)
            }}
            className="flex items-center gap-1.5 bg-orange-600 hover:bg-orange-700 text-white px-3 sm:px-3.5 min-h-[40px] sm:min-h-[38px] rounded-lg text-xs sm:text-sm font-semibold shadow-xs transition-colors cursor-pointer btn-press"
          >
            <Plus className="w-4 h-4 text-white shrink-0" />
            <span className="hidden sm:inline text-white">Create New</span>
            <ChevronDown className="w-3.5 h-3.5 text-white/80 shrink-0" />
          </button>

          {isQuickAddOpen && (
            <div
              role="menu"
              aria-label="Quick create menu"
              style={{ transformOrigin: "top right" }}
              className="absolute top-full right-0 mt-2 w-60 bg-white rounded-xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150 shadow-xl border border-slate-200"
            >
              <div className="px-3 py-2 bg-slate-50 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Commercial Documents
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  role="menuitem"
                  onClick={() => handleAction("/quotations/new")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-orange-50 hover:text-orange-700 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <FileText className="w-4 h-4 text-orange-600" /> New Client Quotation
                </button>
                <button
                  role="menuitem"
                  onClick={() => handleAction("/proforma-invoices/new")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-orange-50 hover:text-orange-700 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <Receipt className="w-4 h-4 text-amber-600" /> New Proforma Invoice
                </button>
                <button
                  role="menuitem"
                  onClick={() => handleAction("/purchase-orders/new")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-orange-50 hover:text-orange-700 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <ClipboardList className="w-4 h-4 text-blue-600" /> New Purchase Order
                </button>
                <button
                  role="menuitem"
                  onClick={() => handleAction("/rfq/new")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-orange-50 hover:text-orange-700 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <FileSpreadsheet className="w-4 h-4 text-indigo-600" /> New Vendor RFQ
                </button>
                <button
                  role="menuitem"
                  onClick={() => handleAction("/cocs/new")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-orange-50 hover:text-orange-700 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <Award className="w-4 h-4 text-emerald-600" /> New Certificate (COC)
                </button>
              </div>

              <div className="px-3 py-2 bg-slate-50 border-y border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-400">
                Master Records
              </div>
              <div className="p-1.5 space-y-0.5">
                <button
                  role="menuitem"
                  onClick={() => handleAction("/products/new")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <PackagePlus className="w-4 h-4 text-slate-500" /> Add Catalog Product
                </button>
                <button
                  role="menuitem"
                  onClick={() => handleAction("/clients?action=new-client")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <Users className="w-4 h-4 text-slate-500" /> Add Client
                </button>
                <button
                  role="menuitem"
                  onClick={() => handleAction("/suppliers?action=new-supplier")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <Truck className="w-4 h-4 text-slate-500" /> Add Supplier
                </button>
                <button
                  role="menuitem"
                  onClick={() => handleAction("/purchases?action=new-purchase")}
                  className="flex items-center gap-3 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <ShoppingCart className="w-4 h-4 text-slate-500" /> Record Direct Purchase
                </button>
              </div>
            </div>
          )}
        </div>

        {/* User Profile Dropdown */}
        <div className="relative">
          <button
            type="button"
            aria-haspopup="menu"
            aria-expanded={isUserMenuOpen}
            aria-label="Account and system settings"
            onClick={() => {
              setIsUserMenuOpen(!isUserMenuOpen)
              setIsQuickAddOpen(false)
            }}
            className="min-w-[40px] min-h-[40px] sm:w-9 sm:h-9 sm:min-h-[36px] rounded-lg bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-600 hover:text-slate-900 hover:bg-slate-200/70 transition-colors cursor-pointer btn-press"
            title="Account & Settings"
          >
            <User className="w-4 h-4" />
          </button>

          {isUserMenuOpen && (
            <div
              role="menu"
              aria-label="Account menu"
              style={{ transformOrigin: "top right" }}
              className="absolute top-full right-0 mt-2 w-52 bg-white rounded-xl overflow-hidden z-50 animate-in fade-in zoom-in-95 duration-150 shadow-xl border border-slate-200"
            >
              <div className="px-3.5 py-2.5 bg-slate-50 border-b border-slate-100">
                <div className="text-xs font-bold text-slate-800">Radiant Industrial Co.</div>
                <div className="text-[11px] text-slate-500">Administrator</div>
              </div>
              <div className="p-1.5">
                <button
                  role="menuitem"
                  onClick={() => handleAction("/settings")}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-slate-700 hover:bg-slate-100 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <Settings className="w-4 h-4 text-slate-400" /> System Settings
                </button>
                <div className="h-px bg-slate-100 my-1" />
                <button
                  role="menuitem"
                  onClick={() => signOut({ callbackUrl: "/login" })}
                  className="flex items-center gap-2.5 w-full px-3 py-2 text-sm text-rose-600 hover:bg-rose-50 rounded-lg transition-colors text-left font-medium cursor-pointer"
                >
                  <LogOut className="w-4 h-4 text-rose-500" /> Sign Out
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Click outside backdrop */}
      {(isQuickAddOpen || isUserMenuOpen) && (
        <div
          className="fixed inset-0 z-20"
          onClick={() => {
            setIsQuickAddOpen(false)
            setIsUserMenuOpen(false)
          }}
          aria-hidden="true"
        />
      )}
    </header>
  )
}
