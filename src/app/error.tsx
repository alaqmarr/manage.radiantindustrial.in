"use client"

import { useEffect } from "react"
import Link from "next/link"
import { AlertTriangle, RefreshCw, LayoutDashboard } from "lucide-react"

export default function AppError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  useEffect(() => {
    console.error("Application route error:", error)
  }, [error])

  return (
    <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4">
      <div
        role="alert"
        className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-5"
      >
        <div className="w-12 h-12 rounded-2xl bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto text-rose-600">
          <AlertTriangle className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <h1 className="text-xl font-bold text-slate-900">Something went wrong</h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            An unexpected error interrupted this screen. Your saved data is safe—try reloading the view.
          </p>
          {error?.digest && (
            <p className="text-[11px] font-mono text-slate-400 mt-2">
              Reference: {error.digest}
            </p>
          )}
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <button
            type="button"
            onClick={() => reset()}
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer shadow-2xs btn-press"
          >
            <RefreshCw className="w-4 h-4 text-white" aria-hidden="true" />
            <span className="text-white">Try Again</span>
          </button>
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-xl transition-colors btn-press"
          >
            <LayoutDashboard className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>Dashboard</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
