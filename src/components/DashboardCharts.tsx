"use client"

import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  BarChart,
  Bar,
} from "recharts"

const formatInrAxis = (val: number) => `₹${Number(val || 0).toLocaleString("en-IN")}`

export function DashboardCharts({ data }: { data: any }) {
  const revenueData = data.chartData || []

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
      <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200 shadow-xs h-80 sm:h-96 flex flex-col min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-900 font-bold text-sm">7-Day Sales Revenue Trend</h3>
          <span className="text-[11px] font-medium text-slate-500">Excl. GST</span>
        </div>
        <div className="flex-1 w-full min-h-0 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatInrAxis}
                width={76}
              />
              <Tooltip
                formatter={(value: any) => [formatInrAxis(Number(value)), "Sales"]}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderColor: "#e2e8f0",
                  borderRadius: "10px",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                  fontSize: "12px",
                }}
                itemStyle={{ color: "#0f172a", fontWeight: 600 }}
              />
              <Line
                type="monotone"
                dataKey="sales"
                stroke="#ea580c"
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: "#ea580c", strokeWidth: 0 }}
                activeDot={{ r: 5, fill: "#ea580c" }}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>

      <div className="bg-white rounded-xl p-5 sm:p-6 border border-slate-200 shadow-xs h-80 sm:h-96 flex flex-col min-w-0">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-slate-900 font-bold text-sm">Sales vs PO Spend (Last 7 Days)</h3>
          <div className="flex items-center gap-3 text-[11px] text-slate-500 font-medium">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-orange-600" aria-hidden="true" /> Sales
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-xs bg-slate-700" aria-hidden="true" /> Purchases
            </span>
          </div>
        </div>
        <div className="flex-1 w-full min-h-0 min-w-0">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={revenueData}>
              <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
              <XAxis
                dataKey="name"
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
              />
              <YAxis
                stroke="#64748b"
                fontSize={12}
                tickLine={false}
                axisLine={false}
                tickFormatter={formatInrAxis}
                width={76}
              />
              <Tooltip
                formatter={(value: any, name: any) => [formatInrAxis(Number(value)), String(name)]}
                contentStyle={{
                  backgroundColor: "#ffffff",
                  borderColor: "#e2e8f0",
                  borderRadius: "10px",
                  boxShadow: "0 4px 12px rgba(15,23,42,0.08)",
                  fontSize: "12px",
                }}
                cursor={{ fill: "#f1f5f9" }}
              />
              <Bar dataKey="sales" fill="#ea580c" radius={[4, 4, 0, 0]} name="Sales" />
              <Bar dataKey="purchases" fill="#334155" radius={[4, 4, 0, 0]} name="Purchases" />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </div>
    </div>
  )
}
