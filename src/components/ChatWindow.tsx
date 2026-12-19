"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  CheckCheck,
  Loader2,
  Lock,
  MessageCircle,
  Send,
  Smile,
} from "lucide-react";
import type { ConversationPreview, Message } from "@/types/chat";
import { formatDateSeparator, formatTime, getDateKey } from "@/lib/format";
import { Avatar } from "./Avatar";

const QUICK_EMOJIS = [
  "😀",
  "😂",
  "😍",
  "🥰",
  "😘",
  "😊",
  "😎",
  "🤔",
  "😭",
  "😴",
  "🙏",
  "👍",
  "👏",
  "🔥",
  "❤️",
  "✨",
  "🎉",
  "💯",
  "🤝",
  "☕",
];

interface ChatWindowProps {
  currentUserId: string;
  conversation: ConversationPreview | null;
  messages: Message[];
  loadingMessages: boolean;
  isOtherOnline: boolean;
  isOtherTyping: boolean;
  sending: boolean;
  onBack: () => void;
  onSendMessage: (content: string) => Promise<void>;
  onTyping: () => void;
  onOpenNewChat: () => void;
}

export function ChatWindow({
  currentUserId,
  conversation,
  messages,
  loadingMessages,
  isOtherOnline,
  isOtherTyping,
  sending,
  onBack,
  onSendMessage,
  onTyping,
  onOpenNewChat,
}: ChatWindowProps) {
  const [draft, setDraft] = useState("");
  const [emojiOpen, setEmojiOpen] = useState(false);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length, conversation?.id]);

  useEffect(() => {
    setEmojiOpen(false);
    inputRef.current?.focus();
  }, [conversation?.id]);

  if (!conversation) {
    return (
      <section className="hidden md:flex flex-1 flex-col items-center justify-center chat-wallpaper text-center p-8 border-b-[6px] border-b-[var(--wa-accent)]">
        <div className="h-20 w-20 rounded-3xl bg-[var(--wa-header)] border border-[var(--wa-border)] flex items-center justify-center mb-5 shadow-md">
          <MessageCircle className="w-10 h-10 text-[var(--wa-accent)]" />
        </div>
        <h2 className="text-2xl font-light text-[var(--wa-text)] tracking-tight">
          Ngobrol Web
        </h2>
        <p className="text-sm text-[var(--wa-text-muted)] max-w-sm mt-2 leading-relaxed">
          Pilih percakapan di sebelah kiri atau mulai chat baru dengan teman Anda secara realtime.
        </p>
        <button
          type="button"
          onClick={onOpenNewChat}
          className="mt-6 rounded-full bg-[var(--wa-accent)] hover:bg-[var(--wa-accent-hover)] text-[#0b141a] font-semibold text-sm px-5 py-2.5 transition-colors cursor-pointer"
        >
          Mulai Chat Baru
        </button>
        <p className="mt-10 flex items-center gap-1.5 text-xs text-[var(--wa-text-muted)]">
          <Lock className="w-3.5 h-3.5" />
          Tersimpan aman dengan Supabase Row Level Security
        </p>
      </section>
    );
  }

  async function submitMessage() {
    const trimmed = draft.trim();
    if (!trimmed || sending) return;
    setDraft("");
    setEmojiOpen(false);
    if (inputRef.current) {
      inputRef.current.style.height = "auto";
    }
    await onSendMessage(trimmed);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLTextAreaElement>) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      void submitMessage();
    }
  }

  function handleChange(e: React.ChangeEvent<HTMLTextAreaElement>) {
    setDraft(e.target.value);
    onTyping();
    e.target.style.height = "auto";
    e.target.style.height = `${Math.min(e.target.scrollHeight, 128)}px`;
  }

  function insertEmoji(emoji: string) {
    setDraft((prev) => prev + emoji);
    inputRef.current?.focus();
  }

  return (
    <section className="flex flex-1 flex-col h-full min-w-0">
      {/* Header lawan bicara */}
      <header className="h-16 px-3 sm:px-4 bg-[var(--wa-header)] border-b border-[var(--wa-border)] flex items-center gap-3 shrink-0">
        <button
          type="button"
          onClick={onBack}
          aria-label="Kembali ke daftar chat"
          className="md:hidden h-9 w-9 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer shrink-0"
        >
          <ArrowLeft className="w-5 h-5" />
        </button>

        <Avatar
          name={conversation.otherUser.full_name}
          avatarUrl={conversation.otherUser.avatar_url}
          size="md"
          online={isOtherOnline}
        />

        <div className="min-w-0 flex-1">
          <p className="text-[15px] font-semibold text-[var(--wa-text)] truncate">
            {conversation.otherUser.full_name}
          </p>
          <p className="text-xs truncate">
            {isOtherTyping ? (
              <span className="text-[var(--wa-accent)] font-medium">sedang mengetik...</span>
            ) : isOtherOnline ? (
              <span className="text-[var(--wa-accent)]">online</span>
            ) : (
              <span className="text-[var(--wa-text-muted)]">
                @{conversation.otherUser.username}
              </span>
            )}
          </p>
        </div>
      </header>

      {/* Area pesan */}
      <div
        className="flex-1 overflow-y-auto wa-scroll chat-wallpaper px-3 sm:px-6 lg:px-14 py-4"
        onClick={() => emojiOpen && setEmojiOpen(false)}
      >
        {loadingMessages ? (
          <div className="flex items-center justify-center h-full gap-2 text-sm text-[var(--wa-text-muted)]">
            <Loader2 className="w-5 h-5 animate-spin" />
            Memuat pesan...
          </div>
        ) : messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full text-center px-4">
            <span className="rounded-xl bg-[var(--wa-date-bg)] px-4 py-2 text-xs text-[var(--wa-text-muted)] shadow-sm">
              Belum ada pesan dengan {conversation.otherUser.full_name}. Sapa duluan yuk!
            </span>
          </div>
        ) : (
          <div className="space-y-1.5">
            {messages.map((msg, idx) => {
              const isMine = msg.sender_id === currentUserId;
              const prev = messages[idx - 1];
              const showDate =
                !prev || getDateKey(prev.created_at) !== getDateKey(msg.created_at);
              const isFirstInGroup = !prev || prev.sender_id !== msg.sender_id || showDate;

              return (
                <React.Fragment key={msg.id}>
                  {showDate && (
                    <div className="flex justify-center my-3">
                      <span className="rounded-lg bg-[var(--wa-date-bg)] px-3 py-1 text-[11px] font-medium text-[var(--wa-text-muted)] shadow-sm">
                        {formatDateSeparator(msg.created_at)}
                      </span>
                    </div>
                  )}

                  <div
                    className={`flex ${isMine ? "justify-end" : "justify-start"} ${
                      isFirstInGroup ? "mt-2" : "mt-0.5"
                    }`}
                  >
                    <div
                      className={`relative max-w-[82%] sm:max-w-[68%] px-3 py-1.5 shadow-sm break-words ${
                        isMine
                          ? "bg-[var(--wa-bubble-out)] text-[var(--wa-text)] rounded-lg " +
                            (isFirstInGroup ? "rounded-tr-none" : "")
                          : "bg-[var(--wa-bubble-in)] text-[var(--wa-text)] rounded-lg " +
                            (isFirstInGroup ? "rounded-tl-none" : "")
                      }`}
                    >
                      <p className="text-[14px] leading-relaxed whitespace-pre-wrap pr-12">
                        {msg.content}
                      </p>
                      <span className="float-right -mt-3.5 ml-2 flex items-center gap-0.5 text-[10px] text-[var(--wa-bubble-meta)] select-none">
                        {formatTime(msg.created_at)}
                        {isMine && (
                          <CheckCheck
                            className={`w-3.5 h-3.5 ${
                              msg.read_at
                                ? "text-[var(--wa-tick-read)]"
                                : "text-[var(--wa-bubble-meta)]"
                            }`}
                          />
                        )}
                      </span>
                    </div>
                  </div>
                </React.Fragment>
              );
            })}
            <div ref={bottomRef} />
          </div>
        )}
      </div>

      {/* Input kirim pesan */}
      <footer className="relative px-3 sm:px-4 py-2.5 bg-[var(--wa-header)] border-t border-[var(--wa-border)] shrink-0">
        {emojiOpen && (
          <div className="absolute bottom-[calc(100%+8px)] left-3 sm:left-4 z-20 rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-panel)] shadow-2xl p-2.5 grid grid-cols-5 gap-1">
            {QUICK_EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                onClick={() => insertEmoji(emoji)}
                className="h-9 w-9 rounded-lg hover:bg-[var(--wa-hover)] flex items-center justify-center text-xl transition-colors cursor-pointer"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => setEmojiOpen((prev) => !prev)}
            title="Emoji"
            aria-label="Pilih emoji"
            className={`h-10 w-10 rounded-full flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
              emojiOpen
                ? "text-[var(--wa-accent)] bg-[var(--wa-hover)]"
                : "text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)]"
            }`}
          >
            <Smile className="w-5 h-5" />
          </button>

          <div className="flex-1 rounded-2xl bg-[var(--wa-input-bg)] px-4 py-2 flex items-center">
            <textarea
              ref={inputRef}
              rows={1}
              value={draft}
              onChange={handleChange}
              onKeyDown={handleKeyDown}
              placeholder="Ketik pesan..."
              className="w-full max-h-32 resize-none bg-transparent text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none leading-5"
            />
          </div>

          <button
            type="button"
            disabled={!draft.trim() || sending}
            onClick={() => void submitMessage()}
            title="Kirim pesan"
            aria-label="Kirim pesan"
            className="h-10 w-10 rounded-full bg-[var(--wa-accent)] hover:bg-[var(--wa-accent-hover)] disabled:opacity-45 text-[#0b141a] flex items-center justify-center transition-colors shrink-0 cursor-pointer"
          >
            {sending ? (
              <Loader2 className="w-4 h-4 animate-spin" />
            ) : (
              <Send className="w-4 h-4" />
            )}
          </button>
        </div>
      </footer>
    </section>
  );
}
