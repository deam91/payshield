"use client"

import type { ReactNode, CSSProperties } from "react"
import { cn } from "@/lib/utils"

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
      {/* Left: PDF panel — portrait 9:16 */}
      <div
        className={cn(
          // Mobile: full width, aspect ratio capped at 50vh
          "w-full aspect-[9/16] max-h-[50vh] shrink-0 overflow-hidden border-b border-border",
          // Desktop: width from CSS var, full height — rounded top-left matches layout shell
          "lg:aspect-auto lg:max-h-none lg:h-full lg:border-b-0 lg:border-r lg:w-(--pdf-w) lg:rounded-tl-2xl"
        )}
      >
        {left}
      </div>

      {/* Right: scrollable detail panel */}
      <div className="flex-1 overflow-y-auto min-h-0">
        {right}
      </div>
    </div>
  )
}
