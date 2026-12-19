"use client";

import React, { useEffect, useState } from "react";
import {
  Check,
  Loader2,
  Search,
  UserMinus,
  UserPlus,
  Users,
  X,
} from "lucide-react";
import { createClient } from "@/lib/supabase/client";
import type { ConversationPreview, Profile } from "@/types/chat";
import { Avatar } from "./Avatar";

interface EditGroupMembersModalProps {
  open: boolean;
  conversation: ConversationPreview | null;
  currentUserId: string;
  onlineUserIds: Set<string>;
  onClose: () => void;
  onAddMember: (conversationId: string, memberId: string) => Promise<void>;
  onRemoveMember: (conversationId: string, memberId: string) => Promise<void>;
  onRenameGroup: (conversationId: string, name: string) => Promise<void>;
}

export function EditGroupMembersModal({
  open,
  conversation,
  currentUserId,
  onlineUserIds,
  onClose,
  onAddMember,
  onRemoveMember,
  onRenameGroup,
}: EditGroupMembersModalProps) {
  const [groupName, setGroupName] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [nameSaved, setNameSaved] = useState(false);

  const [query, setQuery] = useState("");
  const [candidates, setCandidates] = useState<Profile[]>([]);
  const [loadingCandidates, setLoadingCandidates] = useState(false);
  const [busyUserId, setBusyUserId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open && conversation) {
      setGroupName(conversation.groupName ?? "");
      setQuery("");
      setError(null);
      setNameSaved(false);
    }
  }, [open, conversation?.id, conversation?.groupName]);

  useEffect(() => {
    if (!open || !conversation) return;

    const normalized = query.trim().replace(/^@/, "").toLowerCase();
    if (!normalized) {
      setCandidates([]);
      setLoadingCandidates(false);
      return;
    }

    let cancelled = false;
    async function loadCandidates() {
      setLoadingCandidates(true);
      try {
        const supabase = createClient();
        const { data, error: fetchError } = await supabase
          .from("profiles")
          .select("id, email, username, full_name, avatar_url, bio, created_at")
          .eq("username", normalized)
          .limit(1);

        if (cancelled) return;
        if (fetchError) {
          setError("Gagal mencari pengguna.");
          return;
        }

        setCandidates((data ?? []) as Profile[]);
      } finally {
        if (!cancelled) setLoadingCandidates(false);
      }
    }

    const timer = setTimeout(loadCandidates, 220);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [open, query, conversation?.id]);

  if (!open || !conversation || !conversation.isGroup) return null;

  const memberIds = new Set(conversation.members.map((m) => m.id));
  const nonMembers = candidates.filter((u) => !memberIds.has(u.id));

  async function handleSaveName(e: React.FormEvent) {
    e.preventDefault();
    if (!conversation) return;
    const clean = groupName.trim();
    if (clean.length < 2) {
      setError("Nama grup minimal 2 karakter.");
      return;
    }
    if (clean === (conversation.groupName ?? "")) return;

    setSavingName(true);
    setError(null);
    setNameSaved(false);
    try {
      await onRenameGroup(conversation.id, clean);
      setNameSaved(true);
      setTimeout(() => setNameSaved(false), 1800);
    } catch {
      setError(
        "Gagal mengubah nama grup. Pastikan file supabase/schema_group_edit.sql sudah dijalankan."
      );
    } finally {
      setSavingName(false);
    }
  }

  async function handleAdd(userId: string) {
    if (!conversation) return;
    setBusyUserId(userId);
    setError(null);
    try {
      await onAddMember(conversation.id, userId);
    } catch {
      setError(
        "Gagal menambahkan anggota. Pastikan file supabase/schema_group_edit.sql sudah dijalankan."
      );
    } finally {
      setBusyUserId(null);
    }
  }

  async function handleRemove(userId: string) {
    if (!conversation) return;
    setBusyUserId(userId);
    setError(null);
    try {
      await onRemoveMember(conversation.id, userId);
      if (userId === currentUserId) {
        onClose();
      }
    } catch {
      setError(
        "Gagal menghapus anggota. Pastikan file supabase/schema_group_edit.sql sudah dijalankan."
      );
    } finally {
      setBusyUserId(null);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={onClose}
    >
      <div
        className="w-full max-w-md rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-panel)] shadow-2xl overflow-hidden flex flex-col max-h-[88vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3.5 bg-[var(--wa-header)] border-b border-[var(--wa-border)]">
          <div className="flex items-center gap-2.5">
            <Users className="w-5 h-5 text-[var(--wa-accent)]" />
            <h2 className="text-base font-semibold text-[var(--wa-text)]">
              Edit Grup & Anggota
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Form ubah nama grup */}
        <form
          onSubmit={handleSaveName}
          className="p-3.5 border-b border-[var(--wa-border)] flex items-end gap-2"
        >
          <div className="flex-1">
            <label
              htmlFor="editGroupName"
              className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
            >
              Nama Grup
            </label>
            <input
              id="editGroupName"
              type="text"
              maxLength={60}
              value={groupName}
              onChange={(e) => setGroupName(e.target.value)}
              className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2 text-sm text-[var(--wa-text)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
            />
          </div>
          <button
            type="submit"
            disabled={
              savingName ||
              groupName.trim().length < 2 ||
              groupName.trim() === (conversation.groupName ?? "")
            }
            className="h-9 px-3.5 rounded-xl bg-[var(--wa-accent)] hover:bg-[var(--wa-accent-hover)] disabled:opacity-45 text-[#0b141a] text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
          >
            {savingName ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : nameSaved ? (
              <Check className="w-3.5 h-3.5" />
            ) : null}
            {nameSaved ? "Tersimpan" : "Simpan"}
          </button>
        </form>

        <div className="flex-1 overflow-y-auto wa-scroll p-3.5 space-y-4">
          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}

          {/* Daftar anggota saat ini */}
          <div>
            <p className="text-xs font-semibold text-[var(--wa-text-muted)] uppercase tracking-wider mb-2">
              Anggota Saat Ini ({conversation.members.length})
            </p>
            <ul className="space-y-1">
              {conversation.members.map((member) => {
                const isSelf = member.id === currentUserId;
                const isBusy = busyUserId === member.id;
                return (
                  <li
                    key={member.id}
                    className="flex items-center gap-3 rounded-xl px-2.5 py-2 bg-[var(--wa-header)]/50"
                  >
                    <Avatar
                      name={member.full_name}
                      avatarUrl={member.avatar_url}
                      size="sm"
                      online={onlineUserIds.has(member.id)}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-[var(--wa-text)] truncate">
                        {isSelf ? `${member.full_name} (Anda)` : member.full_name}
                      </p>
                      <p className="text-[11px] text-[var(--wa-text-muted)] truncate">
                        @{member.username}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleRemove(member.id)}
                      className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-medium text-rose-400 hover:bg-rose-500/15 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                    >
                      {isBusy ? (
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                      ) : (
                        <UserMinus className="w-3.5 h-3.5" />
                      )}
                      {isSelf ? "Keluar" : "Hapus"}
                    </button>
                  </li>
                );
              })}
            </ul>
          </div>

          {/* Tambah anggota baru */}
          <div className="pt-2 border-t border-[var(--wa-border)]">
            <p className="text-xs font-semibold text-[var(--wa-text-muted)] uppercase tracking-wider mb-2">
              Tambah Anggota
            </p>
            <div className="flex items-center gap-2.5 rounded-xl bg-[var(--wa-input-bg)] px-3 py-2 mb-2.5">
              <Search className="w-4 h-4 text-[var(--wa-text-muted)] shrink-0" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="Masukkan username persis (contoh: budi_s)"
                className="w-full bg-transparent text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none"
              />
            </div>

            {loadingCandidates ? (
              <div className="flex items-center justify-center py-6 text-[var(--wa-text-muted)] gap-2 text-xs">
                <Loader2 className="w-4 h-4 animate-spin" />
                Mencari pengguna...
              </div>
            ) : nonMembers.length === 0 ? (
              <p className="text-xs text-[var(--wa-text-muted)] text-center py-5">
                {!query.trim().replace(/^@/, "")
                  ? "Ketik username lengkap (persis) untuk menambahkan anggota."
                  : candidates.length > 0
                    ? "Pengguna tersebut sudah ada di dalam grup."
                    : `Username @${query.trim().replace(/^@/, "").toLowerCase()} tidak ditemukan.`}
              </p>
            ) : (
              <ul className="space-y-1">
                {nonMembers.map((user) => {
                  const isBusy = busyUserId === user.id;
                  return (
                    <li
                      key={user.id}
                      className="flex items-center gap-3 rounded-xl px-2.5 py-2 hover:bg-[var(--wa-hover)] transition-colors"
                    >
                      <Avatar
                        name={user.full_name}
                        avatarUrl={user.avatar_url}
                        size="sm"
                        online={onlineUserIds.has(user.id)}
                      />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-[var(--wa-text)] truncate">
                          {user.full_name}
                        </p>
                        <p className="text-[11px] text-[var(--wa-text-muted)] truncate">
                          @{user.username}
                        </p>
                      </div>
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => void handleAdd(user.id)}
                        className="inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-[11px] font-semibold bg-[var(--wa-accent)]/20 text-[var(--wa-accent)] hover:bg-[var(--wa-accent)]/30 disabled:opacity-50 transition-colors cursor-pointer shrink-0"
                      >
                        {isBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <UserPlus className="w-3.5 h-3.5" />
                        )}
                        Tambah
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
