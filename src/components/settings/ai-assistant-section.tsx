"use client";

import { useState } from "react";
import { toast } from "sonner";
import { TerminalCard, WindowChrome } from "@/components/shared/terminal";
import { cn } from "@/lib/utils";

const CLIENTS = [
  { id: "claude-code", label: "claude_code" },
  { id: "vscode", label: "vs_code" },
  { id: "cursor", label: "cursor" },
  { id: "windsurf", label: "windsurf" },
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
        fileName: "terminal",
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
        hint: 'Add to .vscode/mcp.json in your project, or open Command Palette → "MCP: Open User Configuration" for global access.',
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
  const { config, hint, isCommand, fileName } = getConfigForClient(activeClient);

  function handleCopy() {
    navigator.clipboard.writeText(config);
    toast.success(
      isCommand ? "Command copied to clipboard" : "Config copied to clipboard"
    );
  }

  return (
    <section id="ai-assistant" className="scroll-mt-6">
      <TerminalCard>
        <WindowChrome
          title="~/payshield/settings/ai_assistant"
          tag="mcp"
          tagTone="primary"
        />
        <div className="space-y-4 p-5">
          <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground/70">
            // connect_ai_clients_to_manage_payshield_via_mcp
          </p>

          {/* Client tab chips */}
          <div className="flex flex-wrap gap-2">
            {CLIENTS.map((client) => {
              const active = activeClient === client.id;
              return (
                <button
                  key={client.id}
                  type="button"
                  onClick={() => setActiveClient(client.id)}
                  className={cn(
                    "rounded-md border px-3 py-1.5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest transition-colors",
                    active
                      ? "border-primary/60 bg-primary/10 text-primary"
                      : "border-border/60 bg-background/40 text-muted-foreground hover:border-border hover:bg-background hover:text-foreground"
                  )}
                >
                  {active ? `[*] ${client.label}` : client.label}
                </button>
              );
            })}
          </div>

          {/* Config block */}
          <div className="overflow-hidden rounded-md border border-border/60 bg-background/60">
            <div className="flex items-center justify-between border-b border-border/60 bg-background/40 px-3 py-2">
              <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground">
                {isCommand ? "// shell" : "// json"} · {fileName}
              </span>
              <button
                type="button"
                onClick={handleCopy}
                className="inline-flex items-center gap-1.5 rounded-sm border border-border/60 bg-background/60 px-2 py-1 font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground transition-all hover:border-border hover:bg-background hover:text-foreground"
              >
                $ copy
                <span aria-hidden>↗</span>
              </button>
            </div>
            <pre className="overflow-x-auto p-3 font-[family-name:var(--font-tech-mono)] text-[10px] leading-relaxed text-foreground/90">
              <code>{config}</code>
            </pre>
          </div>

          {/* Hint */}
          <p className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-muted-foreground/60">
            // {hint}
          </p>

          {/* How it works */}
          <div className="rounded-md border border-dashed border-border/60 bg-background/20 p-4 space-y-2">
            <p className="font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-foreground/80">
              // how_it_works
            </p>
            <ol className="font-[family-name:var(--font-tech-mono)] text-[10px] tracking-wide text-muted-foreground/80 space-y-1">
              <li>[01] add the config above to your ai client</li>
              <li>[02] your client opens a browser for you to log in</li>
              <li>[03] approve access on the consent screen</li>
              <li>[04] start managing payshield with natural language</li>
            </ol>
          </div>

        </div>
      </TerminalCard>
    </section>
  );
}
