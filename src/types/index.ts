export type UserRole = 'admin' | 'tenant';

export interface UserAccount {
  id: string; // 'admin54' | 'appt01'..'appt40'
  password: string;
  role: UserRole;
  fullName: string;
  apartment: string; // e.g., 'Syndic' | 'Appt 01'
  floor: number; // 0 = RDC / Syndic, 1..9 (4 appts par niveau)
  phone: string;
  email: string;
  avatarColor: string;
  isOnline: boolean;
  lastSeenAt: number;
  bio?: string;
}

export type PostCategory = 'official' | 'works' | 'discussion';

export type ReactionType = 'like' | 'solidarity' | 'useful' | 'bravo';

export interface PostMedia {
  id: string;
  type: 'image' | 'video';
  url: string;
  caption?: string;
}

export interface CommentItem {
  id: string;
  authorId: string;
  content: string;
  createdAt: number;
  likes: string[]; // userIds
  replies: CommentItem[];
}

export interface FeedPost {
  id: string;
  authorId: string;
  category: PostCategory;
  title?: string;
  content: string;
  media: PostMedia[];
  pinned: boolean;
  createdAt: number;
  reactions: Record<ReactionType, string[]>; // userId lists
  comments: CommentItem[];
}

export type WorkStatus = 'planned' | 'in_progress' | 'completed';

export interface BuildingWork {
  id: string;
  title: string;
  description: string;
  category: string;
  status: WorkStatus;
  startDate: string; // YYYY-MM-DD
  endDate: string; // YYYY-MM-DD
  budget: number;
  contractor: string;
  progress: number; // 0..100
  media: PostMedia[];
  createdAt: number;
  updatedAt: number;
}

export type FeeType = 'monthly' | 'annual' | 'exceptional';
export type PaymentStatus = 'paid' | 'pending' | 'overdue';

export interface FeeCampaign {
  id: string;
  title: string;
  description: string;
  type: FeeType;
  amount: number;
  periodLabel: string; // e.g. 'Janvier 2027', 'Année 2027'
  dueDate: string; // YYYY-MM-DD
  createdAt: number;
}

export interface TenantPayment {
  id: string;
  campaignId: string;
  tenantId: string; // appt01..appt40
  amount: number;
  status: PaymentStatus;
  paidAt?: string; // YYYY-MM-DD
  note?: string;
}

export type ConversationType = 'general' | 'group' | 'direct';

export interface Conversation {
  id: string;
  type: ConversationType;
  name: string;
  description?: string;
  participantIds: string[];
  createdBy: string;
  createdAt: number;
  lastMessageAt: number;
  unreadBy: Record<string, number>;
}

export type MessageKind = 'text' | 'image' | 'video' | 'audio';

export interface ChatMessage {
  id: string;
  conversationId: string;
  senderId: string;
  kind: MessageKind;
  text?: string;
  mediaUrl?: string;
  audioDuration?: number; // seconds
  timestamp: number;
  isDemoExpired?: boolean;
}

export interface NotificationItem {
  id: string;
  userId: string | 'all';
  title: string;
  body: string;
  category: 'official' | 'works' | 'payment' | 'social' | 'message' | 'system';
  createdAt: number;
  readBy: string[];
  targetView?: AppView;
  targetId?: string;
}

export interface PurgeSummary {
  lastRunAt: number;
  totalPurged: number;
  lastBatchCount: number;
  lastBatchNote?: string;
}

export type AppView =
  | 'feed'
  | 'works'
  | 'dues'
  | 'messages'
  | 'directory'
  | 'notifications'
  | 'admin';

export interface AppDatabase {
  version: number;
  users: UserAccount[];
  posts: FeedPost[];
  works: BuildingWork[];
  campaigns: FeeCampaign[];
  payments: TenantPayment[];
  conversations: Conversation[];
  messages: ChatMessage[];
  notifications: NotificationItem[];
  purgeSummary: PurgeSummary;
}

export interface ChatHeadState {
  conversationId: string;
  minimized: boolean;
}

export interface ActiveCallState {
  id: string;
  conversationId: string;
  title: string;
  mode: 'audio' | 'video';
  isGroup: boolean;
  status: 'incoming' | 'ringing' | 'connected';
  startedAt: number;
  callerId: string;
  participantIds: string[];
  activeSpeakerId: string;
  micMuted: boolean;
  cameraOff: boolean;
  speakerOn: boolean;
}
