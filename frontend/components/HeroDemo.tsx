"use client";

import { useEffect, useState } from "react";

/**
 * HeroDemo - the page's signature element.
 * Performs the product's core promise in a loop: a raw data table
 * dissolves into a typed question, then resolves into a plain-English
 * answer + a small chart. Not a screenshot - an actual transformation.
 */

const QUESTION = "Which region made the most money last month?";

type Phase = "table" | "typing" | "answer";

export function HeroDemo() {
  const [phase, setPhase] = useState<Phase>("table");
  const [typed, setTyped] = useState("");

  useEffect(() => {
    let cancelled = false;
    let typeInterval: ReturnType<typeof setInterval>;

    async function runLoop() {
      while (!cancelled) {
        setPhase("table");
        setTyped("");
        await wait(1400);
        if (cancelled) return;

        setPhase("typing");
        await new Promise<void>((resolve) => {
          let i = 0;
          typeInterval = setInterval(() => {
            i++;
            setTyped(QUESTION.slice(0, i));
            if (i >= QUESTION.length) {
              clearInterval(typeInterval);
              resolve();
            }
          }, 35);
        });
        await wait(500);
        if (cancelled) return;

        setPhase("answer");
        await wait(2600);
        if (cancelled) return;
      }
    }

    function wait(ms: number) {
      return new Promise<void>((resolve) => setTimeout(resolve, ms));
    }

    runLoop();
    return () => {
      cancelled = true;
      clearInterval(typeInterval);
    };
  }, []);

  return (
    <div className="glow-card rounded-2xl p-1 shadow-2xl shadow-black/50">
      <div className="rounded-xl bg-bg/60 p-5 min-h-[280px] flex flex-col">
        {/* Window dots - minimal chrome, not a full browser mockup */}
        <div className="flex items-center gap-1.5 mb-4">
          <span className="w-2 h-2 rounded-full bg-border-strong" />
          <span className="w-2 h-2 rounded-full bg-border-strong" />
          <span className="w-2 h-2 rounded-full bg-border-strong" />
        </div>

        <div className="flex-1 flex flex-col justify-center">
          {phase === "table" && <DataTableView />}
          {phase === "typing" && <TypingView typed={typed} />}
          {phase === "answer" && <AnswerView />}
        </div>
      </div>
    </div>
  );
}

function DataTableView() {
  const rows = [
    ["ORD-2291", "North", "$12,400"],
    ["ORD-2292", "East", "$8,150"],
    ["ORD-2293", "South", "$19,820"],
    ["ORD-2294", "West", "$6,330"],
    ["ORD-2295", "South", "$14,005"],
  ];
  return (
    <div className="font-data text-xs animate-[fadeup_0.4s_ease-out]">
      <div className="grid grid-cols-3 gap-2 text-text-muted pb-2 border-b border-border mb-2">
        <span>order_id</span>
        <span>region</span>
        <span>revenue</span>
      </div>
      {rows.map((row, i) => (
        <div
          key={i}
          className="grid grid-cols-3 gap-2 py-1.5 text-text-secondary tabular-nums"
        >
          <span>{row[0]}</span>
          <span>{row[1]}</span>
          <span>{row[2]}</span>
        </div>
      ))}
    </div>
  );
}

function TypingView({ typed }: { typed: string }) {
  return (
    <div className="flex items-center gap-2">
      <span className="text-data text-lg leading-none">›</span>
      <p className="font-data text-sm text-text-primary">
        {typed}
        <span className="inline-block w-[2px] h-4 bg-accent ml-0.5 align-middle animate-[cellpulse_0.8s_ease-in-out_infinite]" />
      </p>
    </div>
  );
}

function AnswerView() {
  const bars = [
    { label: "North", value: 45, color: "var(--color-data)" },
    { label: "East", value: 28, color: "var(--color-violet)" },
    { label: "South", value: 100, color: "var(--color-success)" },
    { label: "West", value: 22, color: "var(--color-data)" },
  ];
  return (
    <div className="animate-[fadeup_0.4s_ease-out]">
      <p className="text-text-primary text-sm mb-4 leading-relaxed">
        <span className="text-success font-medium">South</span> made the most
        revenue last month at{" "}
        <span className="font-data text-text-primary">$33,825</span>.
      </p>
      <div className="flex items-end gap-3 h-16">
        {bars.map((bar) => (
          <div key={bar.label} className="flex flex-col items-center gap-1.5 flex-1">
            <div
              className="w-full rounded-t-sm transition-all"
              style={{
                height: `${bar.value}%`,
                background: bar.color,
                opacity: bar.label === "South" ? 1 : 0.5,
              }}
            />
            <span className="text-[10px] text-text-muted">{bar.label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

