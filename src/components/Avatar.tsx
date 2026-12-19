"use client";

import React from "react";
import { getAvatarColor, getInitials } from "@/lib/format";

interface AvatarProps {
  name: string;
  avatarUrl?: string | null;
  size?: "sm" | "md" | "lg";
  online?: boolean;
}

const SIZE_CLASSES = {
  sm: "h-9 w-9 text-xs",
  md: "h-11 w-11 text-sm",
  lg: "h-12 w-12 text-base",
};

export function Avatar({ name, avatarUrl, size = "md", online = false }: AvatarProps) {
  const color = getAvatarColor(name);
  const initials = getInitials(name);

  return (
    <div className="relative shrink-0">
      {avatarUrl ? (
        <img
          src={avatarUrl}
          alt={name}
          className={`${SIZE_CLASSES[size]} rounded-full object-cover border border-black/10`}
        />
      ) : (
        <div
          className={`${SIZE_CLASSES[size]} ${color} rounded-full flex items-center justify-center font-semibold text-white select-none`}
        >
          {initials}
        </div>
      )}
      {online && (
        <span
          className="absolute bottom-0 right-0 block h-3 w-3 rounded-full bg-[#00a884] ring-2 ring-[var(--wa-panel)]"
          title="Online"
        />
      )}
    </div>
  );
}
