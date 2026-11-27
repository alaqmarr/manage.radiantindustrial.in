"use client"

import { useRouter } from "next/navigation"
import React from "react"

export function ClickableRow({
  href,
  children,
  className,
}: {
  href: string
  children: React.ReactNode
  className?: string
}) {
  const router = useRouter()

  return (
    <tr
      className={className}
      onClick={(e) => {
        // Ignore clicks when user is selecting text or clicking interactive controls
        const selection = window.getSelection()?.toString()
        if (selection && selection.length > 0) return

        const target = e.target as HTMLElement
        if (
          target.closest('input, button, a, select, textarea, label, [role="button"]')
        ) {
          return
        }
        router.push(href)
      }}
    >
      {children}
    </tr>
  )
}
