import Link from "next/link"
import { FileQuestion, ArrowLeft, LayoutDashboard } from "lucide-react"

export default function NotFound() {
  return (
    <div className="min-h-dvh bg-slate-50 flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-5">
        <div className="w-12 h-12 rounded-2xl bg-orange-50 border border-orange-200 flex items-center justify-center mx-auto text-orange-600">
          <FileQuestion className="w-6 h-6" aria-hidden="true" />
        </div>
        <div>
          <p className="text-xs font-mono font-bold uppercase tracking-wider text-orange-600">
            Error 404
          </p>
          <h1 className="text-2xl font-bold text-slate-900 mt-1">Page Not Found</h1>
          <p className="text-sm text-slate-500 mt-1.5 leading-relaxed">
            The record or workspace page you requested could not be found or may have been deleted.
          </p>
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2.5 pt-2">
          <Link
            href="/"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-xl transition-colors shadow-2xs btn-press"
          >
            <LayoutDashboard className="w-4 h-4 text-white" aria-hidden="true" />
            <span className="text-white">Back to Dashboard</span>
          </Link>
          <Link
            href="/quotations"
            className="inline-flex items-center gap-2 px-4 py-2.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 text-xs font-semibold rounded-xl transition-colors btn-press"
          >
            <ArrowLeft className="w-4 h-4 text-slate-500" aria-hidden="true" />
            <span>View Quotations</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
