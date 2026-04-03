"use client";

import { Button } from "@/components/ui/button";
import {
  ClipboardDocumentIcon,
  CommandLineIcon,
  SparklesIcon,
} from "@heroicons/react/24/outline";
import { useState } from "react";
import { toast } from "sonner";

const CLIENTS = [
  { id: "claude-code", label: "Claude Code" },
  { id: "vscode", label: "VS Code" },
  { id: "cursor", label: "Cursor" },
  { id: "windsurf", label: "Windsurf" },
] as const;

type ClientId = (typeof CLIENTS)[number]["id"];

function getMcpUrl() {
  return typeof window !== "undefined"
    ? `${window.location.origin}/api/mcp`
    : "/api/mcp";
}

function getConfigForClient(clientId: ClientId): {
  config: string;
  hint: string;
  isCommand: boolean;
  fileName: string;
} {
  const mcpUrl = getMcpUrl();

  switch (clientId) {
    case "claude-code":
      return {
        config: `claude mcp add-json payshield '${JSON.stringify({ type: "url", url: mcpUrl })}'`,
        hint: "Run this in your terminal. Claude Code will open a browser for you to log in and authorize access.",
        isCommand: true,
        fileName: "Terminal",
      };
    case "vscode":
      return {
        config: JSON.stringify(
          {
            mcpServers: {
              payshield: {
                type: "http",
                url: mcpUrl,
              },
            },
          },
          null,
          2
        ),
        hint: "Add to .vscode/mcp.json in your project, or open Command Palette → \"MCP: Open User Configuration\" for global access.",
        isCommand: false,
        fileName: ".vscode/mcp.json",
      };
    case "cursor":
      return {
        config: JSON.stringify(
          {
            mcpServers: {
              payshield: {
                url: mcpUrl,
              },
            },
          },
          null,
          2
        ),
        hint: "Add to .cursor/mcp.json in your project root, or ~/.cursor/mcp.json for global access.",
        isCommand: false,
        fileName: ".cursor/mcp.json",
      };
    case "windsurf":
      return {
        config: JSON.stringify(
          {
            mcpServers: {
              payshield: {
                serverUrl: mcpUrl,
              },
            },
          },
          null,
          2
        ),
        hint: "Add to ~/.codeium/windsurf/mcp_config.json, or open Windsurf Settings → MCP.",
        isCommand: false,
        fileName: "mcp_config.json",
      };
  }
}

export function AiAssistantSection() {
  const [activeClient, setActiveClient] = useState<ClientId>("claude-code");
  const { config, hint, isCommand, fileName } =
    getConfigForClient(activeClient);

  function handleCopy() {
    navigator.clipboard.writeText(config);
    toast.success(
      isCommand ? "Command copied to clipboard" : "Config copied to clipboard"
    );
  }

  return (
    <section id="ai-assistant" className="rounded-xl border bg-card p-6 scroll-mt-6">
      <div className="mb-4 flex items-center gap-2">
        <SparklesIcon className="size-4 text-primary" />
        <h2 className="text-lg font-semibold">AI Assistant</h2>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        Connect AI assistants like Claude Code, VS Code, or Cursor to manage
        your PayShield account via MCP.
      </p>

      <div className="space-y-4">
        {/* Client tabs */}
        <div className="flex gap-1 rounded-lg border bg-muted/50 p-1">
          {CLIENTS.map((client) => (
            <button
              key={client.id}
              onClick={() => setActiveClient(client.id)}
              className={`flex-1 rounded-md px-3 py-1.5 text-xs font-medium transition-colors ${
                activeClient === client.id
                  ? "bg-background text-foreground shadow-sm"
                  : "text-muted-foreground hover:text-foreground"
              }`}
            >
              {client.label}
            </button>
          ))}
        </div>

        {/* Config block */}
        <div className="relative rounded-lg border bg-muted/30">
          <div className="flex items-center justify-between border-b px-3 py-2">
            <div className="flex items-center gap-1.5">
              {isCommand ? (
                <CommandLineIcon className="size-3.5 text-muted-foreground" />
              ) : (
                <span className="text-xs text-muted-foreground">JSON</span>
              )}
              <span className="text-xs text-muted-foreground">{fileName}</span>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="h-6 gap-1 px-2 text-xs"
              onClick={handleCopy}
            >
              <ClipboardDocumentIcon className="size-3" />
              Copy
            </Button>
          </div>
          <pre className="overflow-x-auto p-3 text-xs leading-relaxed">
            <code className="font-mono text-foreground">{config}</code>
          </pre>
        </div>

        {/* Hint */}
        <p className="text-xs text-muted-foreground">{hint}</p>

        {/* How it works */}
        <div className="rounded-lg border border-dashed border-border p-4">
          <p className="mb-2 text-sm font-medium">How it works</p>
          <ol className="space-y-1 text-xs text-muted-foreground list-decimal list-inside">
            <li>Add the config above to your AI assistant</li>
            <li>Your assistant will open a browser for you to log in</li>
            <li>Approve access on the consent screen</li>
            <li>Done — start managing PayShield with natural language</li>
          </ol>
        </div>
      </div>
    </section>
  );
}
