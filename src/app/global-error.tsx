"use client"

import { RefreshCw } from "lucide-react"

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string }
  reset: () => void
}) {
  return (
    <html lang="en">
      <body className="bg-slate-50 text-slate-900 antialiased">
        <div className="min-h-dvh flex items-center justify-center p-4">
          <div className="w-full max-w-md bg-white border border-slate-200 rounded-2xl p-8 text-center shadow-sm space-y-5">
            <h1 className="text-xl font-bold text-slate-900">Application Error</h1>
            <p className="text-sm text-slate-500 leading-relaxed">
              A critical layout error occurred. Click below to recover your workspace.
            </p>
            {error?.digest && (
              <p className="text-[11px] font-mono text-slate-400">Ref: {error.digest}</p>
            )}
            <button
              type="button"
              onClick={() => reset()}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-orange-600 hover:bg-orange-700 text-white text-xs font-semibold rounded-xl transition-colors cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-white" />
              <span className="text-white">Reload Application</span>
            </button>
          </div>
        </div>
      </body>
    </html>
  )
}
