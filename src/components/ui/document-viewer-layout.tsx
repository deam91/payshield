"use client"

import { cn } from "@/lib/utils"
import type { CSSProperties, ReactNode } from "react"

interface DocumentViewerLayoutProps {
  left: ReactNode
  right: ReactNode
  className?: string
}

export function DocumentViewerLayout({
  left,
  right,
  className,
}: DocumentViewerLayoutProps) {
  return (
    <div
      className={cn(
        // Escape main's p-6, fill available space
        "-mx-6 -mt-6 -mb-6",
        // Mobile: column stack, scrollable
        "flex flex-col overflow-auto",
        // Desktop: row, fixed height, no body scroll
        "lg:flex-row lg:overflow-hidden lg:h-[calc(100vh-2.5rem)]",
        className
      )}
      style={
        { "--pdf-w": "calc((100vh - 2.5rem) * 9 / 16)" } as CSSProperties
      }
    >
      {/* Left: scrollable detail panel - 1/2 width */}
      <div className="overflow-y-auto min-h-0 lg:rounded-tl-2xl lg:w-1/2 shrink-0">
        {right}
      </div>

      {/* Right: PDF panel - 2/3 width */}
      <div
        className={cn(
          // Mobile: full width, aspect ratio capped at 50vh
          "w-full aspect-[9/16] max-h-[50vh] overflow-hidden border-t border-border",
          // Desktop: 2/3 width, full height
          "lg:aspect-auto lg:max-h-none lg:h-full lg:border-t-0 lg:border-l lg:flex-1"
        )}
      >
        {left}
      </div>
    </div>
  )
}
