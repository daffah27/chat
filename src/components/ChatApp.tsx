"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import type { ConversationPreview, Message, Profile } from "@/types/chat";
import { ChatSidebar } from "./ChatSidebar";
import { ChatWindow } from "./ChatWindow";
import { EditGroupMembersModal } from "./EditGroupMembersModal";
import { EditProfileModal } from "./EditProfileModal";
import { NewChatModal } from "./NewChatModal";
import { NewGroupModal } from "./NewGroupModal";

interface ChatAppProps {
  initialUser: Profile;
}

export function ChatApp({ initialUser }: ChatAppProps) {
  const router = useRouter();
  const supabase = useMemo(() => createClient(), []);

  const [currentUser, setCurrentUser] = useState<Profile>(initialUser);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [conversations, setConversations] = useState<ConversationPreview[]>([]);
  const [loadingConversations, setLoadingConversations] = useState(true);
  const [activeConversationId, setActiveConversationId] = useState<string | null>(null);
  const [messages, setMessages] = useState<Message[]>([]);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [newChatOpen, setNewChatOpen] = useState(false);
  const [newGroupOpen, setNewGroupOpen] = useState(false);
  const [editGroupOpen, setEditGroupOpen] = useState(false);
  const [editProfileOpen, setEditProfileOpen] = useState(false);
  const [onlineUserIds, setOnlineUserIds] = useState<Set<string>>(new Set());
  const [typingByConversation, setTypingByConversation] = useState<Map<string, string>>(
    new Map()
  );

  const activeConvIdRef = useRef<string | null>(null);
  const typingTimersRef = useRef<Map<string, ReturnType<typeof setTimeout>>>(new Map());
  const lastTypingSentRef = useRef<number>(0);
  const presenceChannelRef = useRef<ReturnType<typeof supabase.channel> | null>(null);

  useEffect(() => {
    activeConvIdRef.current = activeConversationId;
  }, [activeConversationId]);

  // Sinkron tema dark/light dengan localStorage
  useEffect(() => {
    const saved = window.localStorage.getItem("ngobrol-theme");
    const next = saved === "light" ? "light" : "dark";
    setTheme(next);
    document.documentElement.classList.toggle("dark", next === "dark");
  }, []);

  function toggleTheme() {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      window.localStorage.setItem("ngobrol-theme", next);
      document.documentElement.classList.toggle("dark", next === "dark");
      return next;
    });
  }

  // Ambil seluruh daftar percakapan + lawan bicara + pesan terakhir + jumlah belum dibaca
  const fetchConversations = useCallback(async () => {
    try {
      const { data: memberRows, error: memberErr } = await supabase
        .from("conversation_members")
        .select("conversation_id")
        .eq("user_id", initialUser.id);

      if (memberErr || !memberRows || memberRows.length === 0) {
        setConversations([]);
        return;
      }

      const convIds = memberRows.map((row) => row.conversation_id as string);

      const [{ data: convRows }, { data: allMembers }, { data: allMessages }] =
        await Promise.all([
          supabase
            .from("conversations")
            .select("id, updated_at, is_group, name, avatar_url")
            .in("id", convIds)
            .order("updated_at", { ascending: false }),
          supabase
            .from("conversation_members")
            .select(
              "conversation_id, user_id, profiles(id, email, username, full_name, avatar_url, bio, created_at)"
            )
            .in("conversation_id", convIds),
          supabase
            .from("messages")
            .select("*")
            .in("conversation_id", convIds)
            .order("created_at", { ascending: false }),
        ]);

      const membersByConv = new Map<string, Profile[]>();
      for (const row of allMembers ?? []) {
        const profile = row.profiles as unknown as Profile | null;
        if (!profile) continue;
        const cid = row.conversation_id as string;
        const list = membersByConv.get(cid) ?? [];
        if (!list.some((m) => m.id === profile.id)) {
          list.push(profile);
        }
        membersByConv.set(cid, list);
      }

      const lastMessageByConv = new Map<string, Message>();
      const unreadByConv = new Map<string, number>();

      for (const raw of (allMessages ?? []) as Message[]) {
        if (!lastMessageByConv.has(raw.conversation_id)) {
          lastMessageByConv.set(raw.conversation_id, raw);
        }
        if (raw.sender_id !== initialUser.id && !raw.read_at) {
          unreadByConv.set(
            raw.conversation_id,
            (unreadByConv.get(raw.conversation_id) ?? 0) + 1
          );
        }
      }

      const activeId = activeConvIdRef.current;

      const previews: ConversationPreview[] = [];
      for (const conv of convRows ?? []) {
        const convId = conv.id as string;
        const members = membersByConv.get(convId) ?? [];
        const isGroup = Boolean(conv.is_group);
        const otherUser = isGroup
          ? null
          : (members.find((m) => m.id !== initialUser.id) ?? null);

        if (!isGroup && !otherUser) continue;

        previews.push({
          id: convId,
          updated_at: conv.updated_at as string,
          isGroup,
          groupName: (conv.name as string | null) ?? null,
          groupAvatarUrl: (conv.avatar_url as string | null) ?? null,
          otherUser,
          members,
          lastMessage: lastMessageByConv.get(convId) ?? null,
          unreadCount: convId === activeId ? 0 : (unreadByConv.get(convId) ?? 0),
        });
      }

      previews.sort((a, b) => {
        const tA = new Date(a.lastMessage?.created_at ?? a.updated_at).getTime();
        const tB = new Date(b.lastMessage?.created_at ?? b.updated_at).getTime();
        return tB - tA;
      });

      setConversations(previews);
    } finally {
      setLoadingConversations(false);
    }
  }, [supabase, initialUser.id]);

  // Helper: terapkan read_at pada state lokal untuk semua pesan lawan bicara di percakapan tertentu
  const applyReadReceiptLocally = useCallback(
    (conversationId: string, readerId: string, readAt: string) => {
      if (activeConvIdRef.current === conversationId) {
        setMessages((prev) =>
          prev.map((m) =>
            m.conversation_id === conversationId &&
            m.sender_id !== readerId &&
            !m.read_at
              ? { ...m, read_at: readAt }
              : m
          )
        );
      }

      setConversations((prev) =>
        prev.map((c) => {
          if (c.id !== conversationId) return c;
          const updatedLast =
            c.lastMessage &&
            c.lastMessage.sender_id !== readerId &&
            !c.lastMessage.read_at
              ? { ...c.lastMessage, read_at: readAt }
              : c.lastMessage;
          return {
            ...c,
            lastMessage: updatedLast,
            unreadCount: readerId === initialUser.id ? 0 : c.unreadCount,
          };
        })
      );
    },
    [initialUser.id]
  );

  // Tandai semua pesan lawan bicara di percakapan aktif sebagai sudah dibaca
  const markConversationRead = useCallback(
    async (conversationId: string, force = false) => {
      if (
        !force &&
        typeof document !== "undefined" &&
        document.visibilityState !== "visible"
      ) {
        return;
      }

      const now = new Date().toISOString();

      // Optimistic: langsung hilangkan badge unread di UI pengguna sekarang
      applyReadReceiptLocally(conversationId, initialUser.id, now);

      try {
        const res = await fetch("/api/messages/read", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ conversationId }),
        });

        if (!res.ok) {
          console.error("Gagal menandai pesan sudah dibaca (HTTP", res.status, ")");
          return;
        }

        const result = (await res.json()) as {
          ok?: boolean;
          readAt?: string;
          updatedCount?: number;
        };

        // Broadcast ke pengirim agar centang biru langsung berubah instan
        if (presenceChannelRef.current && (result.updatedCount ?? 0) > 0) {
          void presenceChannelRef.current.send({
            type: "broadcast",
            event: "read",
            payload: {
              conversationId,
              readerId: initialUser.id,
              readAt: result.readAt ?? now,
            },
          });
        }
      } catch (err) {
        console.error("Gagal menghubungi /api/messages/read:", err);
      }
    },
    [initialUser.id, applyReadReceiptLocally]
  );

  // Pilih percakapan: sinkronkan ref & langsung bersihkan unreadCount sebelum fetch selesai
  const handleSelectConversation = useCallback(
    (conversationId: string) => {
      activeConvIdRef.current = conversationId;
      setActiveConversationId(conversationId);
      setConversations((prev) =>
        prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
      );
      void markConversationRead(conversationId, true);
    },
    [markConversationRead]
  );

  // Ambil riwayat pesan saat membuka percakapan (dengan guard anti race-condition)
  const fetchMessages = useCallback(
    async (conversationId: string) => {
      setLoadingMessages(true);
      try {
        const { data } = await supabase
          .from("messages")
          .select("*")
          .eq("conversation_id", conversationId)
          .order("created_at", { ascending: true });

        if (activeConvIdRef.current !== conversationId) return;

        const fetched = (data ?? []) as Message[];
        setMessages(fetched);

        // Selalu paksa sinkron status baca saat user benar-benar membuka room
        const hasUnread = fetched.some(
          (m) => m.sender_id !== initialUser.id && !m.read_at
        );
        if (hasUnread) {
          await markConversationRead(conversationId, true);
        } else {
          setConversations((prev) =>
            prev.map((c) => (c.id === conversationId ? { ...c, unreadCount: 0 } : c))
          );
        }
      } finally {
        if (activeConvIdRef.current === conversationId) {
          setLoadingMessages(false);
        }
      }
    },
    [supabase, initialUser.id, markConversationRead]
  );

  // Tandai dibaca saat user kembali ke tab atau fokus jendela browser
  useEffect(() => {
    function handleVisibilityOrFocus() {
      if (document.visibilityState === "visible" && activeConvIdRef.current) {
        void markConversationRead(activeConvIdRef.current);
      }
    }

    document.addEventListener("visibilitychange", handleVisibilityOrFocus);
    window.addEventListener("focus", handleVisibilityOrFocus);
    return () => {
      document.removeEventListener("visibilitychange", handleVisibilityOrFocus);
      window.removeEventListener("focus", handleVisibilityOrFocus);
    };
  }, [markConversationRead]);

  useEffect(() => {
    void fetchConversations();
  }, [fetchConversations]);

  useEffect(() => {
    if (!activeConversationId) {
      setMessages([]);
      return;
    }
    void fetchMessages(activeConversationId);
  }, [activeConversationId, fetchMessages]);

  // Supabase Realtime: pesan baru, status dibaca, online presence, dan typing indicator
  useEffect(() => {
    const dbChannel = supabase
      .channel("ngobrol-db-changes")
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "messages" },
        (payload) => {
          const newMsg = payload.new as Message;

          if (newMsg.conversation_id === activeConvIdRef.current) {
            setMessages((prev) =>
              prev.some((m) => m.id === newMsg.id) ? prev : [...prev, newMsg]
            );
            if (newMsg.sender_id !== initialUser.id) {
              void markConversationRead(newMsg.conversation_id).then(() => {
                void fetchConversations();
              });
              return;
            }
          }

          void fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "messages" },
        (payload) => {
          const updated = payload.new as Message;
          if (updated.conversation_id === activeConvIdRef.current) {
            setMessages((prev) =>
              prev.map((m) =>
                m.id === updated.id
                  ? { ...m, ...updated, read_at: updated.read_at ?? m.read_at }
                  : m
              )
            );
          }
          setConversations((prev) =>
            prev.map((c) => {
              if (c.id !== updated.conversation_id) return c;
              const isLast = c.lastMessage?.id === updated.id;
              return {
                ...c,
                lastMessage: isLast
                  ? {
                      ...c.lastMessage!,
                      ...updated,
                      read_at: updated.read_at ?? c.lastMessage!.read_at,
                    }
                  : c.lastMessage,
                unreadCount:
                  updated.sender_id !== initialUser.id && updated.read_at
                    ? Math.max(0, c.unreadCount - 1)
                    : c.unreadCount,
              };
            })
          );
        }
      )
      .on(
        "postgres_changes",
        { event: "INSERT", schema: "public", table: "conversation_members" },
        () => {
          void fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "DELETE", schema: "public", table: "conversation_members" },
        () => {
          void fetchConversations();
        }
      )
      .on(
        "postgres_changes",
        { event: "UPDATE", schema: "public", table: "conversations" },
        () => {
          void fetchConversations();
        }
      )
      .subscribe();

    const presenceChannel = supabase.channel("ngobrol-presence", {
      config: { presence: { key: initialUser.id } },
    });

    presenceChannel
      .on("presence", { event: "sync" }, () => {
        const state = presenceChannel.presenceState();
        setOnlineUserIds(new Set(Object.keys(state)));
      })
      .on("broadcast", { event: "read" }, ({ payload }) => {
        const convId = payload?.conversationId as string | undefined;
        const readerId = payload?.readerId as string | undefined;
        const readAt = payload?.readAt as string | undefined;
        if (!convId || !readerId || !readAt) return;
        applyReadReceiptLocally(convId, readerId, readAt);
      })
      .on("broadcast", { event: "typing" }, ({ payload }) => {
        const convId = payload?.conversationId as string | undefined;
        const senderId = payload?.senderId as string | undefined;
        const senderName = (payload?.senderName as string | undefined) ?? "Seseorang";
        if (!convId || !senderId || senderId === initialUser.id) return;

        setTypingByConversation((prev) => {
          const next = new Map(prev);
          next.set(convId, senderName);
          return next;
        });

        const existingTimer = typingTimersRef.current.get(convId);
        if (existingTimer) clearTimeout(existingTimer);

        const timer = setTimeout(() => {
          setTypingByConversation((prev) => {
            const next = new Map(prev);
            next.delete(convId);
            return next;
          });
          typingTimersRef.current.delete(convId);
        }, 2500);

        typingTimersRef.current.set(convId, timer);
      })
      .subscribe(async (status) => {
        if (status === "SUBSCRIBED") {
          await presenceChannel.track({
            user_id: initialUser.id,
            online_at: new Date().toISOString(),
          });
        }
      });

    presenceChannelRef.current = presenceChannel;

    return () => {
      for (const timer of typingTimersRef.current.values()) {
        clearTimeout(timer);
      }
      typingTimersRef.current.clear();
      void supabase.removeChannel(dbChannel);
      void supabase.removeChannel(presenceChannel);
      presenceChannelRef.current = null;
    };
  }, [
    supabase,
    initialUser.id,
    fetchConversations,
    markConversationRead,
    applyReadReceiptLocally,
  ]);

  async function handleSelectNewUser(user: Profile) {
    const { data: convId, error } = await supabase.rpc(
      "get_or_create_direct_conversation",
      {
        p_current_user_id: initialUser.id,
        p_other_user_id: user.id,
      }
    );

    if (error || !convId) {
      throw error ?? new Error("Gagal membuat percakapan");
    }

    await fetchConversations();
    setActiveConversationId(convId as string);
  }

  async function handleCreateGroup(name: string, memberIds: string[]) {
    const { data: convId, error } = await supabase.rpc(
      "create_group_conversation",
      {
        p_creator_id: initialUser.id,
        p_name: name,
        p_member_ids: memberIds,
      }
    );

    if (error || !convId) {
      throw error ?? new Error("Gagal membuat grup");
    }

    await fetchConversations();
    setActiveConversationId(convId as string);
  }

  async function handleAddGroupMember(conversationId: string, memberId: string) {
    const { error } = await supabase.rpc("add_group_members", {
      p_conversation_id: conversationId,
      p_member_ids: [memberId],
    });
    if (error) throw error;
    await fetchConversations();
  }

  async function handleRemoveGroupMember(conversationId: string, memberId: string) {
    const { error } = await supabase.rpc("remove_group_member", {
      p_conversation_id: conversationId,
      p_member_id: memberId,
    });
    if (error) throw error;
    if (memberId === initialUser.id && activeConvIdRef.current === conversationId) {
      setActiveConversationId(null);
    }
    await fetchConversations();
  }

  async function handleRenameGroup(conversationId: string, name: string) {
    const { error } = await supabase.rpc("rename_group_conversation", {
      p_conversation_id: conversationId,
      p_name: name,
    });
    if (error) throw error;
    await fetchConversations();
  }

  async function handleSendMessage(content: string) {
    if (!activeConversationId) return;
    setSending(true);
    try {
      const { data, error } = await supabase
        .from("messages")
        .insert({
          conversation_id: activeConversationId,
          sender_id: initialUser.id,
          content,
        })
        .select("*")
        .single();

      if (!error && data) {
        const inserted = data as Message;
        setMessages((prev) =>
          prev.some((m) => m.id === inserted.id) ? prev : [...prev, inserted]
        );
        setConversations((prev) => {
          const updated = prev.map((c) =>
            c.id === activeConversationId
              ? {
                  ...c,
                  updated_at: inserted.created_at,
                  lastMessage: inserted,
                  unreadCount: 0,
                }
              : c
          );
          updated.sort((a, b) => {
            const tA = new Date(a.lastMessage?.created_at ?? a.updated_at).getTime();
            const tB = new Date(b.lastMessage?.created_at ?? b.updated_at).getTime();
            return tB - tA;
          });
          return updated;
        });
        void markConversationRead(activeConversationId, true);
        void fetchConversations();
      }
    } finally {
      setSending(false);
    }
  }

  function handleTyping() {
    if (!activeConversationId || !presenceChannelRef.current) return;
    const now = Date.now();
    if (now - lastTypingSentRef.current < 1200) return;
    lastTypingSentRef.current = now;

    const firstName = currentUser.full_name.trim().split(/\s+/)[0] || currentUser.username;
    void presenceChannelRef.current.send({
      type: "broadcast",
      event: "typing",
      payload: {
        conversationId: activeConversationId,
        senderId: initialUser.id,
        senderName: firstName,
      },
    });
  }

  function handleProfileUpdated(updated: Profile) {
    setCurrentUser(updated);
    setConversations((prev) =>
      prev.map((c) => ({
        ...c,
        members: c.members.map((m) => (m.id === updated.id ? updated : m)),
      }))
    );
  }

  async function handleLogout() {
    await fetch("/api/auth/logout", { method: "POST" });
    router.push("/login");
    router.refresh();
  }

  const activeConversation =
    conversations.find((c) => c.id === activeConversationId) ?? null;

  return (
    <div className="h-[100dvh] w-full flex overflow-hidden bg-[var(--wa-panel)]">
      {/* Sidebar: tersembunyi di mobile saat sedang membuka room chat */}
      <div
        className={`${
          activeConversationId ? "hidden md:flex" : "flex"
        } h-full w-full md:w-auto shrink-0`}
      >
        <ChatSidebar
          currentUser={currentUser}
          conversations={conversations}
          activeConversationId={activeConversationId}
          onlineUserIds={onlineUserIds}
          typingByConversation={typingByConversation}
          theme={theme}
          loading={loadingConversations}
          onToggleTheme={toggleTheme}
          onSelectConversation={handleSelectConversation}
          onOpenNewChat={() => setNewChatOpen(true)}
          onOpenNewGroup={() => setNewGroupOpen(true)}
          onOpenEditProfile={() => setEditProfileOpen(true)}
          onLogout={() => void handleLogout()}
        />
      </div>

      {/* Chat Window: di mobile tampil penuh saat percakapan dipilih */}
      <div
        className={`${
          activeConversationId ? "flex" : "hidden md:flex"
        } flex-1 h-full min-w-0`}
      >
        <ChatWindow
          currentUserId={initialUser.id}
          conversation={activeConversation}
          messages={messages}
          loadingMessages={loadingMessages}
          isOtherOnline={
            activeConversation && !activeConversation.isGroup && activeConversation.otherUser
              ? onlineUserIds.has(activeConversation.otherUser.id)
              : false
          }
          typingSenderName={
            activeConversation
              ? (typingByConversation.get(activeConversation.id) ?? null)
              : null
          }
          onlineUserIds={onlineUserIds}
          sending={sending}
          onBack={() => setActiveConversationId(null)}
          onSendMessage={handleSendMessage}
          onTyping={handleTyping}
          onOpenNewChat={() => setNewChatOpen(true)}
          onOpenNewGroup={() => setNewGroupOpen(true)}
          onEditGroup={() => setEditGroupOpen(true)}
        />
      </div>

      <NewChatModal
        open={newChatOpen}
        currentUserId={initialUser.id}
        onlineUserIds={onlineUserIds}
        onClose={() => setNewChatOpen(false)}
        onSelectUser={handleSelectNewUser}
      />

      <NewGroupModal
        open={newGroupOpen}
        currentUserId={initialUser.id}
        onlineUserIds={onlineUserIds}
        onClose={() => setNewGroupOpen(false)}
        onCreateGroup={handleCreateGroup}
      />

      <EditGroupMembersModal
        open={editGroupOpen}
        conversation={activeConversation}
        currentUserId={currentUser.id}
        onlineUserIds={onlineUserIds}
        onClose={() => setEditGroupOpen(false)}
        onAddMember={handleAddGroupMember}
        onRemoveMember={handleRemoveGroupMember}
        onRenameGroup={handleRenameGroup}
      />

      <EditProfileModal
        open={editProfileOpen}
        user={currentUser}
        onClose={() => setEditProfileOpen(false)}
        onUpdated={handleProfileUpdated}
      />
    </div>
  );
}
