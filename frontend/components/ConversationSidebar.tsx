"use client";

import { ConversationSummary } from "@/lib/api";
import { ConversationListSkeleton } from "./Skeletons";

interface ConversationSidebarProps {
  conversations: ConversationSummary[];
  activeConversationId: string | null;
  onSelect: (id: string) => void;
  onNewConversation: () => void;
  isOpen: boolean;
  onToggle: () => void;
  isLoading: boolean;
}

export function ConversationSidebar({
  conversations,
  activeConversationId,
  onSelect,
  onNewConversation,
  isOpen,
  onToggle,
  isLoading,
}: ConversationSidebarProps) {
  return (
    <>
      {/* Collapsed rail - shown when sidebar is closed, lets the user reopen it */}
      {!isOpen && (
        <button
          onClick={onToggle}
          className="flex flex-col items-center gap-4 w-12 border-r border-border py-4 hover:bg-surface/50 transition-colors"
          title="Show conversation history"
        >
          <span className="text-text-secondary text-lg">›</span>
        </button>
      )}

      {isOpen && (
        <>
          {/* Mobile-only backdrop - tapping it closes the sidebar, like a drawer */}
          <div
            onClick={onToggle}
            className="sm:hidden fixed inset-0 bg-black/60 z-40"
            aria-hidden="true"
          />

          <aside className="w-[82vw] max-w-xs sm:w-64 sm:max-w-none border-r border-border flex flex-col shrink-0 bg-bg fixed inset-y-0 left-0 z-50 sm:static sm:z-auto">
            <div className="flex items-center justify-between px-4 py-4 border-b border-border">
              <span className="text-text-secondary text-xs font-medium uppercase tracking-wide">
                History
              </span>
              <button
                onClick={onToggle}
                className="text-text-secondary hover:text-text-primary text-sm transition-colors"
                title="Hide history"
              >
                ‹
              </button>
            </div>

            <div className="px-3 py-3">
              <button
                onClick={onNewConversation}
                className="w-full bg-accent hover:bg-accent-hover text-white text-sm font-medium rounded-lg px-3 py-2 transition-colors"
              >
                + New conversation
              </button>
            </div>

            <div className="flex-1 overflow-y-auto px-2 space-y-1 pb-3">
              {isLoading && <ConversationListSkeleton />}

              {!isLoading && conversations.length === 0 && (
                <div className="text-center py-8 px-3">
                  <div className="w-8 h-8 rounded-lg bg-surface flex items-center justify-center mx-auto mb-3">
                    <span className="w-2 h-2 rounded-[2px] bg-border-strong" />
                  </div>
                  <p className="text-text-muted text-xs leading-relaxed">
                    Your past conversations will show up here once you ask a question.
                  </p>
                </div>
              )}

              {!isLoading &&
                conversations.map((conv) => (
                  <button
                    key={conv.id}
                    onClick={() => onSelect(conv.id)}
                    className={`w-full text-left px-3 py-2.5 rounded-lg text-sm transition-colors truncate ${
                      conv.id === activeConversationId
                        ? "bg-accent/15 text-text-primary border border-accent/30"
                        : "text-text-secondary hover:bg-surface hover:text-text-primary"
                    }`}
                    title={conv.title ?? "Untitled"}
                  >
                    {conv.title || "Untitled conversation"}
                  </button>
                ))}
            </div>
          </aside>
        </>
      )}
    </>
  );
}

