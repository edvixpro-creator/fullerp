/**
 * PortalChatPage — shared by Teacher, Parent, and Student portals.
 * Shows only direct (1-on-1) conversations relevant to the user's role.
 * The API at /api/chat/users returns role-appropriate people automatically.
 */
import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import {
  MessageSquare, Send, User, Search, ChevronLeft,
  PenSquare, Check, Loader2, ArrowLeft,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────
type Room = {
  id: string;
  type: string;
  name: string | null;
  description: string | null;
  isReadOnly: boolean;
  updatedAt: string;
  lastMessage: Message | null;
  unreadCount: number;
};

type Message = {
  id: string;
  roomId: string;
  senderId: string | null;
  senderName: string;
  senderRole: string;
  content: string;
  messageType: string;
  createdAt: string;
};

type ChatUser = {
  id: string;
  name: string;
  role: string;
  email: string | null;
};

// ── Constants ─────────────────────────────────────────────────────────────────
const ROLE_LABELS: Record<string, string> = {
  school_admin: "Admin", admin: "Admin", teacher: "Teacher",
  parent: "Parent", student: "Student", system: "System",
  principal: "Principal", librarian: "Librarian", accountant: "Accountant",
  hr: "HR", counselor: "Counselor",
};

const ROLE_COLORS: Record<string, string> = {
  school_admin: "bg-indigo-100 text-indigo-700",
  admin: "bg-indigo-100 text-indigo-700",
  teacher: "bg-blue-100 text-blue-700",
  parent: "bg-violet-100 text-violet-700",
  student: "bg-amber-100 text-amber-700",
  system: "bg-slate-100 text-slate-400",
  principal: "bg-teal-100 text-teal-700",
  hr: "bg-orange-100 text-orange-700",
};

const AVATAR_COLORS = [
  "bg-blue-500", "bg-violet-500", "bg-emerald-500", "bg-amber-500",
  "bg-pink-500", "bg-teal-500", "bg-indigo-500", "bg-rose-500",
];

function avatarColor(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) % AVATAR_COLORS.length;
  return AVATAR_COLORS[h];
}

// ── Helpers ───────────────────────────────────────────────────────────────────
function timeLabel(dateStr: string) {
  const diffMins = Math.floor((Date.now() - new Date(dateStr).getTime()) / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`;
  return new Date(dateStr).toLocaleDateString("en-PK", { month: "short", day: "numeric" });
}

function Avatar({ name, size = "md" }: { name: string; size?: "sm" | "md" | "lg" }) {
  const sz = { sm: "h-8 w-8 text-xs", md: "h-10 w-10 text-sm", lg: "h-14 w-14 text-xl" }[size];
  return (
    <div className={`${sz} ${avatarColor(name)} rounded-full flex items-center justify-center font-bold text-white flex-shrink-0`}>
      {name.charAt(0).toUpperCase()}
    </div>
  );
}

function RoleTag({ role }: { role: string }) {
  return (
    <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${ROLE_COLORS[role] || "bg-slate-100 text-slate-500"}`}>
      {ROLE_LABELS[role] || role}
    </span>
  );
}

// ── API helpers ───────────────────────────────────────────────────────────────
async function apiFetch<T>(url: string, options?: RequestInit): Promise<T> {
  const r = await fetch(url, options);
  if (!r.ok) throw new Error(await r.text());
  return r.json();
}

const fetchRooms = () => apiFetch<Room[]>("/api/chat/rooms");
const fetchMessages = (id: string) => apiFetch<Message[]>(`/api/chat/rooms/${id}/messages`);
const fetchUsers = () => apiFetch<ChatUser[]>("/api/chat/users");
async function markRead(id: string) { await fetch(`/api/chat/rooms/${id}/read`, { method: "PATCH" }); }
async function openDM(targetUserId: string, targetName: string, targetRole: string, myName: string) {
  return apiFetch<Room>("/api/chat/direct", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targetUserId, targetName, targetRole, myName }),
  });
}
async function postMessage(roomId: string, content: string, senderName: string, senderRole: string) {
  return apiFetch<Message>(`/api/chat/rooms/${roomId}/messages`, {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, senderName, senderRole }),
  });
}

// ── People picker ─────────────────────────────────────────────────────────────
function PeoplePicker({
  open, onClose, myName, role: myRole, onSelect,
}: {
  open: boolean; onClose: () => void;
  myName: string; role: string;
  onSelect: (room: Room) => void;
}) {
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["chat-users", myRole],
    queryFn: fetchUsers,
    enabled: open,
    staleTime: 60_000,
  });

  const placeholderText = {
    teacher: "Search students or staff…",
    parent: "Search your child's teachers…",
    student: "Search your teachers…",
  }[myRole] || "Search people…";

  const filtered = users.filter(u =>
    !search || u.name.toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = async (user: ChatUser) => {
    setLoading(user.id);
    try {
      const room = await openDM(user.id, user.name, user.role, myName);
      onClose();
      setSearch("");
      onSelect(room);
    } catch {
      toast({ title: "Could not open conversation", variant: "destructive" });
    } finally { setLoading(null); }
  };

  return (
    <Dialog open={open} onOpenChange={v => !v && onClose()}>
      <DialogContent className="rounded-2xl max-w-sm p-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-0">
          <DialogTitle className="text-base">New Message</DialogTitle>
        </DialogHeader>
        <div className="px-4 pt-3 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              className="pl-8 h-8 text-xs rounded-xl border-slate-200 bg-slate-50"
              placeholder={placeholderText}
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
            />
          </div>
        </div>
        <div className="max-h-72 overflow-auto divide-y divide-slate-50">
          {isLoading ? (
            <div className="flex items-center justify-center py-10 gap-2 text-slate-400 text-sm">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading…
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-10 text-center text-sm text-slate-400">
              {users.length === 0 ? "No contacts found yet" : "No matches found"}
            </div>
          ) : (
            filtered.map(user => (
              <button key={user.id} onClick={() => handleSelect(user)} disabled={!!loading}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left group">
                <Avatar name={user.name} size="sm" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-700 truncate">{user.name}</p>
                  <p className="text-xs text-slate-400">{ROLE_LABELS[user.role] || user.role}</p>
                </div>
                {loading === user.id
                  ? <Loader2 className="h-4 w-4 animate-spin text-indigo-400 flex-shrink-0" />
                  : <Check className="h-4 w-4 text-indigo-300 opacity-0 group-hover:opacity-100 flex-shrink-0 transition-opacity" />}
              </button>
            ))
          )}
        </div>
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50">
          <p className="text-[11px] text-slate-400">Private messages are only visible to you and the recipient.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── Bubble ────────────────────────────────────────────────────────────────────
function Bubble({ msg, isOwn, entityId }: { msg: Message; isOwn: boolean; entityId: string }) {
  if (msg.messageType === "system") {
    return (
      <div className="flex justify-center my-2">
        <span className="text-[11px] text-slate-400 bg-slate-100 px-3 py-0.5 rounded-full">{msg.content}</span>
      </div>
    );
  }
  return (
    <div className={`flex gap-2 items-end mb-3 ${isOwn ? "flex-row-reverse" : "flex-row"}`}>
      <Avatar name={msg.senderName} size="sm" />
      <div className={`max-w-[72%] flex flex-col gap-0.5 ${isOwn ? "items-end" : "items-start"}`}>
        {!isOwn && (
          <div className="flex items-center gap-1.5 ml-1">
            <span className="text-xs font-semibold text-slate-600">{msg.senderName}</span>
            <RoleTag role={msg.senderRole} />
          </div>
        )}
        <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isOwn ? "bg-indigo-600 text-white rounded-br-md" : "bg-white dark:bg-gray-800 text-slate-800 shadow-sm border border-slate-100 rounded-bl-md"
        }`}>
          {msg.content}
        </div>
        <span className="text-[10px] text-slate-400 mx-1">{timeLabel(msg.createdAt)}</span>
      </div>
    </div>
  );
}

// ── Main component ────────────────────────────────────────────────────────────
export default function PortalChatPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [text, setText] = useState("");
  const [showThread, setShowThread] = useState(false);
  const bottomRef = useRef<HTMLDivElement>(null);

  const { data: me } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const myName: string = (me as any)?.name || (me as any)?.email || "User";
  const myRole: string = (me as any)?.activeRole || "school_admin";
  const myEntityId: string = (me as any)?.staffId || (me as any)?.studentId || (me as any)?.guardianId || (me as any)?.id || "";

  const { data: rooms = [], refetch: refetchRooms } = useQuery({
    queryKey: ["chat-rooms"],
    queryFn: fetchRooms,
    refetchInterval: 10_000,
  });

  const { data: messages = [], refetch: refetchMessages } = useQuery({
    queryKey: ["chat-messages", activeRoomId],
    queryFn: () => fetchMessages(activeRoomId!),
    enabled: !!activeRoomId,
    refetchInterval: 5_000,
  });

  // Filter to DM rooms only + search
  const dmRooms = rooms.filter(r =>
    r.type === "direct" &&
    (!search || (r.name ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  const activeRoom = rooms.find(r => r.id === activeRoomId);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    if (activeRoomId) {
      markRead(activeRoomId).then(() => refetchRooms());
      queryClient.invalidateQueries({ queryKey: ["chat-messages", activeRoomId] });
    }
  }, [activeRoomId]);

  const handleSelectRoom = (roomId: string) => {
    setActiveRoomId(roomId);
    setShowThread(true);
  };

  const handleDMOpened = (room: Room) => {
    refetchRooms();
    setActiveRoomId(room.id);
    setShowThread(true);
  };

  const handleSend = async () => {
    if (!text.trim() || !activeRoomId) return;
    const content = text.trim();
    setText("");
    try {
      await postMessage(activeRoomId, content, myName, myRole);
      refetchMessages();
      refetchRooms();
    } catch {
      toast({ title: "Failed to send", variant: "destructive" });
    }
  };

  const totalUnread = dmRooms.reduce((s, r) => s + r.unreadCount, 0);

  // Role-specific config
  const roleConfig = {
    teacher: { color: "indigo", label: "Student & Staff Messages", hint: "Message your students or colleagues" },
    parent: { color: "violet", label: "Teacher Messages", hint: "Message your child's teachers" },
    student: { color: "amber", label: "Teacher Messages", hint: "Message your teachers" },
  }[myRole] || { color: "indigo", label: "Direct Messages", hint: "Start a conversation" };

  const accentCls = {
    indigo: { hero: "from-indigo-900 via-indigo-950 to-slate-900", btn: "bg-indigo-600 hover:bg-indigo-700", glow: "bg-indigo-600/20", tab: "border-indigo-500 text-indigo-600", badge: "bg-indigo-600" },
    violet: { hero: "from-violet-900 via-violet-950 to-slate-900", btn: "bg-violet-600 hover:bg-violet-700", glow: "bg-violet-600/20", tab: "border-violet-500 text-violet-600", badge: "bg-violet-600" },
    amber: { hero: "from-amber-900 via-amber-950 to-slate-900", btn: "bg-amber-500 hover:bg-amber-600", glow: "bg-amber-500/20", tab: "border-amber-500 text-amber-600", badge: "bg-amber-500" },
  }[roleConfig.color] || {};

  // ── Conversation list ───────────────────────────────────────────────────────
  const ConversationList = (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800">
      {/* Header */}
      <div className="p-4 border-b dark:border-gray-700 border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <h2 className="text-base font-bold text-slate-800">{roleConfig.label}</h2>
          <Button size="sm" onClick={() => setPickerOpen(true)}
            className={`${accentCls.btn} rounded-xl gap-1.5 text-xs px-3 h-8 text-white`}>
            <PenSquare className="h-3.5 w-3.5" /> New
          </Button>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input className="pl-8 h-8 text-xs rounded-xl border-slate-200 bg-slate-50"
            placeholder="Search conversations…" value={search} onChange={e => setSearch(e.target.value)} />
        </div>
      </div>

      {/* List */}
      <div className="flex-1 overflow-auto">
        {dmRooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-4 text-center p-8">
            <div className="h-16 w-16 rounded-3xl bg-slate-100 flex items-center justify-center">
              <MessageSquare className="h-8 w-8 text-slate-300" />
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-500">No messages yet</p>
              <p className="text-xs text-slate-400 mt-1">{roleConfig.hint}</p>
            </div>
            <Button size="sm" onClick={() => setPickerOpen(true)}
              className={`${accentCls.btn} rounded-xl gap-1.5 text-xs px-4 h-8 text-white`}>
              <PenSquare className="h-3.5 w-3.5" /> Start a Conversation
            </Button>
          </div>
        ) : (
          dmRooms.map(room => (
            <div key={room.id} onClick={() => handleSelectRoom(room.id)}
              className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer transition-colors hover:bg-slate-50 border-b dark:border-gray-700 border-slate-50 ${
                activeRoomId === room.id ? "bg-slate-50 border-l-2 border-l-indigo-500" : ""
              }`}>
              <Avatar name={room.name || "?"} size="sm" />
              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-1">
                  <span className="text-sm font-semibold text-slate-700 truncate">{room.name || "Chat"}</span>
                  <div className="flex items-center gap-1 flex-shrink-0">
                    {room.lastMessage && (
                      <span className="text-[10px] text-slate-400">{timeLabel(room.lastMessage.createdAt)}</span>
                    )}
                    {room.unreadCount > 0 && (
                      <span className={`${accentCls.badge} text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center`}>
                        {room.unreadCount > 9 ? "9+" : room.unreadCount}
                      </span>
                    )}
                  </div>
                </div>
                <p className="text-xs text-slate-400 truncate">
                  {room.lastMessage
                    ? room.lastMessage.messageType === "system" ? room.lastMessage.content : room.lastMessage.content
                    : "Start a conversation"}
                </p>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );

  // ── Thread view ─────────────────────────────────────────────────────────────
  const ThreadView = (
    <div className="flex flex-col h-full bg-slate-50">
      {!activeRoom ? (
        <div className="flex flex-col items-center justify-center h-full gap-4 text-center p-8">
          <div className="h-20 w-20 rounded-3xl bg-slate-100 flex items-center justify-center">
            <MessageSquare className="h-10 w-10 text-slate-300" />
          </div>
          <div>
            <p className="text-base font-bold text-slate-500">Select a conversation</p>
            <p className="text-xs text-slate-400 mt-1">{roleConfig.hint}</p>
          </div>
          <Button size="sm" onClick={() => setPickerOpen(true)}
            className={`${accentCls.btn} rounded-xl gap-1.5 text-xs px-4 h-8 text-white`}>
            <PenSquare className="h-3.5 w-3.5" /> New Message
          </Button>
        </div>
      ) : (
        <>
          {/* Thread header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-gray-800 border-b dark:border-gray-700 border-slate-100 shadow-sm">
            <button className="md:hidden p-1.5 rounded-lg hover:bg-slate-100"
              onClick={() => { setShowThread(false); setActiveRoomId(null); }}>
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>
            <Avatar name={activeRoom.name || "?"} size="sm" />
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 text-sm">{activeRoom.name || "Chat"}</p>
              <p className="text-xs text-slate-400">Private message</p>
            </div>
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-auto p-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-3 text-center">
                <Avatar name={activeRoom.name || "?"} size="lg" />
                <div>
                  <p className="text-sm font-semibold text-slate-600">{activeRoom.name}</p>
                  <p className="text-xs text-slate-400 mt-1">Send a message to start the conversation.</p>
                </div>
              </div>
            ) : (
              <>
                {messages.map(msg => (
                  <Bubble key={msg.id} msg={msg} isOwn={msg.senderId === myEntityId} entityId={myEntityId} />
                ))}
                <div ref={bottomRef} />
              </>
            )}
          </div>

          {/* Input */}
          <div className="p-3 bg-white dark:bg-gray-800 border-t border-slate-100">
            <div className="flex items-end gap-2 bg-slate-50 rounded-2xl border border-slate-200 px-3 py-2">
              <Textarea
                value={text}
                onChange={e => setText(e.target.value)}
                onKeyDown={e => { if (e.key === "Enter" && !e.shiftKey) { e.preventDefault(); handleSend(); } }}
                placeholder={`Message ${activeRoom.name || ""}…`}
                className="flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 text-sm min-h-[36px] max-h-28 p-0 leading-relaxed"
                rows={1}
              />
              <Button onClick={handleSend} disabled={!text.trim()}
                className={`h-8 w-8 p-0 ${accentCls.btn} rounded-xl flex-shrink-0 text-white`}>
                <Send className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </>
      )}
    </div>
  );

  return (
    <div className="flex flex-col" style={{ height: "calc(100dvh - 0px)" }}>
      {/* Hero */}
      <div className={`relative overflow-hidden bg-gradient-to-br ${accentCls.hero} px-6 py-5 flex-shrink-0`}>
        <div className={`pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full ${accentCls.glow} blur-3xl`} />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-xs font-medium mb-0.5 text-white/60">Direct Messages 💬</p>
            <h1 className="text-xl font-bold text-white">{roleConfig.label}</h1>
          </div>
          <div className="flex gap-2 text-xs">
            <div className="bg-white/8 border border-white/10 rounded-xl px-3 py-1.5 text-center">
              <p className="text-white/50 text-[10px]">Conversations</p>
              <p className="text-white font-bold">{dmRooms.length}</p>
            </div>
            {totalUnread > 0 && (
              <div className="bg-white/15 border border-white/10 rounded-xl px-3 py-1.5 text-center">
                <p className="text-white/50 text-[10px]">Unread</p>
                <p className="text-white font-bold">{totalUnread}</p>
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Split panels */}
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop: both panels */}
        <div className="hidden md:flex w-full">
          <div className="w-72 lg:w-80 flex-shrink-0 border-r border-slate-100 flex flex-col overflow-hidden">
            {ConversationList}
          </div>
          <div className="flex-1 flex flex-col overflow-hidden">{ThreadView}</div>
        </div>
        {/* Mobile: one panel at a time */}
        <div className="flex md:hidden w-full overflow-hidden">
          {showThread
            ? <div className="flex-1 flex flex-col overflow-hidden">{ThreadView}</div>
            : <div className="flex-1 flex flex-col overflow-hidden">{ConversationList}</div>}
        </div>
      </div>

      {/* People picker */}
      <PeoplePicker
        open={pickerOpen}
        onClose={() => setPickerOpen(false)}
        myName={myName}
        role={myRole}
        onSelect={handleDMOpened}
      />
    </div>
  );
}
