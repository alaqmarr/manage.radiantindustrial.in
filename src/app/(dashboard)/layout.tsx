import { Sidebar, SidebarContentWrapper } from "@/components/Sidebar"
import { TopBar } from "@/components/TopBar"
import { CommandPalette } from "@/components/CommandPalette"
import { GlobalModals } from "@/components/GlobalModals"
import { prisma } from "@/lib/prisma"
import { Suspense } from "react"
import { DisableNumberInputScroll } from "@/components/DisableNumberInputScroll"

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const [suppliers, products] = await Promise.all([
    prisma.supplier.findMany({ select: { id: true, name: true } }),
    prisma.product.findMany({
      select: { id: true, materialCode: true, materialDescription: true, costPrice: true },
    }),
  ])

  return (
    <div className="flex bg-slate-50 min-h-dvh text-slate-900 print:bg-white print:text-black print:min-h-0 print:block">
      <a href="#main-content" className="skip-link print:hidden">
        Skip to main content
      </a>
      <DisableNumberInputScroll />
      <div className="print:hidden">
        <Sidebar />
      </div>
      <SidebarContentWrapper>
        <div className="print:hidden">
          <TopBar />
        </div>
        <main
          id="main-content"
          tabIndex={-1}
          className="flex-1 p-4 sm:p-6 lg:p-8 w-full max-w-none min-w-0 outline-none pb-safe print:p-0 print:m-0"
        >
          <div className="print:hidden">
            <CommandPalette />
          </div>
          <div className="w-full max-w-none min-w-0">
            {children}
          </div>
        </main>
      </SidebarContentWrapper>
      <Suspense fallback={null}>
        <GlobalModals suppliers={suppliers} products={products} />
      </Suspense>
    </div>
  )
}
