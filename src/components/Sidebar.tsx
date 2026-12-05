"use client"

import { useEffect, useState, useRef } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import {
  LayoutDashboard,
  PackageSearch,
  FileText,
  Users,
  Truck,
  ShoppingCart,
  Settings,
  LogOut,
  ChevronRight,
  Mail,
  Award,
  Wallet,
  ClipboardList,
  HandCoins,
  Heart,
  HandHeart,
  FileSpreadsheet,
  Clock,
  PanelLeftClose,
  PanelLeftOpen,
  X,
  Receipt,
} from "lucide-react"
import { signOut } from "next-auth/react"
import { getSidebarBadgesAction, type SidebarBadges } from "@/app/actions/search"

const SIDEBAR_STORAGE_KEY = "radiant_sidebar_collapsed"
const SIDEBAR_TOGGLE_EVENT = "radiant-sidebar-toggle"
export const MOBILE_NAV_OPEN_EVENT = "radiant-mobile-nav-open"

const menuGroups = [
  {
    label: "Overview",
    items: [{ icon: LayoutDashboard, label: "Dashboard", href: "/" }],
  },
  {
    label: "Sales & Quotations",
    items: [
      { icon: FileText, label: "Quotations", href: "/quotations" },
      { icon: Receipt, label: "Proforma Invoices", href: "/proforma-invoices" },
      { icon: Award, label: "Certificates (COC)", href: "/cocs" },
      { icon: Users, label: "Clients", href: "/clients" },
      { icon: Mail, label: "Email Templates", href: "/emails" },
    ],
  },
  {
    label: "Procurement & Catalog",
    items: [
      { icon: PackageSearch, label: "Product Catalog", href: "/products" },
      { icon: FileSpreadsheet, label: "Vendor RFQs", href: "/rfq" },
      { icon: ClipboardList, label: "Purchase Orders", href: "/purchase-orders" },
      { icon: Truck, label: "Deliveries (GRN)", href: "/deliveries" },
      { icon: ShoppingCart, label: "Purchases & Bills", href: "/purchases" },
      { icon: Truck, label: "Suppliers", href: "/suppliers" },
    ],
  },
  {
    label: "Finance & Ledger",
    items: [
      { icon: Wallet, label: "Accounts & Ledger", href: "/accounts" },
      { icon: Clock, label: "Quotation Dues", href: "/quotation-dues" },
    ],
  },
  {
    label: "Religious Obligations",
    items: [
      { icon: HandHeart, label: "Obligations Overview", href: "/obligations-overview" },
      { icon: HandCoins, label: "Khumus", href: "/khumus" },
      { icon: Heart, label: "Zakaat", href: "/zakaat" },
    ],
  },
  {
    label: "Administration",
    items: [{ icon: Settings, label: "System Settings", href: "/settings" }],
  },
]

export function SidebarContentWrapper({ children }: { children: React.ReactNode }) {
  const [collapsed, setCollapsed] = useState(false)

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY)
        if (saved === "true") setCollapsed(true)
      } catch {}
    })

    const handleToggle = (e: Event) => {
      const customEvent = e as CustomEvent<{ collapsed: boolean }>
      if (customEvent.detail && typeof customEvent.detail.collapsed === "boolean") {
        setCollapsed(customEvent.detail.collapsed)
      }
    }

    window.addEventListener(SIDEBAR_TOGGLE_EVENT, handleToggle)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener(SIDEBAR_TOGGLE_EVENT, handleToggle)
    }
  }, [])

  return (
    <div
      className={`ml-0 ${
        collapsed ? "md:ml-18" : "md:ml-64"
      } flex-1 min-w-0 flex flex-col min-h-dvh transition-[margin-left] duration-200 ease-[var(--ease-out)] print:ml-0 print:block print:min-h-0`}
    >
      {children}
    </div>
  )
}

export function Sidebar() {
  const pathname = usePathname()
  const [collapsed, setCollapsed] = useState(false)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [badges, setBadges] = useState<SidebarBadges>({
    quotationsNeedingAction: 0,
    openRfqs: 0,
    draftPos: 0,
    unpaidDues: 0,
  })

  // Refs for 1:1 touch swipe-left dismissal on mobile drawer
  const asideRef = useRef<HTMLElement>(null)
  const backdropRef = useRef<HTMLDivElement>(null)
  const dragStateRef = useRef<{
    active: boolean
    startX: number
    startTime: number
    currentOffset: number
  }>({ active: false, startX: 0, startTime: 0, currentOffset: 0 })

  useEffect(() => {
    const raf = requestAnimationFrame(() => {
      try {
        const saved = localStorage.getItem(SIDEBAR_STORAGE_KEY)
        if (saved === "true") setCollapsed(true)
      } catch {}
    })

    const openMobile = () => setMobileOpen(true)
    const closeMobile = () => setMobileOpen(false)
    window.addEventListener(MOBILE_NAV_OPEN_EVENT, openMobile)
    window.addEventListener("popstate", closeMobile)
    return () => {
      cancelAnimationFrame(raf)
      window.removeEventListener(MOBILE_NAV_OPEN_EVENT, openMobile)
      window.removeEventListener("popstate", closeMobile)
    }
  }, [])

  // Close mobile drawer on Escape
  useEffect(() => {
    if (!mobileOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setMobileOpen(false)
    }
    window.addEventListener("keydown", onKeyDown)
    return () => window.removeEventListener("keydown", onKeyDown)
  }, [mobileOpen])

  useEffect(() => {
    let active = true
    getSidebarBadgesAction()
      .then((data) => {
        if (active && data) setBadges(data)
      })
      .catch((err) => console.error("Failed to fetch sidebar badges:", err))
    return () => {
      active = false
    }
  }, [pathname])

  const toggleCollapsed = () => {
    const next = !collapsed
    setCollapsed(next)
    try {
      localStorage.setItem(SIDEBAR_STORAGE_KEY, String(next))
    } catch {}
    window.dispatchEvent(
      new CustomEvent(SIDEBAR_TOGGLE_EVENT, { detail: { collapsed: next } })
    )
  }

  // 1:1 pointer swipe-left to close mobile drawer (zero React re-renders during drag)
  const handlePointerDown = (e: React.PointerEvent<HTMLElement>) => {
    if (!mobileOpen || e.pointerType === "mouse") return
    dragStateRef.current = {
      active: true,
      startX: e.clientX,
      startTime: performance.now(),
      currentOffset: 0,
    }
    if (asideRef.current) {
      asideRef.current.style.transition = "none"
    }
  }

  const handlePointerMove = (e: React.PointerEvent<HTMLElement>) => {
    const drag = dragStateRef.current
    if (!drag.active || !asideRef.current) return
    const delta = e.clientX - drag.startX
    // Only allow leftward drag; gentle rubber-band rightward
    const clamped = delta < 0 ? delta : delta * 0.15
    drag.currentOffset = clamped
    asideRef.current.style.transform = `translateX(${clamped}px)`
    if (backdropRef.current && delta < 0) {
      const progress = Math.max(0, 1 + delta / 280)
      backdropRef.current.style.opacity = String(progress)
    }
  }

  const handlePointerEnd = () => {
    const drag = dragStateRef.current
    if (!drag.active) return
    drag.active = false

    const elapsed = Math.max(1, performance.now() - drag.startTime)
    const velocity = -drag.currentOffset / elapsed // px/ms

    if (asideRef.current) {
      asideRef.current.style.transition = ""
      asideRef.current.style.transform = ""
    }
    if (backdropRef.current) {
      backdropRef.current.style.opacity = ""
    }

    if (drag.currentOffset < -90 || velocity > 0.35) {
      setMobileOpen(false)
    }
  }

  if (pathname === "/login") return null

  const getBadgeForHref = (href: string): { count: number; style: string; title: string } | null => {
    switch (href) {
      case "/quotations":
        return badges.quotationsNeedingAction > 0
          ? {
              count: badges.quotationsNeedingAction,
              style: "bg-orange-100 text-orange-700 border-orange-200",
              title: `${badges.quotationsNeedingAction} quotation(s) pending or awaiting PO`,
            }
          : null
      case "/rfq":
        return badges.openRfqs > 0
          ? {
              count: badges.openRfqs,
              style: "bg-indigo-100 text-indigo-700 border-indigo-200",
              title: `${badges.openRfqs} open issued RFQ(s)`,
            }
          : null
      case "/purchase-orders":
        return badges.draftPos > 0
          ? {
              count: badges.draftPos,
              style: "bg-blue-100 text-blue-700 border-blue-200",
              title: `${badges.draftPos} draft Purchase Order(s)`,
            }
          : null
      case "/quotation-dues":
        return badges.unpaidDues > 0
          ? {
              count: badges.unpaidDues,
              style: "bg-rose-100 text-rose-700 border-rose-200",
              title: `${badges.unpaidDues} quotation(s) with unpaid client dues`,
            }
          : null
      default:
        return null
    }
  }

  return (
    <>
      {/* Mobile Drawer Backdrop */}
      {mobileOpen && (
        <div
          ref={backdropRef}
          className="fixed inset-0 bg-slate-900/45 z-40 md:hidden transition-opacity duration-200"
          onClick={() => setMobileOpen(false)}
          aria-hidden="true"
        />
      )}

      <aside
        ref={asideRef}
        aria-label="Primary Navigation"
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerEnd}
        onPointerCancel={handlePointerEnd}
        style={{ touchAction: "pan-y" }}
        className={`w-72 ${
          collapsed ? "md:w-18" : "md:w-64"
        } ${
          mobileOpen ? "translate-x-0" : "-translate-x-full md:translate-x-0"
        } bg-white border-r border-slate-200 flex flex-col h-dvh fixed left-0 top-0 text-slate-700 z-50 md:z-40 select-none transition-[transform,width] duration-300 ease-[var(--ease-drawer)] shadow-xl md:shadow-none`}
      >
        {/* Brand Header */}
        <div
          className={`h-16 pt-safe ${
            collapsed ? "md:px-2 md:justify-center px-4 justify-between" : "px-4 justify-between"
          } border-b border-slate-200 flex items-center shrink-0 bg-white`}
        >
          <Link
            href="/"
            onClick={() => setMobileOpen(false)}
            className={`flex items-center gap-2.5 focus:outline-none min-w-0 ${
              collapsed ? "md:hidden" : ""
            }`}
          >
            <img
              src="/logo-long.png"
              alt="Radiant Industrial Company"
              className="h-7 w-auto object-contain"
            />
          </Link>

          {/* Desktop Collapse Button */}
          <button
            type="button"
            onClick={toggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            aria-expanded={!collapsed}
            title={collapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            className="hidden md:flex items-center justify-center p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer shrink-0 btn-press"
          >
            {collapsed ? (
              <PanelLeftOpen className="w-4 h-4" />
            ) : (
              <PanelLeftClose className="w-4 h-4" />
            )}
          </button>

          {/* Mobile Close Button */}
          <button
            type="button"
            onClick={() => setMobileOpen(false)}
            aria-label="Close navigation menu"
            className="md:hidden flex items-center justify-center min-w-[40px] min-h-[40px] rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer btn-press"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Navigation */}
        <nav
          aria-label="Main menu"
          className={`flex-1 ${
            collapsed ? "md:px-2 md:py-4 md:gap-3 px-3 py-5 gap-5" : "px-3 py-5 gap-5"
          } overflow-y-auto custom-scrollbar scroll-contain flex flex-col`}
        >
          {menuGroups.map((group, idx) => (
            <div key={idx}>
              <div
                className={`px-3 mb-1.5 text-[11px] font-bold text-slate-400 uppercase tracking-wider truncate ${
                  collapsed ? "md:hidden" : ""
                }`}
              >
                {group.label}
              </div>
              {collapsed && idx > 0 && (
                <div className="hidden md:block h-px bg-slate-100 mx-2 mb-2" />
              )}
              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const isActive =
                    pathname === item.href ||
                    (item.href !== "/" && pathname.startsWith(item.href))
                  const badge = getBadgeForHref(item.href)

                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setMobileOpen(false)}
                      aria-current={isActive ? "page" : undefined}
                      title={
                        collapsed
                          ? badge
                            ? `${item.label} (${badge.count})`
                            : item.label
                          : badge?.title
                      }
                      className={`group relative flex items-center min-h-[40px] ${
                        collapsed
                          ? "md:justify-center md:px-2 md:py-2.5 justify-between px-3 py-2"
                          : "justify-between px-3 py-2"
                      } rounded-lg text-sm font-medium transition-colors ${
                        isActive
                          ? "bg-orange-50 text-orange-700 font-semibold border border-orange-200/70 shadow-2xs"
                          : "text-slate-600 hover:bg-slate-100 hover:text-slate-900 border border-transparent"
                      }`}
                    >
                      <div
                        className={`flex items-center ${
                          collapsed ? "md:justify-center gap-3 min-w-0" : "gap-3 min-w-0"
                        }`}
                      >
                        <item.icon
                          aria-hidden="true"
                          className={`w-4 h-4 shrink-0 transition-colors ${
                            isActive
                              ? "text-orange-600"
                              : "text-slate-400 group-hover:text-slate-600"
                          }`}
                        />
                        <span className={`truncate ${collapsed ? "md:hidden" : ""}`}>
                          {item.label}
                        </span>
                      </div>

                      <div
                        className={`flex items-center gap-1.5 shrink-0 ${
                          collapsed ? "md:hidden" : ""
                        }`}
                      >
                        {badge && (
                          <span
                            className={`px-1.5 py-0.5 text-[10px] font-bold rounded-full border leading-none tabular-nums ${badge.style}`}
                          >
                            {badge.count}
                          </span>
                        )}
                        {isActive ? (
                          <span className="w-1.5 h-1.5 rounded-full bg-orange-600 shrink-0" />
                        ) : (
                          !badge && (
                            <ChevronRight
                              aria-hidden="true"
                              className="w-3.5 h-3.5 opacity-0 -translate-x-1 group-hover:opacity-100 group-hover:translate-x-0 transition-[transform,opacity] duration-150 text-slate-400 shrink-0"
                            />
                          )
                        )}
                      </div>

                      {collapsed && badge && (
                        <span
                          className={`hidden md:flex absolute top-1 right-1 min-w-[16px] h-4 px-1 text-[9px] font-bold rounded-full border items-center justify-center leading-none tabular-nums ${badge.style}`}
                        >
                          {badge.count}
                        </span>
                      )}
                    </Link>
                  )
                })}
              </div>
            </div>
          ))}
        </nav>

        {/* Footer / Sign Out */}
        <div className="p-2.5 pb-safe border-t border-slate-200 bg-slate-50/70">
          <button
            type="button"
            onClick={() => signOut({ callbackUrl: "/login" })}
            title={collapsed ? "Sign Out" : undefined}
            aria-label="Sign Out"
            className={`flex w-full items-center min-h-[40px] ${
              collapsed
                ? "md:justify-center md:px-2 md:py-2.5 justify-between px-3 py-2"
                : "justify-between px-3 py-2"
            } text-slate-600 hover:text-rose-700 hover:bg-rose-50 transition-colors rounded-lg group text-sm font-medium cursor-pointer btn-press`}
          >
            <div
              className={`flex items-center ${
                collapsed ? "md:justify-center gap-3" : "gap-3"
              }`}
            >
              <LogOut
                aria-hidden="true"
                className="w-4 h-4 text-slate-400 group-hover:text-rose-600 transition-colors shrink-0"
              />
              <span className={collapsed ? "md:hidden" : ""}>Sign Out</span>
            </div>
            <span
              className={`text-[10px] font-mono text-slate-400 group-hover:text-rose-500 ${
                collapsed ? "md:hidden" : ""
              }`}
            >
              Exit
            </span>
          </button>
        </div>
      </aside>
    </>
  )
}
