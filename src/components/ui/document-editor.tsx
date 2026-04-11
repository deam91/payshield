"use client"

import { cn } from "@/lib/utils"
import { Table, TableCell, TableHeader, TableRow } from "@tiptap/extension-table"
import { EditorContent, useEditor } from "@tiptap/react"
import StarterKit from "@tiptap/starter-kit"
import { useEffect, useRef, useState } from "react"

interface DocumentEditorProps {
  initialHtml: string
  onSave: (html: string) => Promise<void>
  className?: string
  onEditorReady?: (editor: import("@tiptap/react").Editor) => void
  canvasBg?: string
}

type SaveStatus = "idle" | "saving" | "saved"

export function DocumentEditor({ initialHtml, onSave, className, onEditorReady, canvasBg }: DocumentEditorProps) {
  const [saveStatus, setSaveStatus] = useState<SaveStatus>("idle")
  const debounceTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const savedTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null)
  // Keep onSave ref stable so the debounced callback never closes over a stale version
  const onSaveRef = useRef(onSave)
  useEffect(() => { onSaveRef.current = onSave }, [onSave])

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit,
      Table.configure({ resizable: false }),
      TableRow,
      TableCell,
      TableHeader,
    ],
    content: initialHtml,
    onUpdate: ({ editor: updatedEditor }) => {
      // Clear any pending debounce and saved-indicator timer
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)

      debounceTimer.current = setTimeout(async () => {
        const html = updatedEditor.getHTML()
        setSaveStatus("saving")
        try {
          await onSaveRef.current(html)
          setSaveStatus("saved")
          savedTimerRef.current = setTimeout(() => {
            setSaveStatus("idle")
          }, 2000)
        } catch {
          setSaveStatus("idle")
        }
      }, 1000)
    },
  })

  // Call onEditorReady when editor is ready
  useEffect(() => {
    if (editor && onEditorReady) {
      onEditorReady(editor)
    }
  }, [editor, onEditorReady])

  // Sync initialHtml prop changes into the editor
  useEffect(() => {
    if (!editor) return
    const current = editor.getHTML()
    if (current !== initialHtml) {
      editor.commands.setContent(initialHtml, { emitUpdate: false })
    }
  }, [editor, initialHtml])

  // Cleanup timers on unmount
  useEffect(() => {
    return () => {
      if (debounceTimer.current) clearTimeout(debounceTimer.current)
      if (savedTimerRef.current) clearTimeout(savedTimerRef.current)
    }
  }, [])

  function isActive(type: string, attrs?: Record<string, unknown>) {
    if (!editor) return false
    return editor.isActive(type, attrs)
  }

  const buttonClass = (active: boolean) =>
    cn(
      "rounded px-1.5 py-0.5 text-xs font-medium text-muted-foreground hover:bg-accent hover:text-foreground transition-colors",
      active && "bg-accent text-foreground",
    )

  return (
    <div className={cn("flex flex-col h-full bg-background rounded-tl-lg overflow-hidden", className)}>
      {/* Toolbar */}
      <div className="flex items-center gap-1 border-b border-border px-3 py-2 shrink-0">
        <button
          type="button"
          aria-label="Bold"
          className={buttonClass(isActive("bold"))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().toggleBold().run()
          }}
        >
          B
        </button>

        <button
          type="button"
          aria-label="Italic"
          className={buttonClass(isActive("italic"))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().toggleItalic().run()
          }}
        >
          <em>I</em>
        </button>

        <button
          type="button"
          aria-label="Heading 1"
          className={buttonClass(isActive("heading", { level: 1 }))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().toggleHeading({ level: 1 }).run()
          }}
        >
          H1
        </button>

        <button
          type="button"
          aria-label="Heading 2"
          className={buttonClass(isActive("heading", { level: 2 }))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().toggleHeading({ level: 2 }).run()
          }}
        >
          H2
        </button>

        <button
          type="button"
          aria-label="Heading 3"
          className={buttonClass(isActive("heading", { level: 3 }))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().toggleHeading({ level: 3 }).run()
          }}
        >
          H3
        </button>

        <button
          type="button"
          aria-label="Bullet list"
          className={buttonClass(isActive("bulletList"))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().toggleBulletList().run()
          }}
        >
          •
        </button>

        <button
          type="button"
          aria-label="Ordered list"
          className={buttonClass(isActive("orderedList"))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().toggleOrderedList().run()
          }}
        >
          1.
        </button>

        <button
          type="button"
          aria-label="Horizontal rule"
          className={buttonClass(isActive("horizontalRule"))}
          onMouseDown={(e) => {
            e.preventDefault()
            editor?.chain().focus().setHorizontalRule().run()
          }}
        >
          -
        </button>

        {/* Save indicator */}
        <span className="ml-auto text-xs text-muted-foreground">
          {saveStatus === "saving" && "Saving\u2026"}
          {saveStatus === "saved" && "Saved \u2713"}
        </span>
      </div>

      {/* Editor content area - grey canvas with centred white "paper" */}
      <div className={cn("flex-1 overflow-y-auto p-8", canvasBg ?? "bg-[#f0f0f0] dark:bg-neutral-700")}>
        <div className="mx-auto max-w-[680px] min-h-full bg-white shadow-[0_2px_12px_rgba(0,0,0,0.12)] rounded-sm text-neutral-900" style={{ colorScheme: "light" }}>
          <EditorContent
            editor={editor}
            className="[&_.tiptap]:outline-none [&_.tiptap]:min-h-[calc(100vh-10rem)] [&_.tiptap]:px-12 [&_.tiptap]:pt-10 [&_.tiptap]:pb-16 [&_.tiptap]:prose [&_.tiptap]:prose-sm [&_.tiptap]:max-w-none"
          />
        </div>
      </div>
    </div>
  )
}
