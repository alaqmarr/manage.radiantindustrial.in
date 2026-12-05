import { prisma } from "@/lib/prisma"
import { notFound } from "next/navigation"
import { PublicProformaView } from "@/components/PublicProformaActions"
import { formatShortId } from "@/lib/utils"

export async function generateMetadata({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params
  const proforma = await prisma.proformaInvoice.findUnique({
    where: { publicToken: token },
    select: { piNumber: true, id: true },
  })
  return {
    title: proforma
      ? `Proforma Invoice ${proforma.piNumber || formatShortId(proforma.id)}`
      : "Proforma Invoice",
  }
}

export default async function PublicProformaSharePage({
  params,
}: {
  params: Promise<{ token: string }>
}) {
  const { token } = await params

  const [proforma, settings] = await Promise.all([
    prisma.proformaInvoice.findUnique({
      where: { publicToken: token },
      include: {
        client: true,
        items: {
          include: { product: true },
        },
      },
    }),
    prisma.companySettings.findUnique({
      where: { id: "default" },
    }),
  ])

  if (!proforma) {
    notFound()
  }

  return <PublicProformaView proforma={proforma} settings={settings || {}} />
}
