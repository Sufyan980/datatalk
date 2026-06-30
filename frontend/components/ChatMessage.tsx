"use client";

import { useState } from "react";
import { AskResponse } from "@/lib/api";
import { ResultView } from "./ResultView";
import { DataCellLoader } from "./DataCellLoader";

export type ChatMessage =
  | { role: "user"; text: string }
  | { role: "assistant"; status: "loading"; loadingLabel: string }
  | { role: "assistant"; status: "error"; message: string }
  | { role: "assistant"; status: "done"; result: AskResponse };

export function ChatMessageBubble({ message }: { message: ChatMessage }) {
  if (message.role === "user") {
    return (
      <div className="flex justify-end">
        <div className="bg-accent text-white rounded-2xl rounded-tr-sm px-4 py-2.5 max-w-[80%] text-sm">
          {message.text}
        </div>
      </div>
    );
  }

  if (message.status === "loading") {
    return (
      <div className="flex justify-start">
        <div className="glow-card rounded-2xl rounded-tl-sm px-4 py-3 max-w-[80%] flex items-center gap-2.5">
          <DataCellLoader className="text-accent" />
          <span className="text-text-secondary text-sm">{message.loadingLabel}</span>
        </div>
      </div>
    );
  }

  if (message.status === "error") {
    return (
      <div className="flex justify-start">
        <div className="bg-error/10 border border-error/30 rounded-2xl rounded-tl-sm px-4 py-3 max-w-[80%]">
          <p className="text-error text-sm">{message.message}</p>
        </div>
      </div>
    );
  }

  // status === "done"
  return (
    <div className="flex justify-start">
      <div className="glow-card rounded-2xl rounded-tl-sm px-4 py-4 max-w-[85%] w-full">
        <p className="text-text-primary text-sm mb-3">{message.result.answer_explanation}</p>

        <ResultView
          columns={message.result.columns}
          rows={message.result.rows}
          chartType={message.result.chart_type}
          chartXKey={message.result.chart_x_key}
          chartYKey={message.result.chart_y_key}
        />

        <SqlDisclosure sql={message.result.sql} />
      </div>
    </div>
  );
}

function SqlDisclosure({ sql }: { sql: string }) {
  const [open, setOpen] = useState(false);

  return (
    <div className="mt-3 pt-3 border-t border-border">
      <button
        onClick={() => setOpen(!open)}
        className="text-text-secondary hover:text-text-primary text-xs font-medium flex items-center gap-1.5 transition-colors"
      >
        <span className={`transition-transform ${open ? "rotate-90" : ""}`}>›</span>
        {open ? "Hide" : "View"} generated SQL
      </button>
      {open && (
        <pre className="mt-2 bg-bg border border-border rounded-lg px-3 py-2.5 text-xs font-data text-text-secondary overflow-x-auto whitespace-pre-wrap">
          {sql}
        </pre>
      )}
    </div>
  );
}

