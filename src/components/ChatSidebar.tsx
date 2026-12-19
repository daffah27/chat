"use client";

import React, { useState } from "react";
import {
  CheckCheck,
  LogOut,
  MessageSquarePlus,
  Moon,
  Search,
  Sun,
  Users,
} from "lucide-react";
import type { ConversationPreview, Profile } from "@/types/chat";
import { formatConversationTime } from "@/lib/format";
import { Avatar } from "./Avatar";

interface ChatSidebarProps {
  currentUser: Profile;
  conversations: ConversationPreview[];
  activeConversationId: string | null;
  onlineUserIds: Set<string>;
  typingByConversation: Map<string, string>;
  theme: "dark" | "light";
  loading: boolean;
  onToggleTheme: () => void;
  onSelectConversation: (conversationId: string) => void;
  onOpenNewChat: () => void;
  onOpenNewGroup: () => void;
  onOpenEditProfile: () => void;
  onLogout: () => void;
}

export function ChatSidebar({
  currentUser,
  conversations,
  activeConversationId,
  onlineUserIds,
  typingByConversation,
  theme,
  loading,
  onToggleTheme,
  onSelectConversation,
  onOpenNewChat,
  onOpenNewGroup,
  onOpenEditProfile,
  onLogout,
}: ChatSidebarProps) {
  const [search, setSearch] = useState("");

  const filtered = conversations.filter((conv) => {
    const q = search.trim().toLowerCase();
    if (!q) return true;
    const title = conv.isGroup
      ? (conv.groupName ?? "Grup")
      : (conv.otherUser?.full_name ?? "");
    const username = conv.otherUser?.username ?? "";
    return (
      title.toLowerCase().includes(q) ||
      username.toLowerCase().includes(q) ||
      (conv.lastMessage?.content.toLowerCase().includes(q) ?? false)
    );
  });

  function getSenderPrefix(conv: ConversationPreview, senderId: string): string {
    if (!conv.isGroup) return "";
    if (senderId === currentUser.id) return "Anda: ";
    const sender = conv.members.find((m) => m.id === senderId);
    const firstName = sender?.full_name.trim().split(/\s+/)[0] ?? "Seseorang";
    return `${firstName}: `;
  }

  return (
    <aside className="flex flex-col h-full w-full md:w-[340px] lg:w-[380px] shrink-0 bg-[var(--wa-panel)] border-r border-[var(--wa-border)]">
      {/* Header profil */}
      <header className="h-16 px-3 bg-[var(--wa-header)] flex items-center justify-between gap-2 shrink-0">
        <button
          type="button"
          onClick={onOpenEditProfile}
          title="Edit profil"
          className="flex items-center gap-3 min-w-0 flex-1 rounded-xl px-1.5 py-1.5 hover:bg-[var(--wa-hover)] transition-colors text-left cursor-pointer"
        >
          <Avatar name={currentUser.full_name} avatarUrl={currentUser.avatar_url} size="sm" />
          <div className="min-w-0">
            <p className="text-sm font-semibold text-[var(--wa-text)] truncate">
              {currentUser.full_name}
            </p>
            <p className="text-[11px] text-[var(--wa-text-muted)] truncate">
              @{currentUser.username}
            </p>
          </div>
        </button>

        <div className="flex items-center gap-0.5 shrink-0">
          <button
            type="button"
            onClick={onOpenNewGroup}
            title="Buat grup baru"
            aria-label="Buat grup baru"
            className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer"
          >
            <Users className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onOpenNewChat}
            title="Chat baru"
            aria-label="Chat baru"
            className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer"
          >
            <MessageSquarePlus className="w-5 h-5" />
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            title={theme === "dark" ? "Mode terang" : "Mode gelap"}
            aria-label="Ganti tema"
            className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer"
          >
            {theme === "dark" ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>

          <button
            type="button"
            onClick={onLogout}
            title="Keluar"
            aria-label="Keluar"
            className="h-9 w-9 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-rose-500/15 hover:text-rose-400 transition-colors cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
          </button>
        </div>
      </header>

      {/* Kolom pencarian */}
      <div className="px-3 py-2.5 border-b border-[var(--wa-border)] shrink-0">
        <div className="flex items-center gap-2.5 rounded-xl bg-[var(--wa-input-bg)] px-3 py-2">
          <Search className="w-4 h-4 text-[var(--wa-text-muted)] shrink-0" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Cari chat atau grup..."
            className="w-full bg-transparent text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none"
          />
        </div>
      </div>

      {/* Daftar percakapan */}
      <div className="flex-1 overflow-y-auto wa-scroll">
        {loading ? (
          <div className="p-4 space-y-3">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="flex items-center gap-3 animate-pulse">
                <div className="h-11 w-11 rounded-full bg-[var(--wa-input-bg)] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-3.5 w-1/2 rounded bg-[var(--wa-input-bg)]" />
                  <div className="h-3 w-3/4 rounded bg-[var(--wa-input-bg)]" />
                </div>
              </div>
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center h-full px-6 py-12">
            <p className="text-sm font-medium text-[var(--wa-text)]">
              {search.trim() ? "Percakapan tidak ditemukan" : "Belum ada percakapan"}
            </p>
            <p className="text-xs text-[var(--wa-text-muted)] mt-1 mb-4">
              {search.trim()
                ? "Coba kata kunci lain atau mulai chat baru."
                : "Mulai chat pribadi atau buat grup bersama teman Anda."}
            </p>
            <div className="flex flex-wrap items-center justify-center gap-2">
              <button
                type="button"
                onClick={onOpenNewChat}
                className="inline-flex items-center gap-2 rounded-full bg-[var(--wa-accent)] hover:bg-[var(--wa-accent-hover)] text-[#0b141a] font-semibold text-xs px-4 py-2 transition-colors cursor-pointer"
              >
                <MessageSquarePlus className="w-4 h-4" />
                Chat Baru
              </button>
              <button
                type="button"
                onClick={onOpenNewGroup}
                className="inline-flex items-center gap-2 rounded-full border border-[var(--wa-border)] bg-[var(--wa-header)] hover:bg-[var(--wa-hover)] text-[var(--wa-text)] font-medium text-xs px-4 py-2 transition-colors cursor-pointer"
              >
                <Users className="w-4 h-4 text-[var(--wa-accent)]" />
                Buat Grup
              </button>
            </div>
          </div>
        ) : (
          <ul>
            {filtered.map((conv) => {
              const isActive = conv.id === activeConversationId;
              const title = conv.isGroup
                ? (conv.groupName ?? "Grup")
                : (conv.otherUser?.full_name ?? "Pengguna");
              const isOnline =
                !conv.isGroup && conv.otherUser
                  ? onlineUserIds.has(conv.otherUser.id)
                  : false;
              const typerName = typingByConversation.get(conv.id);
              const last = conv.lastMessage;
              const isMine = last?.sender_id === currentUser.id;

              return (
                <li key={conv.id}>
                  <button
                    type="button"
                    onClick={() => onSelectConversation(conv.id)}
                    className={`w-full flex items-center gap-3 px-4 py-3 text-left transition-colors cursor-pointer border-b border-[var(--wa-border)]/60 ${
                      isActive ? "bg-[var(--wa-active)]" : "hover:bg-[var(--wa-hover)]"
                    }`}
                  >
                    {conv.isGroup ? (
                      <div className="h-12 w-12 rounded-full bg-[var(--wa-accent)]/20 border border-[var(--wa-accent)]/35 flex items-center justify-center text-[var(--wa-accent)] shrink-0">
                        <Users className="w-6 h-6" />
                      </div>
                    ) : (
                      <Avatar
                        name={title}
                        avatarUrl={conv.otherUser?.avatar_url}
                        size="lg"
                        online={isOnline}
                      />
                    )}

                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="text-[15px] font-medium text-[var(--wa-text)] truncate">
                          {title}
                        </p>
                        {last && (
                          <span
                            className={`text-[11px] shrink-0 ${
                              conv.unreadCount > 0
                                ? "text-[var(--wa-accent)] font-medium"
                                : "text-[var(--wa-text-muted)]"
                            }`}
                          >
                            {formatConversationTime(last.created_at)}
                          </span>
                        )}
                      </div>

                      <div className="flex items-center justify-between gap-2 mt-0.5">
                        <div className="flex items-center gap-1 min-w-0 flex-1">
                          {typerName ? (
                            <span className="text-xs text-[var(--wa-accent)] font-medium truncate">
                              {conv.isGroup
                                ? `${typerName} sedang mengetik...`
                                : "sedang mengetik..."}
                            </span>
                          ) : last ? (
                            <>
                              {isMine && (
                                <CheckCheck
                                  className={`w-3.5 h-3.5 shrink-0 ${
                                    last.read_at
                                      ? "text-[var(--wa-tick-read)]"
                                      : "text-[var(--wa-text-muted)]"
                                  }`}
                                />
                              )}
                              <p className="text-xs text-[var(--wa-text-muted)] truncate">
                                {getSenderPrefix(conv, last.sender_id)}
                                {last.content}
                              </p>
                            </>
                          ) : (
                            <p className="text-xs italic text-[var(--wa-text-muted)] truncate">
                              {conv.isGroup
                                ? `${conv.members.length} anggota`
                                : "Belum ada pesan"}
                            </p>
                          )}
                        </div>

                        {conv.unreadCount > 0 && (
                          <span className="min-w-[20px] h-5 px-1.5 rounded-full bg-[var(--wa-accent)] text-[#0b141a] text-[11px] font-bold flex items-center justify-center shrink-0">
                            {conv.unreadCount > 99 ? "99+" : conv.unreadCount}
                          </span>
                        )}
                      </div>
                    </div>
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>
    </aside>
  );
}
