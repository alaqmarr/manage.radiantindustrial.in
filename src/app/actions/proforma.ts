"use server"

import { randomBytes } from "node:crypto"
import { prisma } from "@/lib/prisma"
import { auth } from "@/auth"
import { revalidatePath } from "next/cache"
import { generateSmartProformaId } from "@/lib/smartId"

export type ProformaItemInput = {
  productId: string
  quantity: number
  unitPrice: number // paise
  gstRate: number
  comment?: string | null
  itemDescription?: string | null
  itemSpecification?: string | null
  itemUnit?: string | null
}

function validatePaymentTerms(paymentTerms?: string | null): string | null {
  const cleaned = (paymentTerms || "").trim()
  return cleaned.length > 0 ? cleaned : null
}

/**
 * Creates a Proforma Invoice in 1 click from an existing Quotation.
 * Strictly enforces that paymentTerms is non-empty (compulsory for Proforma generation).
 * Also persists paymentTerms back onto the source Quotation for future 1-click reuse.
 */
export async function createProformaFromQuotation(data: {
  quotationId: string
  paymentTerms?: string | null
  clientPoRef?: string | null
  deliveryTerms?: string | null
  validUntil?: string | null
  notes?: string | null
}) {
  try {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const quotation = await prisma.quotation.findUnique({
      where: { id: data.quotationId },
      include: {
        items: {
          include: { product: true },
        },
      },
    })

    if (!quotation) return { error: "Quotation not found" }

    // Compulsory payment terms check (either passed explicitly or already stored on quotation)
    const finalPaymentTerms = validatePaymentTerms(
      data.paymentTerms !== undefined ? data.paymentTerms : quotation.paymentTerms
    )
    if (!finalPaymentTerms) {
      return {
        error: "PAYMENT_TERMS_REQUIRED: Payment terms are compulsory to generate a Proforma Invoice.",
        code: "PAYMENT_TERMS_REQUIRED" as const,
      }
    }

    const activeItems = quotation.items.filter((i) => i.isConfirmed !== false)
    const pricedItems = activeItems.filter((i) => i.spSnapshot > 0)
    const sourceItems = pricedItems.length > 0 ? pricedItems : activeItems

    if (sourceItems.length === 0) {
      return { error: "Quotation has no confirmed line items to invoice." }
    }

    let totalAmount = 0
    let totalGst = 0
    for (const item of sourceItems) {
      const lineSub = Math.round(item.quantity * item.spSnapshot)
      const lineGst = Math.round(lineSub * ((item.gstSnapshot ?? item.product.gstRate) / 100))
      totalAmount += lineSub
      totalGst += lineGst
    }

    const smartPi = await generateSmartProformaId(quotation.clientId)
    const publicToken = randomBytes(16).toString("hex")

    await prisma.$transaction(async (tx) => {
      // Save payment terms back to source quotation so subsequent 1-click actions reuse them seamlessly
      if (quotation.paymentTerms !== finalPaymentTerms) {
        await tx.quotation.update({
          where: { id: quotation.id },
          data: { paymentTerms: finalPaymentTerms },
        })
      }

      await tx.proformaInvoice.create({
        data: {
          id: smartPi.id,
          piNumber: smartPi.piNumber,
          publicToken,
          status: "ISSUED",
          clientId: quotation.clientId,
          quotationId: quotation.id,
          clientPoRef: (data.clientPoRef ?? quotation.prNo ?? quotation.rfqNo ?? "").trim() || null,
          paymentTerms: finalPaymentTerms,
          deliveryTerms: data.deliveryTerms?.trim() || null,
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
          notes: data.notes?.trim() || null,
          issueDate: new Date(),
          totalAmount,
          totalGst,
          items: {
            create: sourceItems.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: item.spSnapshot,
              gstRate: item.gstSnapshot ?? item.product.gstRate,
              comment: item.comment || null,
              itemDescription: item.itemDescription || item.product.materialDescription || null,
              itemSpecification: item.itemSpecification ?? item.product.specification ?? null,
              itemUnit: item.itemUnit || item.product.unit || null,
            })),
          },
        },
      })
    })

    revalidatePath("/proforma-invoices")
    revalidatePath(`/proforma-invoices/${smartPi.id}`)
    revalidatePath("/quotations")
    revalidatePath(`/quotations/${quotation.id}`)

    return {
      success: true,
      id: smartPi.id,
      piNumber: smartPi.piNumber,
      publicToken,
    }
  } catch (error: any) {
    console.error("Create Proforma From Quotation Error:", error)
    return { error: error.message || "Failed to generate Proforma Invoice" }
  }
}

export async function createProformaInvoice(data: {
  clientId: string
  quotationId?: string | null
  piNumber?: string | null
  status?: string
  clientPoRef?: string | null
  paymentTerms: string
  deliveryTerms?: string | null
  validUntil?: string | null
  issueDate?: string | null
  notes?: string | null
  items: ProformaItemInput[]
}) {
  try {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const finalPaymentTerms = validatePaymentTerms(data.paymentTerms)
    if (!finalPaymentTerms) {
      return {
        error: "PAYMENT_TERMS_REQUIRED: Payment terms are compulsory to generate a Proforma Invoice.",
        code: "PAYMENT_TERMS_REQUIRED" as const,
      }
    }

    if (!data.clientId) return { error: "Please select a client." }
    if (!data.items || data.items.length === 0) {
      return { error: "Proforma Invoice must include at least one line item." }
    }

    let totalAmount = 0
    let totalGst = 0
    for (const item of data.items) {
      const qty = Number(item.quantity) || 0
      const price = Math.round(Number(item.unitPrice) || 0)
      const gstRate = Number(item.gstRate) || 0
      const sub = Math.round(qty * price)
      const gst = Math.round(sub * (gstRate / 100))
      totalAmount += sub
      totalGst += gst
    }

    const smartPi = await generateSmartProformaId(data.clientId)
    const id = smartPi.id
    const piNumber = data.piNumber?.trim() || smartPi.piNumber
    const publicToken = randomBytes(16).toString("hex")

    await prisma.$transaction(async (tx) => {
      await tx.proformaInvoice.create({
        data: {
          id,
          piNumber,
          publicToken,
          status: data.status || "ISSUED",
          clientId: data.clientId,
          quotationId: data.quotationId || null,
          clientPoRef: data.clientPoRef?.trim() || null,
          paymentTerms: finalPaymentTerms,
          deliveryTerms: data.deliveryTerms?.trim() || null,
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
          issueDate: data.issueDate ? new Date(data.issueDate) : new Date(),
          notes: data.notes?.trim() || null,
          totalAmount,
          totalGst,
          items: {
            create: data.items.map((item) => ({
              productId: item.productId,
              quantity: Number(item.quantity),
              unitPrice: Math.round(Number(item.unitPrice)),
              gstRate: Number(item.gstRate),
              comment: item.comment || null,
              itemDescription: item.itemDescription || null,
              itemSpecification: item.itemSpecification || null,
              itemUnit: item.itemUnit || null,
            })),
          },
        },
      })

      if (data.quotationId) {
        await tx.quotation.update({
          where: { id: data.quotationId },
          data: { paymentTerms: finalPaymentTerms },
        })
      }
    })

    revalidatePath("/proforma-invoices")
    revalidatePath("/quotations")
    if (data.quotationId) revalidatePath(`/quotations/${data.quotationId}`)

    return { success: true, id, piNumber, publicToken }
  } catch (error: any) {
    console.error("Create Proforma Error:", error)
    return { error: error.message || "Failed to create Proforma Invoice" }
  }
}

export async function updateProformaInvoice(
  id: string,
  data: {
    clientId: string
    quotationId?: string | null
    piNumber?: string | null
    status?: string
    clientPoRef?: string | null
    paymentTerms: string
    deliveryTerms?: string | null
    validUntil?: string | null
    issueDate?: string | null
    notes?: string | null
    items: ProformaItemInput[]
  }
) {
  try {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const finalPaymentTerms = validatePaymentTerms(data.paymentTerms)
    if (!finalPaymentTerms) {
      return {
        error: "PAYMENT_TERMS_REQUIRED: Payment terms are compulsory for a Proforma Invoice.",
        code: "PAYMENT_TERMS_REQUIRED" as const,
      }
    }

    if (!data.items || data.items.length === 0) {
      return { error: "Proforma Invoice must include at least one line item." }
    }

    let totalAmount = 0
    let totalGst = 0
    for (const item of data.items) {
      const qty = Number(item.quantity) || 0
      const price = Math.round(Number(item.unitPrice) || 0)
      const gstRate = Number(item.gstRate) || 0
      const sub = Math.round(qty * price)
      const gst = Math.round(sub * (gstRate / 100))
      totalAmount += sub
      totalGst += gst
    }

    await prisma.$transaction(async (tx) => {
      await tx.proformaInvoice.update({
        where: { id },
        data: {
          piNumber: data.piNumber?.trim() || id.toUpperCase(),
          status: data.status || "ISSUED",
          clientId: data.clientId,
          quotationId: data.quotationId || null,
          clientPoRef: data.clientPoRef?.trim() || null,
          paymentTerms: finalPaymentTerms,
          deliveryTerms: data.deliveryTerms?.trim() || null,
          validUntil: data.validUntil ? new Date(data.validUntil) : null,
          issueDate: data.issueDate ? new Date(data.issueDate) : new Date(),
          notes: data.notes?.trim() || null,
          totalAmount,
          totalGst,
        },
      })

      await tx.proformaInvoiceItem.deleteMany({
        where: { proformaId: id },
      })

      await tx.proformaInvoiceItem.createMany({
        data: data.items.map((item) => ({
          proformaId: id,
          productId: item.productId,
          quantity: Number(item.quantity),
          unitPrice: Math.round(Number(item.unitPrice)),
          gstRate: Number(item.gstRate),
          comment: item.comment || null,
          itemDescription: item.itemDescription || null,
          itemSpecification: item.itemSpecification || null,
          itemUnit: item.itemUnit || null,
        })),
      })
    })

    revalidatePath("/proforma-invoices")
    revalidatePath(`/proforma-invoices/${id}`)
    if (data.quotationId) revalidatePath(`/quotations/${data.quotationId}`)

    return { success: true }
  } catch (error: any) {
    console.error("Update Proforma Error:", error)
    return { error: error.message || "Failed to update Proforma Invoice" }
  }
}

export async function updateProformaStatus(id: string, status: string) {
  try {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    await prisma.proformaInvoice.update({
      where: { id },
      data: { status },
    })

    revalidatePath("/proforma-invoices")
    revalidatePath(`/proforma-invoices/${id}`)
    return { success: true }
  } catch (error: any) {
    return { error: error.message || "Failed to update status" }
  }
}

export async function deleteProformaInvoices(ids: string[]) {
  try {
    const session = await auth()
    if (!session?.user) return { success: false, error: "Unauthorized" }

    await prisma.proformaInvoice.deleteMany({
      where: { id: { in: ids } },
    })

    revalidatePath("/proforma-invoices")
    revalidatePath("/quotations")
    return { success: true }
  } catch (error: any) {
    return { success: false, error: error.message || "Failed to delete Proforma Invoices" }
  }
}

export async function getQuotationForProforma(quotationId: string) {
  try {
    const session = await auth()
    if (!session?.user) return { error: "Unauthorized" }

    const quotation = await prisma.quotation.findUnique({
      where: { id: quotationId },
      include: {
        client: true,
        items: {
          include: { product: true },
        },
      },
    })

    if (!quotation) return { error: "Quotation not found" }

    return { success: true, quotation }
  } catch {
    return { error: "Failed to load quotation" }
  }
}
