import { redirect } from "next/navigation"
import { prisma } from "@/lib/prisma"
import { SetupForm } from "./SetupForm"

export const dynamic = "force-dynamic"

export default async function SetupPage() {
  const adminCount = await prisma.user.count({
    where: { role: "ADMIN" },
  })

  if (adminCount > 0) {
    redirect("/login")
  }

  return (
    <div className="min-h-dvh flex items-center justify-center bg-slate-50 p-4">
      <div className="w-full max-w-md space-y-7 bg-white p-8 sm:p-10 rounded-2xl border border-slate-200 shadow-lg">
        <div className="text-center">
          <img
            src="/logo-full.png"
            alt="Radiant Industrial Company"
            className="h-16 mx-auto mb-4 object-contain"
          />
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            System Setup
          </h1>
          <p className="mt-1.5 text-sm text-slate-500">
            Create the initial administrator account.
          </p>
        </div>
        <SetupForm />
      </div>
    </div>
  )
}
