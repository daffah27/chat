"use client";

import React, { useEffect, useState } from "react";
import { Loader2, Search, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/chat";
import { Avatar } from "./Avatar";

interface NewChatModalProps {
  open: boolean;
  currentUserId: string;
  onlineUserIds: Set<string>;
  onClose: () => void;
  onSelectUser: (user: Profile) => Promise<void>;
}

export function NewChatModal({
  open,
  currentUserId,
  onlineUserIds,
  onClose,
  onSelectUser,
}: NewChatModalProps) {
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    let cancelled = false;
    async function loadUsers() {
      setLoading(true);
      setError(null);
      try {
        const supabase = createClient();
        let req = supabase
          .from("profiles")
          .select("id, email, username, full_name, avatar_url, bio, created_at")
          .neq("id", currentUserId)
          .order("full_name", { ascending: true })
          .limit(30);

        const trimmed = query.trim();
        if (trimmed) {
          req = req.or(
            `full_name.ilike.%${trimmed}%,username.ilike.%${trimmed}%,email.ilike.%${trimmed}%`
          );
        }

        const { data, error: fetchError } = await req;
        if (cancelled) return;

        if (fetchError) {
          setError("Gagal memuat daftar pengguna.");
          return;
        }

        setUsers((data ?? []) as Profile[]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(loadUsers, 180);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, currentUserId]);

  if (!open) return null;

  async function handlePick(user: Profile) {
    setStartingId(user.id);
    setError(null);
    try {
      await onSelectUser(user);
      setQuery("");
      onClose();
    } catch {
      setError("Gagal membuka percakapan. Pastikan schema SQL sudah dijalankan.");
    } finally {
      setStartingId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-panel)] shadow-2xl overflow-hidden flex flex-col max-h-[80vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 bg-[var(--wa-header)] border-b border-[var(--wa-border)]">
          <h2 className="text-base font-semibold text-[var(--wa-text)]">Mulai Chat Baru</h2>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3 border-b border-[var(--wa-border)]">
          <div className="flex items-center gap-2.5 rounded-xl bg-[var(--wa-input-bg)] px-3 py-2">
            <Search className="w-4 h-4 text-[var(--wa-text-muted)] shrink-0" />
            <input
              type="text"
              autoFocus
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Cari nama, username, atau email..."
              className="w-full bg-transparent text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto wa-scroll p-2 min-h-[220px]">
          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2 mb-2">
              {error}
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-12 text-[var(--wa-text-muted)] gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Mencari pengguna...
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-12 px-4 text-sm text-[var(--wa-text-muted)]">
              {query.trim()
                ? "Tidak ada pengguna yang cocok."
                : "Belum ada pengguna lain yang terdaftar. Ajak teman Anda daftar dulu!"}
            </div>
          ) : (
            <ul className="space-y-1">
              {users.map((user) => (
                <li key={user.id}>
                  <button
                    type="button"
                    disabled={startingId === user.id}
                    onClick={() => handlePick(user)}
                    className="w-full flex items-center gap-3 rounded-xl px-3 py-2.5 hover:bg-[var(--wa-hover)] transition-colors text-left cursor-pointer disabled:opacity-60"
                  >
                    <Avatar
                      name={user.full_name}
                      avatarUrl={user.avatar_url}
                      size="md"
                      online={onlineUserIds.has(user.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--wa-text)] truncate">
                        {user.full_name}
                      </p>
                      <p className="text-xs text-[var(--wa-text-muted)] truncate">
                        @{user.username} · {user.email}
                      </p>
                    </div>
                    {startingId === user.id && (
                      <Loader2 className="w-4 h-4 animate-spin text-[var(--wa-accent)] shrink-0" />
                    )}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
