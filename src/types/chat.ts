export interface Profile {
  id: string;
  email: string;
  username: string;
  full_name: string;
  avatar_url: string | null;
  bio: string | null;
  created_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  sender_id: string;
  content: string;
  created_at: string;
  read_at: string | null;
}

export interface ConversationPreview {
  id: string;
  updated_at: string;
  isGroup: boolean;
  groupName: string | null;
  groupAvatarUrl: string | null;
  otherUser: Profile | null;
  members: Profile[];
  lastMessage: Message | null;
  unreadCount: number;
}
