export default function DashboardLoading() {
  return (
    <div className="space-y-6 animate-pulse" aria-busy="true" aria-label="Loading workspace content">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="h-7 w-56 bg-slate-200/80 rounded-lg" />
          <div className="h-4 w-80 max-w-full bg-slate-200/60 rounded-md" />
        </div>
        <div className="flex gap-2">
          <div className="h-9 w-28 bg-slate-200/70 rounded-lg" />
          <div className="h-9 w-32 bg-slate-200/80 rounded-lg" />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[1, 2, 3, 4].map((i) => (
          <div key={i} className="bg-white border border-slate-200 rounded-xl p-5 space-y-3">
            <div className="h-3.5 w-24 bg-slate-200/70 rounded" />
            <div className="h-7 w-32 bg-slate-200/90 rounded-md" />
            <div className="h-3 w-28 bg-slate-100 rounded" />
          </div>
        ))}
      </div>

      <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
        <div className="h-12 bg-slate-50 border-b border-slate-200" />
        <div className="divide-y divide-slate-100">
          {[1, 2, 3, 4, 5].map((r) => (
            <div key={r} className="p-4 flex items-center justify-between gap-4">
              <div className="h-4 w-48 bg-slate-200/70 rounded" />
              <div className="h-4 w-24 bg-slate-100 rounded" />
              <div className="h-4 w-20 bg-slate-200/80 rounded" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
