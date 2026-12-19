"use client";

import React, { useEffect, useState } from "react";
import { Check, Loader2, Lock, UserCog, X } from "lucide-react";
import type { Profile } from "@/types/chat";
import { Avatar } from "./Avatar";

interface EditProfileModalProps {
  open: boolean;
  user: Profile;
  onClose: () => void;
  onUpdated: (updated: Profile) => void;
}

export function EditProfileModal({
  open,
  user,
  onClose,
  onUpdated,
}: EditProfileModalProps) {
  const [fullName, setFullName] = useState(user.full_name);
  const [username, setUsername] = useState(user.username);
  const [bio, setBio] = useState(user.bio ?? "");
  const [avatarUrl, setAvatarUrl] = useState(user.avatar_url ?? "");
  const [showPasswordFields, setShowPasswordFields] = useState(false);
  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (!open) return;
    setFullName(user.full_name);
    setUsername(user.username);
    setBio(user.bio ?? "");
    setAvatarUrl(user.avatar_url ?? "");
    setShowPasswordFields(false);
    setCurrentPassword("");
    setNewPassword("");
    setError(null);
    setSaved(false);
  }, [open, user]);

  if (!open) return null;

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaved(false);

    try {
      const res = await fetch("/api/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName: fullName.trim(),
          username: username.trim().toLowerCase(),
          bio: bio.trim(),
          avatarUrl: avatarUrl.trim(),
          currentPassword: showPasswordFields ? currentPassword : "",
          newPassword: showPasswordFields ? newPassword : "",
        }),
      });

      const data = (await res.json()) as { user?: Profile; error?: string };

      if (!res.ok || !data.user) {
        setError(data.error ?? "Gagal memperbarui profil.");
        return;
      }

      onUpdated(data.user);
      setSaved(true);
      setCurrentPassword("");
      setNewPassword("");
      setTimeout(() => {
        setSaved(false);
        onClose();
      }, 700);
    } catch {
      setError("Terjadi kesalahan koneksi. Silakan coba lagi.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-[2px]"
      onClick={() => !saving && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-md rounded-2xl border border-[var(--wa-border)] bg-[var(--wa-panel)] shadow-2xl overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-4 py-3.5 bg-[var(--wa-header)] border-b border-[var(--wa-border)]">
          <div className="flex items-center gap-2.5">
            <UserCog className="w-5 h-5 text-[var(--wa-accent)]" />
            <h2 className="text-base font-semibold text-[var(--wa-text)]">Edit Profil</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="h-8 w-8 rounded-full flex items-center justify-center text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] hover:text-[var(--wa-text)] transition-colors cursor-pointer"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="flex-1 overflow-y-auto wa-scroll p-4 space-y-4">
          {/* Preview Avatar */}
          <div className="flex flex-col items-center gap-1.5 py-2">
            <Avatar
              name={fullName || user.full_name}
              avatarUrl={avatarUrl.trim() || null}
              size="lg"
            />
            <p className="text-xs text-[var(--wa-text-muted)]">{user.email}</p>
          </div>

          <div>
            <label
              htmlFor="profileFullName"
              className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
            >
              Nama Lengkap
            </label>
            <input
              id="profileFullName"
              type="text"
              required
              maxLength={60}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2.5 text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="profileUsername"
              className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
            >
              Username
            </label>
            <input
              id="profileUsername"
              type="text"
              required
              maxLength={32}
              value={username}
              onChange={(e) =>
                setUsername(e.target.value.toLowerCase().replace(/[^a-z0-9_]/g, ""))
              }
              className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2.5 text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="profileBio"
              className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
            >
              Info / Bio
            </label>
            <input
              id="profileBio"
              type="text"
              maxLength={160}
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              placeholder="Hai! Saya menggunakan Ngobrol."
              className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2.5 text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
            />
          </div>

          <div>
            <label
              htmlFor="profileAvatar"
              className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
            >
              URL Foto Profil (opsional)
            </label>
            <input
              id="profileAvatar"
              type="url"
              value={avatarUrl}
              onChange={(e) => setAvatarUrl(e.target.value)}
              placeholder="https://contoh.com/foto.jpg"
              className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2.5 text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
            />
          </div>

          {/* Toggle ganti password */}
          <div className="pt-2 border-t border-[var(--wa-border)]">
            <button
              type="button"
              onClick={() => setShowPasswordFields((prev) => !prev)}
              className="inline-flex items-center gap-2 text-xs font-medium text-[var(--wa-accent)] hover:underline cursor-pointer"
            >
              <Lock className="w-3.5 h-3.5" />
              {showPasswordFields ? "Batal ganti password" : "Ganti password"}
            </button>

            {showPasswordFields && (
              <div className="mt-3 space-y-3">
                <div>
                  <label
                    htmlFor="currentPassword"
                    className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
                  >
                    Password Lama
                  </label>
                  <input
                    id="currentPassword"
                    type="password"
                    value={currentPassword}
                    onChange={(e) => setCurrentPassword(e.target.value)}
                    placeholder="Masukkan password lama"
                    className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2.5 text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="newPassword"
                    className="block text-xs font-medium text-[var(--wa-text-muted)] mb-1.5"
                  >
                    Password Baru
                  </label>
                  <input
                    id="newPassword"
                    type="password"
                    minLength={6}
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="Minimal 6 karakter"
                    className="w-full rounded-xl bg-[var(--wa-input-bg)] px-3.5 py-2.5 text-sm text-[var(--wa-text)] placeholder-[var(--wa-text-muted)] focus:outline-none focus:ring-1 focus:ring-[var(--wa-accent)]"
                  />
                </div>
              </div>
            )}
          </div>

          {error && (
            <p className="text-xs text-rose-400 bg-rose-500/10 border border-rose-500/20 rounded-xl px-3 py-2">
              {error}
            </p>
          )}
        </div>

        <div className="p-3.5 bg-[var(--wa-header)] border-t border-[var(--wa-border)] flex items-center justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            className="rounded-full px-4 py-2 text-xs font-medium text-[var(--wa-text-muted)] hover:bg-[var(--wa-hover)] transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-1.5 rounded-full bg-[var(--wa-accent)] hover:bg-[var(--wa-accent-hover)] disabled:opacity-50 text-[#0b141a] font-semibold text-xs px-5 py-2 transition-colors cursor-pointer"
          >
            {saving ? (
              <Loader2 className="w-3.5 h-3.5 animate-spin" />
            ) : saved ? (
              <Check className="w-3.5 h-3.5" />
            ) : null}
            {saved ? "Tersimpan" : "Simpan Perubahan"}
          </button>
        </div>
      </form>
    </div>
  );
}
