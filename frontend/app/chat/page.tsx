"use client";

import { useState, useRef, useEffect, useCallback, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import {
  askQuestion,
  getErrorMessage,
  getAuthToken,
  listConversations,
  getConversationMessages,
  ConversationSummary,
  AskResponse,
} from "@/lib/api";
import { ChatMessageBubble, ChatMessage } from "@/components/ChatMessage";
import { ConversationSidebar } from "@/components/ConversationSidebar";

const LOADING_STAGES = [
  "Reading your question…",
  "Looking at the data…",
  "Building the answer…",
];

function ChatPageInner() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const datasetId = searchParams.get("dataset");
  const datasetName = searchParams.get("name") ?? "your dataset";

  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [input, setInput] = useState("");
  const [isAsking, setIsAsking] = useState(false);
  const [conversations, setConversations] = useState<ConversationSummary[]>([]);
  const [conversationsLoading, setConversationsLoading] = useState(true);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [sidebarOpen, setSidebarOpen] = useState(true);
  const scrollRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!getAuthToken()) {
      router.push("/login");
    }
  }, [router]);

  const refreshConversationList = useCallback(() => {
    if (!datasetId) return;
    listConversations(datasetId)
      .then(setConversations)
      .catch(() => setConversations([]))
      .finally(() => setConversationsLoading(false));
  }, [datasetId]);

  useEffect(() => {
    refreshConversationList();
  }, [refreshConversationList]);

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  async function handleSelectConversation(conversationId: string) {
    setActiveConversationId(conversationId);
    try {
      const history = await getConversationMessages(conversationId);
      const rebuilt: ChatMessage[] = history.map((m) => {
        if (m.role === "user") {
          return { role: "user", text: m.content };
        }
        return {
          role: "assistant",
          status: "done",
          result: {
            conversation_id: conversationId,
            answer_explanation: m.content,
            sql: m.generated_sql ?? "",
            columns: m.result_json?.columns ?? [],
            rows: m.result_json?.rows ?? [],
            row_count: m.result_json?.rows?.length ?? 0,
            chart_type: m.chart_type ?? "table",
            chart_x_key: null,
            chart_y_key: null,
          } as AskResponse,
        };
      });
      setMessages(rebuilt);
    } catch {
      setMessages([]);
    }
  }

  function handleNewConversation() {
    setActiveConversationId(null);
    setMessages([]);
  }

  async function handleAsk() {
    const question = input.trim();
    if (!question || !datasetId || isAsking) return;

    setInput("");
    setIsAsking(true);
    setMessages((prev) => [
      ...prev,
      { role: "user", text: question },
      { role: "assistant", status: "loading", loadingLabel: LOADING_STAGES[0] },
    ]);

    let stageIndex = 0;
    const stageInterval = setInterval(() => {
      stageIndex = Math.min(stageIndex + 1, LOADING_STAGES.length - 1);
      setMessages((prev) => {
        const updated = [...prev];
        const last = updated[updated.length - 1];
        if (last.role === "assistant" && last.status === "loading") {
          updated[updated.length - 1] = {
            role: "assistant",
            status: "loading",
            loadingLabel: LOADING_STAGES[stageIndex],
          };
        }
        return updated;
      });
    }, 1400);

    try {
      const result = await askQuestion(datasetId, question, activeConversationId);
      clearInterval(stageInterval);
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = { role: "assistant", status: "done", result };
        return updated;
      });
      // A brand-new conversation may have just been created on the backend -
      // adopt its id so follow-up questions stay in the same thread, and
      // refresh the sidebar list to show it.
      if (!activeConversationId) {
        setActiveConversationId(result.conversation_id);
      }
      refreshConversationList();
    } catch (err) {
      clearInterval(stageInterval);
      setMessages((prev) => {
        const updated = [...prev];
        updated[updated.length - 1] = {
          role: "assistant",
          status: "error",
          message: getErrorMessage(err),
        };
        return updated;
      });
    } finally {
      setIsAsking(false);
    }
  }

  function handleKeyDown(e: React.KeyboardEvent) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleAsk();
    }
  }

  if (!datasetId) {
    return (
      <main className="min-h-screen bg-bg flex items-center justify-center px-6">
        <div className="text-center">
          <p className="text-text-secondary text-sm mb-4">No dataset selected.</p>
          <Link href="/dashboard" className="text-accent text-sm hover:underline">
            Back to dashboard
          </Link>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-bg flex flex-col">
      <nav className="border-b border-border px-6 py-4 flex items-center justify-between">
        <Link href="/dashboard" className="flex items-center gap-2">
          <span className="flex items-center justify-center w-7 h-7 rounded-lg bg-accent">
            <span className="w-2 h-2 rounded-[2px] bg-white" />
          </span>
          <span className="font-display text-text-primary font-semibold tracking-tight">
            DataTalk
          </span>
        </Link>
        <span className="text-text-secondary text-sm font-data truncate max-w-xs">
          {datasetName}
        </span>
      </nav>

      <div className="flex-1 flex relative">
        <ConversationSidebar
          conversations={conversations}
          activeConversationId={activeConversationId}
          onSelect={handleSelectConversation}
          onNewConversation={handleNewConversation}
          isOpen={sidebarOpen}
          onToggle={() => setSidebarOpen(!sidebarOpen)}
          isLoading={conversationsLoading}
        />

        <div className="flex-1 flex flex-col">
          <div ref={scrollRef} className="flex-1 overflow-y-auto px-6 py-6">
            <div className="max-w-2xl mx-auto space-y-4">
              {messages.length === 0 && (
                <div className="text-center py-16" style={{ animation: "fadeup 0.4s ease-out" }}>
                  <div className="w-12 h-12 rounded-xl bg-accent/15 flex items-center justify-center mx-auto mb-4">
                    <span className="w-3 h-3 rounded-[3px] bg-accent" />
                  </div>
                  <h1 className="font-display text-lg font-semibold text-text-primary mb-1.5">
                    Ask anything about {datasetName}
                  </h1>
                  <p className="text-text-secondary text-sm">
                    Try something like &quot;how many rows are there?&quot;
                  </p>
                </div>
              )}
              {messages.map((message, i) => (
                <ChatMessageBubble key={i} message={message} />
              ))}
            </div>
          </div>

          <div className="border-t border-border px-4 sm:px-6 py-3 sm:py-4">
            <div className="max-w-2xl mx-auto flex items-end gap-2 sm:gap-3">
              <textarea
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder="Ask a question…"
                rows={1}
                className="flex-1 min-w-0 bg-surface border border-border text-text-primary placeholder-text-muted rounded-lg px-3 sm:px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-accent focus:border-transparent transition-colors resize-none"
              />
              <button
                onClick={handleAsk}
                disabled={isAsking || !input.trim()}
                className="bg-accent hover:bg-accent-hover disabled:opacity-50 disabled:cursor-not-allowed text-white font-medium rounded-lg px-4 sm:px-5 py-2.5 text-sm transition-colors shadow-lg shadow-accent/20 shrink-0"
              >
                Ask
              </button>
            </div>
          </div>
        </div>
      </div>
    </main>
  );
}

export default function ChatPage() {
  return (
    <Suspense fallback={null}>
      <ChatPageInner />
    </Suspense>
  );
}

