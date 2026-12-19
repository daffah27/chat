"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, Search, Users, X } from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { Profile } from "@/types/chat";
import { Avatar } from "./Avatar";

interface NewGroupModalProps {
  open: boolean;
  currentUserId: string;
  onlineUserIds: Set<string>;
  onClose: () => void;
  onCreateGroup: (name: string, memberIds: string[]) => Promise<void>;
}

export function NewGroupModal({
  open,
  currentUserId,
  onlineUserIds,
  onClose,
  onCreateGroup,
}: NewGroupModalProps) {
  const [groupName, setGroupName] = useState("");
  const [query, setQuery] = useState("");
  const [users, setUsers] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<Profile[]>([]);
  const [loading, setLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!open) return;

    const normalized = query.trim().replace(/^@/, "").toLowerCase();
    if (!normalized) {
      setUsers([]);
      setLoading(false);
      setError(null);
      return;
    }

    let cancelled = false;
    async function loadUsers() {
      setLoading(true);
      setError(null);
      try {
        const supabase = createClient();
        const { data, error: fetchError } = await supabase
          .from("profiles")
          .select("id, email, username, full_name, avatar_url, bio, created_at")
          .neq("id", currentUserId)
          .eq("username", normalized)
          .limit(1);

        if (cancelled) return;

        if (fetchError) {
          setError("Gagal mencari pengguna.");
          return;
        }

        setUsers((data ?? []) as Profile[]);
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    const timer = setTimeout(loadUsers, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, currentUserId]);

  if (!open) return null;

  function toggleMember(user: Profile) {
    setSelected((prev) =>
      prev.some((u) => u.id === user.id)
        ? prev.filter((u) => u.id !== user.id)
        : [...prev, user]
    );
  }

  function handleClose() {
    if (creating) return;
    setGroupName("");
    setQuery("");
    setSelected([]);
    setError(null);
    onClose();
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleanName = groupName.trim();
    if (cleanName.length < 2) {
      setError("Nama grup minimal 2 karakter.");
      return;
    }
    if (selected.length === 0) {
      setError("Pilih minimal 1 anggota lain.");
      return;
    }

    setCreating(true);
    setError(null);
    try {
      await onCreateGroup(
        cleanName,
        selected.map((u) => u.id)
      );
      setGroupName("");
      setQuery("");
      setSelected([]);
      onClose();
    } catch {
      setError(
        "Gagal membuat grup. Pastikan file supabase/schema_groups.sql sudah dijalankan di Supabase SQL Editor."
      );
    } finally {
      setCreating(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={handleClose}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-panel)] shadow-2xl overflow-hidden flex flex-col max-h-[85vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 bg-[var(--wa-header)] border-b border-[var(--wa-border)]">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[var(--wa-accent)]" />
            <h2 className="text-base font-semibold text-[var(--wa-text)]">Buat Grup Baru</h2>
          </div>
          <button
            type="button"
            onClick={handleClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-3.5 space-y-3 border-b border-[var(--wa-border)]">
          <div>
            <label
              htmlFor="groupName"
              className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
            >
              Nama Grup
            </label>
            <input
              id="groupName"
              type="text"
              autoFocus
              required
              maxLength={60}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              placeholder="Contoh: Tim Kantor, Keluarga..."
              className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2.5 text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
            />
          </div>

          {selected.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selected.map((member) => (
                <button
                  key={member.id}
                  type="button"
                  onClick={() => toggleMember(member)}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[var(--wa-accent)]/20 border border-[var(--wa-accent)]/40 text-[var(--wa-text)] text-xs pl-2.5 pr-1.5 py-1 hover:bg-[var(--wa-accent)]/30 transition-colors cursor-pointer"
                >
                  <span className="truncate max-w-[120px]">{member.full_name}</span>
                  <X className="w-3.5 h-3.5 text-[var(--wa-text-muted)]" />
                </button>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2.5 rounded-xl bg-[var(--wa-input-bg)] px-3 py-2">
            <Search className="w-4 h-4 text-[var(--wa-text-muted)] shrink-0" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Masukkan username persis (contoh: budi_s)"
              className="w-full bg-transparent text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none"
            />
          </div>
        </div>

        <div className="flex-1 overflow-y-auto wa-scroll p-2 min-h-[200px]">
          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2 mb-2">
              {error}
            </p>
          )}

          {loading ? (
            <div className="flex items-center justify-center py-10 text-[var(--wa-text-muted)] gap-2 text-sm">
              <Loader2 className="w-4 h-4 animate-spin" />
              Memuat pengguna...
            </div>
          ) : users.length === 0 ? (
            <div className="text-center py-10 px-4 text-sm text-[var(--wa-text-muted)]">
              {query.trim().replace(/^@/, "")
                ? `Username @${query.trim().replace(/^@/, "").toLowerCase()} tidak ditemukan.`
                : "Ketik username lengkap (persis) untuk menambahkan anggota."}
            </div>
          ) : (
            <ul className="space-y-1">
              {users.map((user) => {
                const isSelected = selected.some((u) => u.id === user.id);
                return (
                  <li key={user.id}>
                    <button
                      type="button"
                      onClick={() => toggleMember(user)}
                      className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 transition-colors text-left cursor-pointer ${
                        isSelected
                          ? "bg-[var(--wa-accent)]/15"
                          : "hover:bg-[var(--wa-hover)]"
                      }`}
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
                          @{user.username}
                        </p>
                      </div>
                      <span
                        className={`h-5 w-5 rounded-full flex items-center justify-center border transition-colors shrink-0 ${
                          isSelected
                            ? "bg-[var(--wa-accent)] border-[var(--wa-accent)] text-[#0b141a]"
                            : "border-[var(--wa-text-muted)]/50"
                        }`}
                      >
                        {isSelected && <Check className="w-3.5 h-3.5 stroke-[3]" />}
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>

        <div className="p-3.5 bg-[var(--wa-header)] border-t border-[var(--wa-border)] flex items-center justify-between gap-3">
          <span className="text-xs text-[var(--wa-text-muted)]">
            {selected.length} anggota dipilih
          </span>
          <button
            type="submit"
            disabled={creating || groupName.trim().length < 2 || selected.length === 0}
            className="inline-flex items-center gap-2 rounded-full bg-[var(--wa-accent)] hover:bg-[var(--wa-accent-hover)] disabled:opacity-45 text-[#0b141a] font-semibold text-xs px-5 py-2.5 transition-colors cursor-pointer"
          >
            {creating && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
            Buat Grup
          </button>
        </div>
      </form>
    </div>
  );
}
