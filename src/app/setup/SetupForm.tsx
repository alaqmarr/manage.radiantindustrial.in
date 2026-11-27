"use client"

import { useState } from "react"
import { setupAction } from "@/app/actions/setup"
import { useRouter } from "next/navigation"
import { User, Mail, Lock, ArrowRight } from "lucide-react"

export function SetupForm() {
  const [error, setError] = useState("")
  const [loading, setLoading] = useState(false)
  const router = useRouter()

  async function handleSubmit(formData: FormData) {
    setLoading(true)
    setError("")

    const res = await setupAction(formData)

    if (res?.error) {
      setError(res.error)
      setLoading(false)
    } else {
      router.push("/login")
    }
  }

  return (
    <div>
      {error && (
        <div role="alert" className="bg-rose-50 border border-rose-200 text-rose-700 text-sm px-4 py-3 rounded-lg mb-5 font-medium">
          {error}
        </div>
      )}

      <form action={handleSubmit} className="space-y-4">
        <div>
          <label htmlFor="setup-name" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Full Name
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="setup-name"
              name="name"
              type="text"
              required
              autoComplete="name"
              className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-colors"
              placeholder="Administrator Name"
            />
          </div>
        </div>
        <div>
          <label htmlFor="setup-email" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Email Address
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="setup-email"
              name="email"
              type="email"
              required
              autoComplete="email"
              className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-colors"
              placeholder="admin@radiantindustrial.com"
            />
          </div>
        </div>
        <div>
          <label htmlFor="setup-password" className="block text-xs font-semibold uppercase tracking-wider text-slate-600 mb-1.5">
            Password (min. 6 characters)
          </label>
          <div className="relative">
            <Lock className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" aria-hidden="true" />
            <input
              id="setup-password"
              name="password"
              type="password"
              required
              minLength={6}
              autoComplete="new-password"
              className="w-full bg-white border border-slate-300 text-slate-900 rounded-lg pl-10 pr-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-orange-500/20 focus:border-orange-600 transition-colors"
              placeholder="••••••••"
            />
          </div>
        </div>
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-orange-600 hover:bg-orange-700 disabled:opacity-60 text-white font-semibold py-2.5 rounded-lg transition-colors mt-2 shadow-xs flex items-center justify-center gap-2 cursor-pointer btn-press"
        >
          <span className="text-white">{loading ? "Creating..." : "Create Admin Account"}</span>
          <ArrowRight className="w-4 h-4 text-white" aria-hidden="true" />
        </button>
      </form>
    </div>
  )
}
