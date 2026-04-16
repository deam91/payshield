# AI Contract Editor — Design Spec

## Context

The contract creation wizard has a 5-step flow ending with a review step (Tab 05) where users edit the final contract in a TipTap document editor. Currently the only AI integration in contracts is a post-creation plain-language summary (Pro tier). There is no AI assistance during the editing/review phase itself.

This feature adds two AI interaction points to the review step so users can request contract changes conversationally — either broadly via a chat panel or precisely via text selection.

## Architecture: Hybrid Popover → Panel

Two entry points, one destination:

1. **Floating chat button** (bottom-right of document area) — opens a slide-up chat panel for general contract-wide requests
2. **Sparkle button** (✦, circular gradient, appears below selected text anchored at the end of the last word) — clicking opens a minimal popover with just a text input; submitting routes the request to the chat panel where the suggestion appears

All AI suggestions appear in the chat panel with Accept/Reject controls. Accepting applies the change to the TipTap editor as a single undoable transaction (Ctrl+Z support). Rejecting dismisses the suggestion. The chat keeps a short conversation history (last ~5 exchanges for context).

## Components

### 1. `AiChatPanel`

- **Location:** `src/components/contracts/ai-chat-panel.tsx`
- **Trigger:** Floating gradient button (bottom-right corner of the review step container)
- **Panel:** Slides up from the button, absolute-positioned within the review step, max-width ~380px
- **Header:** "✦ contract assistant" label + message count
- **Messages:** Scrollable list showing:
  - User messages (general requests styled normally)
  - User messages from sparkle (tagged "• selected text" with the excerpt shown as a quoted block)
  - Assistant messages with suggested text in a highlighted block + Accept/Reject buttons
  - Accepted suggestions show "✓ accepted" badge; rejected show "✕ rejected"
- **Input:** Text input + arrow icon submit button (→)
- **State:** Array of `ChatMessage` objects kept in component state (not persisted to DB)
- **Props:** `editor: Editor` (TipTap instance), `getContractHtml: () => string`, `isOpen: boolean`, `onOpenChange: (open: boolean) => void`

### 2. `SparkleButton`

- **Location:** `src/components/contracts/sparkle-button.tsx`
- **Appearance:** 26px circular button with `linear-gradient(135deg, primary, primary-light)` and glow shadow
- **Icon:** ✦ character
- **Position:** Below the text selection, anchored at the trailing edge of the last word in the selection
- **Visibility:** Appears when text is selected in the editor; dismissed when clicking outside or when selection is cleared
- **Implementation:** TipTap `BubbleMenu`-style approach — listen to editor selection changes, compute position from the selection's bounding rect (bottom + end of last range)

### 3. `SparklePopover`

- **Location:** `src/components/contracts/sparkle-popover.tsx`
- **Trigger:** Clicking the sparkle button
- **Content:**
  - "// edit selected text" mono label
  - Quoted excerpt of the selected text (truncated if long)
  - Text input + arrow icon submit button
- **Behavior:** On submit, closes the popover, opens the chat panel, and adds a message tagged with the selected text context
- **Dismiss:** Clicking outside or pressing Escape

### 4. `AiContractProvider` (state coordinator)

- **Location:** `src/components/contracts/ai-contract-provider.tsx`
- **Purpose:** React context that coordinates state between the chat panel, sparkle button, and sparkle popover
- **State managed:**
  - `messages: ChatMessage[]` — conversation history
  - `isLoading: boolean` — AI request in progress
  - `isPanelOpen: boolean` — chat panel visibility
  - `selectedText: string | null` — current text selection for sparkle flow
  - `selectedRange: { from: number; to: number } | null` — TipTap position range of selected text
- **Methods:**
  - `sendMessage(text: string, selectedText?: string, selectedRange?: { from, to })` — sends request to AI API
  - `acceptSuggestion(messageId: string)` — applies suggestion to editor
  - `rejectSuggestion(messageId: string)` — marks suggestion as rejected

## API Endpoint

### `POST /api/contracts/ai-edit`

- **File:** `src/app/api/contracts/ai-edit/route.ts`
- **Auth:** Requires authenticated user
- **Tier gate:** `canUseAiSummary(tier)` (reuse existing Pro check)
- **Request body:**
  ```ts
  {
    contract_html: string       // full current contract content
    prompt: string              // user's request
    selected_text?: string      // the specific text to modify (sparkle flow)
    history?: { role: "user" | "assistant"; content: string }[]  // last ~5 messages
  }
  ```
- **System prompt:** Instructs the AI to:
  - Act as a contract editing assistant for freelancers
  - Return ONLY the replacement text (for selection edits) or the specific section changes (for general edits)
  - Keep legal language professional but clear
  - Not change anything the user didn't ask about
- **Response:**
  ```ts
  {
    suggestion: string          // the suggested replacement/new text
    description: string         // brief explanation of what changed
  }
  ```
- **Provider:** OpenRouter with `google/gemma-4-31b-it:free` (same as summary endpoint)
- **Timeout:** 30 seconds (AbortController)

## Loading & Freeze State

When an AI request is in progress:

1. The document editor gets an overlay: semi-transparent dark background with blur, spinner, "generating suggestion..." text, and timeout indicator
2. The editor becomes non-interactive (`pointer-events: none` on the editor content area)
3. The chat panel input is disabled
4. If the request times out (30s), the overlay clears, an error message appears in the chat, and the editor becomes interactive again

## Undo Support

When a suggestion is accepted:

1. The replacement is applied via a single TipTap transaction: `editor.chain().focus().deleteRange(range).insertContentAt(range.from, newContent).run()`
2. For general (non-selection) edits, the AI returns the full updated section — the provider identifies the changed section by diffing against the current content and applies the replacement
3. TipTap's built-in undo history treats the entire replacement as one step, so Ctrl+Z reverts the whole change

## Document View Background

The document editor canvas background in the review step changes from the current grey (`dark:bg-neutral-700`) to match the card background (`bg-surface-low` / `#111113`). This means:
- Remove the grey canvas wrapper
- The white document paper sits directly on the card's `surface-low` background
- Toolbar and paper styling remain unchanged

## Integration into Review Step

The review step in `contract-form.tsx` (lines 1007-1051) wraps the `DocumentEditor` with the `AiContractProvider` and adds:
- `AiChatPanel` (absolute-positioned within the review container)
- `SparkleButton` + `SparklePopover` (managed by TipTap selection events)
- Loading overlay (conditional on `isLoading` from provider)

The `DocumentEditor` component itself does NOT change — the AI components wrap around it. The editor instance is accessed via a new `editorRef` callback prop or by lifting the `useEditor` hook.

## Types

```ts
interface ChatMessage {
  id: string
  role: "user" | "assistant"
  content: string
  selectedText?: string           // if from sparkle flow
  selectedRange?: { from: number; to: number }
  suggestion?: string             // AI's suggested replacement
  description?: string            // AI's explanation
  status?: "pending" | "accepted" | "rejected"
  timestamp: number
}
```

## Files to Create

| File | Purpose |
|------|---------|
| `src/components/contracts/ai-contract-provider.tsx` | State context coordinating all AI interactions |
| `src/components/contracts/ai-chat-panel.tsx` | Chat panel UI with message history + accept/reject |
| `src/components/contracts/sparkle-button.tsx` | Selection-anchored ✦ button |
| `src/components/contracts/sparkle-popover.tsx` | Minimal input popover triggered by sparkle |
| `src/app/api/contracts/ai-edit/route.ts` | AI editing endpoint |

## Files to Modify

| File | Change |
|------|--------|
| `src/components/contracts/contract-form.tsx` | Wrap review step with `AiContractProvider`, add AI components, expose editor instance |
| `src/components/ui/document-editor.tsx` | Add `onEditorReady?: (editor: Editor) => void` callback prop to expose editor instance; change canvas bg to surface-low in review context |

## Verification

1. **Create a new contract** through the wizard to reach the review step
2. **Floating chat:** Click the chat button → type a request → verify loading overlay appears → verify suggestion shows with Accept/Reject → Accept and verify text changes in editor → Ctrl+Z to undo
3. **Sparkle flow:** Select text in the editor → verify ✦ button appears below at end of last word → click it → verify popover with excerpt → type request → verify it routes to chat panel → Accept and verify only selected text is replaced → Ctrl+Z to undo
4. **Reject:** Send a request → Reject the suggestion → verify document is unchanged
5. **History:** Send multiple requests → verify short history is maintained and influences AI context
6. **Timeout:** Test with a slow/failing AI response → verify 30s timeout → overlay clears → error in chat
7. **Dismiss:** Select text → sparkle appears → click outside → sparkle disappears
8. **Tier gate:** Test with a free-tier user → verify 403 and appropriate UI feedback
