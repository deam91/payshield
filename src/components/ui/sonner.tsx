"use client"

import { useTheme } from "next-themes"
import { Toaster as Sonner, type ToasterProps } from "sonner"
import { CheckCircleIcon, InformationCircleIcon, ExclamationTriangleIcon, XCircleIcon, ArrowPathIcon } from "@heroicons/react/24/outline"

const Toaster = ({ ...props }: ToasterProps) => {
  const { theme = "system" } = useTheme()

  return (
    <Sonner
      theme={theme as ToasterProps["theme"]}
      className="toaster group"
      icons={{
        success: <CheckCircleIcon className="size-4" />,
        info: <InformationCircleIcon className="size-4" />,
        warning: <ExclamationTriangleIcon className="size-4" />,
        error: <XCircleIcon className="size-4" />,
        loading: <ArrowPathIcon className="size-4 animate-spin" />,
      }}
      style={
        {
          "--normal-bg": "var(--popover)",
          "--normal-text": "var(--popover-foreground)",
          "--normal-border": "var(--border)",
          "--border-radius": "var(--radius)",
        } as React.CSSProperties
      }
      toastOptions={{
        classNames: {
          toast:
            "cn-toast group !rounded-md !border !border-border/60 !bg-background/95 !backdrop-blur-sm !font-[family-name:var(--font-tech-mono)] !text-[11px] border-l-2",
          title: "!font-semibold !uppercase !tracking-widest !text-[10px]",
          description: "!text-muted-foreground/80 !text-[10px] !uppercase !tracking-widest",
          actionButton:
            "!rounded-sm !border !border-border/60 !bg-background/60 !px-2 !py-0.5 !font-[family-name:var(--font-tech-mono)] !text-[9px] !uppercase !tracking-widest !text-foreground",
          cancelButton:
            "!rounded-sm !border !border-border/60 !bg-background/60 !px-2 !py-0.5 !font-[family-name:var(--font-tech-mono)] !text-[9px] !uppercase !tracking-widest !text-muted-foreground",
          success: "!border-l-tertiary/70 [&_[data-icon]]:!text-tertiary",
          info: "!border-l-primary/70 [&_[data-icon]]:!text-primary",
          warning: "!border-l-amber-500/70 [&_[data-icon]]:!text-amber-500",
          error: "!border-l-destructive/70 [&_[data-icon]]:!text-destructive",
          loading: "!border-l-primary/50 [&_[data-icon]]:!text-primary",
        },
      }}
      {...props}
    />
  )
}

export { Toaster }
