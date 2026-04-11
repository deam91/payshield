"use client";

import type { Editor } from "@tiptap/react";
import { useEffect, useState } from "react";

interface SparkleButtonProps {
  editor: Editor | null;
  onClickSparkle: (selectedText: string, range: { from: number; to: number }) => void;
}

interface Position {
  top: number;
  left: number;
}

interface ButtonState {
  position: Position | null;
  visible: boolean;
}

const HIDDEN_STATE: ButtonState = { position: null, visible: false };

export function SparkleButton({ editor, onClickSparkle }: SparkleButtonProps) {
  const [{ position, visible }, setButtonState] = useState<ButtonState>(HIDDEN_STATE);

  useEffect(() => {
    if (!editor) return;
    let cancelled = false;

    function handleSelectionUpdate() {
      if (!editor || cancelled) return;
      const { from, to } = editor.state.selection;
      const text = editor.state.doc.textBetween(from, to, " ");

      if (!text.trim() || from === to) {
        setButtonState(HIDDEN_STATE);
        return;
      }

      // Get the bounding rect of the selection end
      const editorView = editor.view;
      const endCoords = editorView.coordsAtPos(to);
      const editorContainer = editorView.dom.closest("[data-ai-editor]");
      const editorRect = editorContainer?.getBoundingClientRect();

      if (!editorRect) {
        setButtonState(HIDDEN_STATE);
        return;
      }

      setButtonState({
        visible: true,
        position: {
          top: endCoords.bottom - editorRect.top + 4,
          left: endCoords.left - editorRect.left,
        },
      });
    }

    editor.on("selectionUpdate", handleSelectionUpdate);

    function handleBlur() {
      // Delay to allow click on sparkle button
      setTimeout(() => {
        if (!cancelled && !editor?.isFocused) {
          setButtonState(HIDDEN_STATE);
        }
      }, 200);
    }

    editor.on("blur", handleBlur);

    return () => {
      cancelled = true;
      editor.off("selectionUpdate", handleSelectionUpdate);
      editor.off("blur", handleBlur);
    };
  }, [editor]);

  if (!visible || !position || !editor) return null;

  function handleClick(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    if (!editor) return;
    const { from, to } = editor.state.selection;
    const text = editor.state.doc.textBetween(from, to, " ");
    if (text.trim()) {
      onClickSparkle(text, { from, to });
    }
  }

  return (
    <button
      type="button"
      onMouseDown={handleClick}
      className="absolute z-30 flex size-[26px] items-center justify-center rounded-full bg-gradient-to-br from-[#6d71e8] to-[#b8c3ff] text-[12px] shadow-[0_0_14px_rgba(184,195,255,0.4)] transition-transform hover:scale-110"
      style={{ top: position.top, left: position.left }}
      aria-label="AI edit selected text"
    >
      ✦
    </button>
  );
}
