"use client";

import { Fragment, useCallback, useEffect, useRef, useState } from "react";

const ARROW_COLOR = "rgba(184, 195, 255, 0.35)";

const STEPS = [
  { id: "proposal", n: "01", label: "proposal", action: "pitch the work" },
  { id: "contract", n: "02", label: "contract", action: "sign the deal" },
  { id: "project", n: "03", label: "project", action: "track milestones" },
  { id: "timer", n: "04", label: "timer", action: "log the hours" },
  { id: "invoice", n: "05", label: "invoice", action: "bill the work" },
  { id: "payment", n: "06", label: "payment", action: "get paid" },
];

function StepCard({ n, label, action }: { n: string; label: string; action: string }) {
  return (
    <div className="flex w-[7.5rem] flex-col rounded-lg border border-border/60 bg-surface-low/40 p-3">
      <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary/70">
        {n}
      </span>
      <span className="mt-1 text-sm font-semibold">{label}</span>
      <span className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] text-muted-foreground">
        {action}
      </span>
    </div>
  );
}

/** Shared SVG defs for arrowhead markers */
function ArrowDefs() {
  return (
    <svg width="0" height="0" className="absolute">
      <defs>
        <marker
          id="wf-arrow"
          viewBox="0 0 6 5"
          refX="5"
          refY="2.5"
          markerWidth="6"
          markerHeight="5"
          orient="auto"
        >
          <path d="M0,0.5 L5,2.5 L0,4.5" fill={ARROW_COLOR} />
        </marker>
        <marker
          id="wf-arrow-bi"
          viewBox="0 0 6 5"
          refX="5"
          refY="2.5"
          markerWidth="6"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0,0.5 L5,2.5 L0,4.5" fill={ARROW_COLOR} />
        </marker>
      </defs>
    </svg>
  );
}

/** Varied right-pointing arrows — clean arcs with different curvature */
const RIGHT_CURVES = [
  "M 2,12 C 14,4 34,4 46,12", // upward arc
  "M 2,12 C 14,20 34,20 46,12", // downward arc
];

function ArrowRight({ variant = 0 }: { variant?: number }) {
  const d = RIGHT_CURVES[variant % RIGHT_CURVES.length];
  return (
    <svg viewBox="0 0 48 24" className="h-6 w-12 shrink-0 self-center">
      <path d={d} stroke={ARROW_COLOR} fill="none" strokeWidth="1.5" markerEnd="url(#wf-arrow)" />
    </svg>
  );
}

/** Bidirectional dashed horizontal arrow */
function ArrowBi() {
  return (
    <svg viewBox="0 0 48 24" className="h-6 w-12 shrink-0 self-center">
      <path
        d="M 4,12 C 16,4 32,4 44,12"
        stroke={ARROW_COLOR}
        fill="none"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        markerStart="url(#wf-arrow-bi)"
        markerEnd="url(#wf-arrow-bi)"
      />
    </svg>
  );
}

/** Varied left-pointing arrows — clean arcs */
const LEFT_CURVES = [
  "M 46,12 C 34,4 14,4 2,12", // upward arc
  "M 46,12 C 34,20 14,20 2,12", // downward arc
];

function ArrowLeft({ variant = 0, dashed }: { variant?: number; dashed?: boolean }) {
  const d = LEFT_CURVES[variant % LEFT_CURVES.length];
  return (
    <svg viewBox="0 0 48 24" className="h-6 w-12 shrink-0 self-center">
      <path
        d={d}
        stroke={ARROW_COLOR}
        fill="none"
        strokeWidth="1.5"
        strokeDasharray={dashed ? "4 3" : undefined}
        markerEnd="url(#wf-arrow)"
      />
    </svg>
  );
}

/** Vertical straight dashed bidirectional arrow */
function ArrowDownBi() {
  return (
    <svg viewBox="0 0 24 40" className="h-11 w-6">
      <path
        d="M 12,0 L 12,42"
        stroke={ARROW_COLOR}
        fill="none"
        strokeWidth="1.5"
        strokeDasharray="4 3"
        markerStart="url(#wf-arrow-bi)"
        markerEnd="url(#wf-arrow-bi)"
      />
    </svg>
  );
}

export function WorkflowDiagram() {
  const topRow = STEPS.slice(0, 4);
  const desktopRef = useRef<HTMLDivElement>(null);
  const projectRef = useRef<HTMLDivElement>(null);
  const invoiceRef = useRef<HTMLDivElement>(null);
  const [crossPath, setCrossPath] = useState("");

  const updateCrossArrow = useCallback(() => {
    const container = desktopRef.current;
    const projectEl = projectRef.current;
    const invoiceEl = invoiceRef.current;
    if (!container || !projectEl || !invoiceEl) return;

    const cr = container.getBoundingClientRect();
    const pr = projectEl.getBoundingClientRect();
    const ir = invoiceEl.getBoundingClientRect();

    // project bottom-center → invoice top-center, curving left to avoid timer↓invoice
    const sx = pr.left + pr.width / 2 - cr.left + 50;
    const sy = pr.bottom - cr.top + 2;
    const ex = ir.left + ir.width / 2 - cr.left - 40;
    const ey = ir.top - cr.top - 4;
    setCrossPath(`M ${sx},${sy} L ${ex},${ey}`);
  }, []);

  useEffect(() => {
    updateCrossArrow();
    window.addEventListener("resize", updateCrossArrow);
    return () => window.removeEventListener("resize", updateCrossArrow);
  }, [updateCrossArrow]);

  return (
    <div className="relative overflow-hidden rounded-xl border border-border/60 bg-background/60 p-6 backdrop-blur-xl sm:p-8">
      <ArrowDefs />

      <div className="mb-5 font-[family-name:var(--font-tech-mono)] text-[10px] uppercase tracking-widest text-muted-foreground">
        // workflow · freelance lifecycle
      </div>

      {/* Desktop */}
      <div ref={desktopRef} className="relative hidden sm:block">
        {/* Top row: proposal → contract → project ↔ timer */}
        <div className="flex items-center gap-1">
          {topRow.map((step, i) => (
            <Fragment key={step.id}>
              <div ref={step.id === "project" ? projectRef : undefined}>
                <StepCard {...step} />
              </div>
              {i < topRow.length - 1 &&
                (i === 2 ? <ArrowBi /> : <ArrowRight variant={i} />)}
            </Fragment>
          ))}
        </div>

        {/* Vertical arrow from timer down to invoice */}
        <div className="ml-auto flex w-[7.5rem] justify-center py-1">
          <ArrowDownBi />
        </div>

        {/* Bottom row RTL: escalation ←-- payment ← invoice */}
        <div className="ml-auto flex w-fit items-center gap-1">
          <div className="flex w-[11rem] flex-col rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
            <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary">
              escalation
            </span>
            <span className="mt-1 text-sm font-semibold">demand letter loop</span>
            <span className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] text-muted-foreground">
              5-stage auto-chase
            </span>
          </div>
          <div className="relative shrink-0 self-center">
            <ArrowLeft variant={1} dashed />
            <span className="absolute -bottom-3.5 left-1/2 -translate-x-1/2 whitespace-nowrap font-[family-name:var(--font-tech-mono)] text-[8px] uppercase tracking-widest text-primary/50">
              if late
            </span>
          </div>
          <StepCard n="06" label="payment" action="get paid" />
          <ArrowLeft />
          <div ref={invoiceRef}>
            <StepCard n="05" label="invoice" action="bill the work" />
          </div>
        </div>

        {/* Cross-row arrow: project ↔ invoice (dashed, bidirectional) */}
        {crossPath && (
          <svg className="pointer-events-none absolute inset-0 h-full w-full overflow-visible">
            <path
              d={crossPath}
              stroke={ARROW_COLOR}
              fill="none"
              strokeWidth="1.5"
              strokeDasharray="4 3"
              markerStart="url(#wf-arrow-bi)"
              markerEnd="url(#wf-arrow-bi)"
            />
          </svg>
        )}
      </div>

      {/* Mobile — vertical stack */}
      <div className="sm:hidden">
        <div className="flex flex-col items-start gap-2">
          {STEPS.map((step, i) => (
            <Fragment key={step.id}>
              <div className="flex items-center gap-1 rounded-lg border border-border/60 bg-surface-low/40 p-3">
                <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary/70">
                  {step.n}
                </span>
                <div>
                  <span className="text-sm font-semibold">{step.label}</span>
                  <span className="ml-2 font-[family-name:var(--font-tech-mono)] text-[9px] text-muted-foreground">
                    {step.action}
                  </span>
                </div>
              </div>
              {i < STEPS.length - 1 && (
                <div className="flex justify-center pl-4">
                  <svg viewBox="0 0 24 20" className="h-5 w-6">
                    <path
                      d="M 12,2 C 18,7 6,13 12,18"
                      stroke={ARROW_COLOR}
                      fill="none"
                      strokeWidth="1.5"
                      markerEnd="url(#wf-arrow)"
                    />
                  </svg>
                </div>
              )}
            </Fragment>
          ))}
          {/* Escalation after payment */}
          <div className="flex justify-center pl-4">
            <svg viewBox="0 0 24 20" className="h-5 w-6">
              <path
                d="M 12,2 C 18,7 6,13 12,18"
                stroke={ARROW_COLOR}
                fill="none"
                strokeWidth="1.5"
                strokeDasharray="4 3"
                markerEnd="url(#wf-arrow)"
              />
            </svg>
          </div>
          <div className="rounded-lg border border-dashed border-primary/40 bg-primary/5 p-3">
            <span className="font-[family-name:var(--font-tech-mono)] text-[9px] uppercase tracking-widest text-primary">
              if late · escalation
            </span>
            <div className="mt-1 text-sm font-semibold">demand letter loop</div>
            <div className="mt-0.5 font-[family-name:var(--font-tech-mono)] text-[9px] text-muted-foreground">
              5-stage auto-chase
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
