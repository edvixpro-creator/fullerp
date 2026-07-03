import { useState, useEffect, useRef } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import {
  Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import {
  DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  MessageSquare, Plus, Send, Users, Megaphone, Radio, BookOpen,
  User, Search, ChevronLeft, Hash, Volume2, Trash2, MoreVertical,
  PenSquare, Check, Loader2,
} from "lucide-react";

// ── Types ─────────────────────────────────────────────────────────────────────
type Room = {
  id: string;
  type: string;
  name: string | null;
  description: string | null;
  isReadOnly: boolean;
  allowedRoles: string | null;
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
const ROOM_TYPE_ICONS: Record<string, React.ElementType> = {
  direct: User,
  group: Users,
  class: BookOpen,
  staff: Users,
  announcement: Megaphone,
  broadcast: Radio,
};

const ROOM_TYPE_COLORS: Record<string, string> = {
  direct: "bg-sky-100 text-sky-600",
  group: "bg-violet-100 text-violet-600",
  class: "bg-emerald-100 text-emerald-600",
  staff: "bg-amber-100 text-amber-600",
  announcement: "bg-red-100 text-red-600",
  broadcast: "bg-slate-100 text-slate-500",
};

const ROLE_LABELS: Record<string, string> = {
  school_admin: "Admin", admin: "Admin", teacher: "Teacher",
  parent: "Parent", student: "Student", system: "System",
  principal: "Principal", librarian: "Librarian", accountant: "Accountant",
  hr: "HR", counselor: "Counselor",
};

const ROLE_COLORS: Record<string, string> = {
  school_admin: "bg-indigo-100 text-indigo-600",
  admin: "bg-indigo-100 text-indigo-600",
  teacher: "bg-blue-100 text-blue-600",
  parent: "bg-violet-100 text-violet-600",
  student: "bg-amber-100 text-amber-600",
  system: "bg-slate-100 text-slate-400",
  principal: "bg-teal-100 text-teal-600",
  librarian: "bg-pink-100 text-pink-600",
  accountant: "bg-green-100 text-green-600",
  hr: "bg-orange-100 text-orange-600",
};

// ── Helpers ───────────────────────────────────────────────────────────────────
function timeLabel(dateStr: string) {
  const d = new Date(dateStr);
  const diffMins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (diffMins < 1) return "just now";
  if (diffMins < 60) return `${diffMins}m`;
  if (diffMins < 1440) return `${Math.floor(diffMins / 60)}h`;
  return d.toLocaleDateString("en-PK", { month: "short", day: "numeric" });
}

function Avatar({ name, size = "md", color = "indigo" }: { name: string; size?: "sm" | "md" | "lg"; color?: string }) {
  const sizeClass = { sm: "h-7 w-7 text-xs", md: "h-9 w-9 text-sm", lg: "h-11 w-11 text-base" }[size];
  const colors: Record<string, string> = {
    indigo: "bg-indigo-500 text-white",
    sky: "bg-sky-500 text-white",
    violet: "bg-violet-500 text-white",
    emerald: "bg-emerald-500 text-white",
    amber: "bg-amber-500 text-white",
    slate: "bg-slate-300 text-slate-600",
  };
  return (
    <div className={`${sizeClass} ${colors[color] || colors.indigo} rounded-full flex items-center justify-center font-bold flex-shrink-0`}>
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
const fetchMessages = (roomId: string) => apiFetch<Message[]>(`/api/chat/rooms/${roomId}/messages`);
const fetchUsers = () => apiFetch<ChatUser[]>("/api/chat/users");

async function sendMessage(roomId: string, content: string, senderName: string, senderRole: string) {
  return apiFetch<Message>(`/api/chat/rooms/${roomId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, senderName, senderRole }),
  });
}

async function markRead(roomId: string) {
  await fetch(`/api/chat/rooms/${roomId}/read`, { method: "PATCH" });
}

async function createRoom(body: object) {
  return apiFetch<Room>("/api/chat/rooms", {
    method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body),
  });
}

async function deleteRoom(roomId: string) {
  return apiFetch(`/api/chat/rooms/${roomId}`, { method: "DELETE" });
}

async function sendBroadcast(target: string, content: string, senderName: string) {
  return apiFetch("/api/chat/broadcast", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ target, content, senderName }),
  });
}

async function openDirectChat(targetUserId: string, targetName: string, targetRole: string, myName: string) {
  return apiFetch<Room>("/api/chat/direct", {
    method: "POST", headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ targetUserId, targetName, targetRole, myName }),
  });
}

// ── NewDMDialog ───────────────────────────────────────────────────────────────
function NewDMDialog({ myName, onSelect }: { myName: string; onSelect: (room: Room) => void }) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [loading, setLoading] = useState<string | null>(null);
  const { toast } = useToast();

  const { data: users = [], isLoading } = useQuery({
    queryKey: ["chat-users"],
    queryFn: fetchUsers,
    enabled: open,
    staleTime: 30_000,
  });

  const filtered = users.filter(u =>
    search === "" ||
    u.name.toLowerCase().includes(search.toLowerCase()) ||
    (u.role || "").toLowerCase().includes(search.toLowerCase())
  );

  const handleSelect = async (user: ChatUser) => {
    setLoading(user.id);
    try {
      const room = await openDirectChat(user.id, user.name, user.role, myName);
      setOpen(false);
      setSearch("");
      onSelect(room);
    } catch {
      toast({ title: "Failed to open conversation", variant: "destructive" });
    } finally {
      setLoading(null);
    }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline"
          className="rounded-xl gap-1.5 text-xs px-2.5 h-8 border-slate-200 text-slate-600 hover:text-indigo-600 hover:border-indigo-200"
          title="New direct message">
          <PenSquare className="h-3.5 w-3.5" />
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl max-w-sm p-0 overflow-hidden">
        <DialogHeader className="px-4 pt-4 pb-0">
          <DialogTitle className="text-base">New Direct Message</DialogTitle>
        </DialogHeader>
        <div className="px-4 pt-3 pb-2">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <Input
              className="pl-8 h-8 text-xs rounded-xl border-slate-200 bg-slate-50"
              placeholder="Search by name or role…"
              value={search}
              onChange={e => setSearch(e.target.value)}
              autoFocus
            />
          </div>
        </div>
        <div className="max-h-72 overflow-auto divide-y divide-slate-50">
          {isLoading ? (
            <div className="flex items-center justify-center py-8 gap-2 text-slate-400">
              <Loader2 className="h-4 w-4 animate-spin" /> Loading staff…
            </div>
          ) : filtered.length === 0 ? (
            <div className="py-8 text-center text-sm text-slate-400">
              {users.length === 0 ? "No staff members found" : "No matches found"}
            </div>
          ) : (
            filtered.map(user => (
              <button
                key={user.id}
                onClick={() => handleSelect(user)}
                disabled={!!loading}
                className="w-full flex items-center gap-3 px-4 py-3 hover:bg-slate-50 transition-colors text-left group"
              >
                <Avatar name={user.name} size="sm" color="sky" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-semibold text-slate-700 truncate">{user.name}</p>
                  <p className="text-xs text-slate-400 truncate">{ROLE_LABELS[user.role] || user.role}{user.email ? ` · ${user.email}` : ""}</p>
                </div>
                {loading === user.id ? (
                  <Loader2 className="h-4 w-4 animate-spin text-indigo-400 flex-shrink-0" />
                ) : (
                  <div className="h-6 w-6 rounded-full bg-indigo-50 flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity flex-shrink-0">
                    <Check className="h-3 w-3 text-indigo-500" />
                  </div>
                )}
              </button>
            ))
          )}
        </div>
        <div className="px-4 py-3 border-t border-slate-100 bg-slate-50/50">
          <p className="text-[11px] text-slate-400">Select a staff member to open a private conversation.</p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── CreateRoomDialog ──────────────────────────────────────────────────────────
function CreateRoomDialog({ onCreated }: { onCreated: () => void }) {
  const [open, setOpen] = useState(false);
  const [type, setType] = useState("group");
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [isReadOnly, setIsReadOnly] = useState(false);
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleCreate = async () => {
    if (!name.trim()) return;
    setLoading(true);
    try {
      await createRoom({ type, name: name.trim(), description: description.trim() || null, isReadOnly });
      toast({ title: "Room created" });
      setOpen(false);
      setName(""); setDescription(""); setType("group"); setIsReadOnly(false);
      onCreated();
    } catch {
      toast({ title: "Failed to create room", variant: "destructive" });
    } finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" className="bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-1.5 text-xs px-3 h-8">
          <Plus className="h-3.5 w-3.5" /> New Room
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl max-w-sm">
        <DialogHeader><DialogTitle>Create Chat Room</DialogTitle></DialogHeader>
        <div className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Room Type</Label>
            <Select value={type} onValueChange={setType}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="group">Group Chat</SelectItem>
                <SelectItem value="class">Class Room</SelectItem>
                <SelectItem value="staff">Staff Group</SelectItem>
                <SelectItem value="announcement">Announcement Channel</SelectItem>
                <SelectItem value="broadcast">Broadcast</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Room Name</Label>
            <Input className="rounded-xl" placeholder="e.g. Grade 5-A Parents" value={name} onChange={e => setName(e.target.value)} />
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Description (optional)</Label>
            <Input className="rounded-xl" placeholder="What is this room for?" value={description} onChange={e => setDescription(e.target.value)} />
          </div>
          <div className="flex items-center gap-2">
            <input type="checkbox" id="ro" checked={isReadOnly} onChange={e => setIsReadOnly(e.target.checked)} className="rounded" />
            <label htmlFor="ro" className="text-xs text-slate-600">Read-only (only admin can post)</label>
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700 rounded-xl" onClick={handleCreate} disabled={loading || !name.trim()}>
              {loading ? "Creating…" : "Create Room"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── BroadcastDialog ───────────────────────────────────────────────────────────
function BroadcastDialog({ senderName, onSent }: { senderName: string; onSent: () => void }) {
  const [open, setOpen] = useState(false);
  const [target, setTarget] = useState("all");
  const [content, setContent] = useState("");
  const [loading, setLoading] = useState(false);
  const { toast } = useToast();

  const handleSend = async () => {
    if (!content.trim()) return;
    setLoading(true);
    try {
      await sendBroadcast(target, content.trim(), senderName);
      toast({ title: "Broadcast sent!" });
      setOpen(false); setContent("");
      onSent();
    } catch {
      toast({ title: "Failed to broadcast", variant: "destructive" });
    } finally { setLoading(false); }
  };

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger asChild>
        <Button size="sm" variant="outline" className="rounded-xl gap-1.5 text-xs px-3 h-8 border-slate-200">
          <Radio className="h-3.5 w-3.5" /> Broadcast
        </Button>
      </DialogTrigger>
      <DialogContent className="rounded-2xl max-w-sm">
        <DialogHeader><DialogTitle>Send Broadcast</DialogTitle></DialogHeader>
        <div className="space-y-4 pt-1">
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Send To</Label>
            <Select value={target} onValueChange={setTarget}>
              <SelectTrigger className="rounded-xl"><SelectValue /></SelectTrigger>
              <SelectContent>
                <SelectItem value="all">Everyone</SelectItem>
                <SelectItem value="teachers">Teachers Only</SelectItem>
                <SelectItem value="parents">Parents Only</SelectItem>
                <SelectItem value="students">Students Only</SelectItem>
              </SelectContent>
            </Select>
          </div>
          <div className="space-y-1.5">
            <Label className="text-xs font-medium text-slate-600">Message</Label>
            <Textarea className="rounded-xl resize-none" rows={4} placeholder="Type your broadcast message…" value={content} onChange={e => setContent(e.target.value)} />
          </div>
          <div className="flex gap-2 pt-1">
            <Button variant="outline" className="flex-1 rounded-xl" onClick={() => setOpen(false)}>Cancel</Button>
            <Button className="flex-1 bg-indigo-600 hover:bg-indigo-700 rounded-xl" onClick={handleSend} disabled={loading || !content.trim()}>
              {loading ? "Sending…" : "Send Broadcast"}
            </Button>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

// ── MessageBubble ─────────────────────────────────────────────────────────────
function MessageBubble({ msg, isOwn, isSystem }: { msg: Message; isOwn: boolean; isSystem: boolean }) {
  if (isSystem) {
    return (
      <div className="flex justify-center my-2">
        <span className="text-[11px] text-slate-400 bg-slate-100 px-3 py-0.5 rounded-full">{msg.content}</span>
      </div>
    );
  }
  return (
    <div className={`flex gap-2 items-end ${isOwn ? "flex-row-reverse" : "flex-row"} mb-3`}>
      <Avatar
        name={msg.senderName}
        size="sm"
        color={isOwn ? "indigo" : msg.senderRole === "teacher" ? "sky" : msg.senderRole === "parent" ? "violet" : "slate"}
      />
      <div className={`max-w-[72%] ${isOwn ? "items-end" : "items-start"} flex flex-col gap-0.5`}>
        {!isOwn && (
          <div className="flex items-center gap-1.5 ml-1">
            <span className="text-xs font-semibold text-slate-600">{msg.senderName}</span>
            <RoleTag role={msg.senderRole} />
          </div>
        )}
        <div className={`px-3.5 py-2.5 rounded-2xl text-sm leading-relaxed ${
          isOwn
            ? "bg-indigo-600 text-white rounded-br-md"
            : "bg-white dark:bg-gray-800 text-slate-800 shadow-sm dark:shadow-gray-900/20 border border-slate-100 rounded-bl-md"
        }`}>
          {msg.content}
        </div>
        <span className="text-[10px] text-slate-400 mx-1">{timeLabel(msg.createdAt)}</span>
      </div>
    </div>
  );
}

// ── RoomListItem ──────────────────────────────────────────────────────────────
function RoomListItem({
  room, isActive, myId, isAdmin, onSelect, onDelete,
}: {
  room: Room; isActive: boolean; myId: string; isAdmin: boolean;
  onSelect: (id: string) => void; onDelete: (id: string) => void;
}) {
  const Icon = ROOM_TYPE_ICONS[room.type] ?? MessageSquare;
  const iconClass = ROOM_TYPE_COLORS[room.type] || "bg-slate-100 text-slate-500";
  const isDirect = room.type === "direct";

  return (
    <div
      onClick={() => onSelect(room.id)}
      className={`flex items-center gap-3 px-4 py-3 cursor-pointer transition-colors hover:bg-slate-50 border-b dark:border-gray-700 border-slate-50 group ${
        isActive ? "bg-indigo-50 border-l-2 border-l-indigo-500" : ""
      }`}
    >
      {isDirect ? (
        <Avatar name={room.name || "?"} size="sm" color="sky" />
      ) : (
        <div className={`flex h-9 w-9 items-center justify-center rounded-xl flex-shrink-0 ${iconClass}`}>
          <Icon className="h-4 w-4" />
        </div>
      )}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between gap-1">
          <span className="text-sm font-semibold text-slate-700 truncate">{room.name || `${room.type} room`}</span>
          <div className="flex items-center gap-1 flex-shrink-0">
            {room.lastMessage && (
              <span className="text-[10px] text-slate-400">{timeLabel(room.lastMessage.createdAt)}</span>
            )}
            {isAdmin && (
              <DropdownMenu>
                <DropdownMenuTrigger asChild onClick={e => e.stopPropagation()}>
                  <button className="opacity-0 group-hover:opacity-100 p-0.5 rounded-lg hover:bg-slate-200 transition-all">
                    <MoreVertical className="h-3 w-3 text-slate-400" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent align="end" className="rounded-xl">
                  <DropdownMenuItem onClick={e => { e.stopPropagation(); onDelete(room.id); }} className="text-red-600">
                    <Trash2 className="mr-2 h-3.5 w-3.5" /> Delete
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            )}
          </div>
        </div>
        <div className="flex items-center justify-between gap-2">
          <p className="text-xs text-slate-400 truncate">
            {room.lastMessage
              ? room.lastMessage.messageType === "system"
                ? room.lastMessage.content
                : isDirect
                  ? room.lastMessage.content
                  : `${room.lastMessage.senderName}: ${room.lastMessage.content}`
              : isDirect ? "Start a conversation" : "No messages yet"}
          </p>
          {room.unreadCount > 0 && (
            <span className="flex-shrink-0 bg-indigo-600 text-white text-[10px] font-bold rounded-full h-4 w-4 flex items-center justify-center">
              {room.unreadCount > 9 ? "9+" : room.unreadCount}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
export default function ChatPage() {
  const queryClient = useQueryClient();
  const { toast } = useToast();
  const [activeRoomId, setActiveRoomId] = useState<string | null>(null);
  const [messageText, setMessageText] = useState("");
  const [search, setSearch] = useState("");
  const [tab, setTab] = useState("all");
  const [showMobileRoom, setShowMobileRoom] = useState(false);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const { data: me } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const myName = (me as any)?.name || (me as any)?.email || "Admin";
  const myRole = (me as any)?.activeRole || "school_admin";
  const myId = (me as any)?.id || "";
  const isAdmin = myRole === "school_admin";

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

  const activeRoom = rooms.find(r => r.id === activeRoomId);

  // Auto-scroll to latest message
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  // Mark room as read on open
  useEffect(() => {
    if (activeRoomId) {
      markRead(activeRoomId).then(() => refetchRooms());
    }
  }, [activeRoomId]);

  const filteredRooms = rooms.filter(room => {
    const matchesTab =
      tab === "all" ||
      (tab === "direct" && room.type === "direct") ||
      (tab === "groups" && ["group", "class", "staff"].includes(room.type)) ||
      (tab === "announcements" && room.type === "announcement") ||
      (tab === "broadcast" && room.type === "broadcast");
    const matchesSearch = search === "" || (room.name ?? "").toLowerCase().includes(search.toLowerCase());
    return matchesTab && matchesSearch;
  });

  // Count unread per tab for badges
  const directUnread = rooms.filter(r => r.type === "direct").reduce((s, r) => s + r.unreadCount, 0);

  const handleSelectRoom = (roomId: string) => {
    setActiveRoomId(roomId);
    setShowMobileRoom(true);
    queryClient.invalidateQueries({ queryKey: ["chat-messages", roomId] });
  };

  const handleDMOpened = (room: Room) => {
    refetchRooms();
    handleSelectRoom(room.id);
  };

  const handleSend = async () => {
    if (!messageText.trim() || !activeRoomId) return;
    const text = messageText.trim();
    setMessageText("");
    try {
      await sendMessage(activeRoomId, text, myName, myRole);
      refetchMessages();
      refetchRooms();
    } catch {
      toast({ title: "Failed to send message", variant: "destructive" });
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  const handleDeleteRoom = async (roomId: string) => {
    try {
      await deleteRoom(roomId);
      if (activeRoomId === roomId) { setActiveRoomId(null); setShowMobileRoom(false); }
      refetchRooms();
      toast({ title: "Room deleted" });
    } catch {
      toast({ title: "Failed to delete", variant: "destructive" });
    }
  };

  const canPost = activeRoom && (!activeRoom.isReadOnly || isAdmin);

  const TABS = [
    { id: "all", label: "All" },
    { id: "direct", label: "Direct", badge: directUnread },
    { id: "groups", label: "Groups" },
    { id: "announcements", label: "Announcements" },
    { id: "broadcast", label: "Broadcast" },
  ];

  // ── Rooms panel ─────────────────────────────────────────────────────────────
  const RoomsPanel = (
    <div className="flex flex-col h-full bg-white dark:bg-gray-800 border-r border-slate-100">
      {/* Header */}
      <div className="p-4 border-b dark:border-gray-700 border-slate-100">
        <div className="flex items-center justify-between mb-3">
          <div className="flex items-center gap-2">
            <div className="h-8 w-8 rounded-xl bg-indigo-600 flex items-center justify-center">
              <MessageSquare className="h-4 w-4 text-white" />
            </div>
            <h2 className="text-base font-bold text-slate-800">Chat</h2>
          </div>
          <div className="flex items-center gap-1.5">
            {/* Direct message button — available to all users */}
            <NewDMDialog myName={myName} onSelect={handleDMOpened} />
            {isAdmin && (
              <>
                <BroadcastDialog senderName={myName} onSent={refetchRooms} />
                <CreateRoomDialog onCreated={refetchRooms} />
              </>
            )}
          </div>
        </div>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            className="pl-8 h-8 text-xs rounded-xl border-slate-200 bg-slate-50"
            placeholder="Search rooms…"
            value={search}
            onChange={e => setSearch(e.target.value)}
          />
        </div>
      </div>

      {/* Tabs */}
      <div className="flex border-b dark:border-gray-700 border-slate-100 px-2 pt-1 overflow-x-auto">
        {TABS.map(t => (
          <button key={t.id} onClick={() => setTab(t.id)}
            className={`px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors border-b-2 flex items-center gap-1 ${
              tab === t.id ? "border-indigo-500 text-indigo-600" : "border-transparent text-slate-500 hover:text-slate-700"
            }`}>
            {t.label}
            {t.badge ? (
              <span className="bg-indigo-500 text-white text-[9px] font-bold rounded-full px-1 min-w-[14px] h-3.5 flex items-center justify-center">
                {t.badge}
              </span>
            ) : null}
          </button>
        ))}
      </div>

      {/* Room list */}
      <div className="flex-1 overflow-auto">
        {filteredRooms.length === 0 ? (
          <div className="flex flex-col items-center justify-center h-full gap-3 text-center p-6">
            <div className="h-12 w-12 rounded-2xl bg-slate-100 flex items-center justify-center">
              {tab === "direct"
                ? <User className="h-5 w-5 text-slate-300" />
                : <MessageSquare className="h-5 w-5 text-slate-300" />}
            </div>
            <div>
              <p className="text-sm font-medium text-slate-400">
                {tab === "direct" ? "No direct messages yet" : "No rooms yet"}
              </p>
              {tab === "direct" && (
                <p className="text-xs text-slate-300 mt-0.5">Click the <PenSquare className="inline h-3 w-3" /> button to message someone</p>
              )}
            </div>
          </div>
        ) : (
          filteredRooms.map(room => (
            <RoomListItem
              key={room.id}
              room={room}
              isActive={room.id === activeRoomId}
              myId={myId}
              isAdmin={isAdmin}
              onSelect={handleSelectRoom}
              onDelete={handleDeleteRoom}
            />
          ))
        )}
      </div>
    </div>
  );

  // ── Messages panel ──────────────────────────────────────────────────────────
  const MessagesPanel = (
    <div className="flex flex-col h-full bg-slate-50">
      {!activeRoom ? (
        <div className="flex flex-col items-center justify-center h-full gap-4 text-center p-8">
          <div className="h-20 w-20 rounded-3xl bg-indigo-50 flex items-center justify-center">
            <MessageSquare className="h-10 w-10 text-indigo-300" />
          </div>
          <div>
            <p className="text-lg font-bold text-slate-600">Select a conversation</p>
            <p className="text-sm text-slate-400 mt-1">Choose a room on the left, or start a new direct message</p>
          </div>
          <NewDMDialog myName={myName} onSelect={handleDMOpened} />
        </div>
      ) : (
        <>
          {/* Room header */}
          <div className="flex items-center gap-3 px-4 py-3 bg-white dark:bg-gray-800 border-b dark:border-gray-700 border-slate-100 shadow-sm dark:shadow-gray-900/20">
            <button
              className="md:hidden p-1.5 rounded-lg hover:bg-slate-100 transition-colors"
              onClick={() => { setShowMobileRoom(false); setActiveRoomId(null); }}
            >
              <ChevronLeft className="h-4 w-4 text-slate-600" />
            </button>
            {activeRoom.type === "direct" ? (
              <Avatar name={activeRoom.name || "?"} size="sm" color="sky" />
            ) : (() => {
              const Icon = ROOM_TYPE_ICONS[activeRoom.type] ?? MessageSquare;
              const iconClass = ROOM_TYPE_COLORS[activeRoom.type] || "bg-slate-100 text-slate-500";
              return (
                <div className={`flex h-9 w-9 items-center justify-center rounded-xl flex-shrink-0 ${iconClass}`}>
                  <Icon className="h-4 w-4" />
                </div>
              );
            })()}
            <div className="flex-1 min-w-0">
              <p className="font-bold text-slate-800 text-sm">{activeRoom.name || `${activeRoom.type} room`}</p>
              <p className="text-xs text-slate-400 capitalize">
                {activeRoom.type === "direct" ? "Direct message" : `${activeRoom.type} · ${activeRoom.isReadOnly ? "Read-only" : "Open chat"}`}
              </p>
            </div>
            {activeRoom.isReadOnly && activeRoom.type !== "direct" && (
              <div className="flex items-center gap-1 text-xs text-amber-600 bg-amber-50 px-2 py-1 rounded-full">
                <Volume2 className="h-3 w-3" /> Announcement
              </div>
            )}
          </div>

          {/* Messages area */}
          <div className="flex-1 overflow-auto p-4">
            {messages.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full gap-2 text-center">
                {activeRoom.type === "direct" ? (
                  <>
                    <Avatar name={activeRoom.name || "?"} size="lg" color="sky" />
                    <p className="text-sm font-semibold text-slate-600 mt-2">{activeRoom.name}</p>
                    <p className="text-xs text-slate-400">This is your private conversation with {activeRoom.name}.<br />Send a message to get started.</p>
                  </>
                ) : (
                  <>
                    <Hash className="h-8 w-8 text-slate-200" />
                    <p className="text-sm text-slate-400">No messages yet. {canPost ? "Send the first one!" : ""}</p>
                  </>
                )}
              </div>
            ) : (
              <>
                {messages.map(msg => (
                  <MessageBubble
                    key={msg.id}
                    msg={msg}
                    isOwn={msg.senderId === myId}
                    isSystem={msg.messageType === "system"}
                  />
                ))}
                <div ref={messagesEndRef} />
              </>
            )}
          </div>

          {/* Send area */}
          {canPost ? (
            <div className="p-3 bg-white dark:bg-gray-800 border-t border-slate-100">
              <div className="flex items-end gap-2 bg-slate-50 rounded-2xl border border-slate-200 px-3 py-2">
                <Textarea
                  value={messageText}
                  onChange={e => setMessageText(e.target.value)}
                  onKeyDown={handleKeyDown}
                  placeholder={
                    activeRoom.type === "direct"
                      ? `Message ${activeRoom.name}…`
                      : "Type a message… (Enter to send)"
                  }
                  className="flex-1 resize-none border-0 bg-transparent shadow-none focus-visible:ring-0 text-sm min-h-[36px] max-h-32 p-0 leading-relaxed"
                  rows={1}
                />
                <Button
                  onClick={handleSend}
                  disabled={!messageText.trim()}
                  className="h-8 w-8 p-0 bg-indigo-600 hover:bg-indigo-700 rounded-xl flex-shrink-0"
                >
                  <Send className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ) : (
            <div className="p-3 bg-white dark:bg-gray-800 border-t border-slate-100 text-center">
              <p className="text-xs text-slate-400">This channel is read-only. Only admins can post here.</p>
            </div>
          )}
        </>
      )}
    </div>
  );

  // ── Layout ──────────────────────────────────────────────────────────────────
  const totalUnread = rooms.reduce((s, r) => s + r.unreadCount, 0);
  const directRoomsCount = rooms.filter(r => r.type === "direct").length;

  return (
    <div className="flex flex-col" style={{ height: "calc(100dvh - 0px)" }}>
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-6 py-5 flex-shrink-0">
        <div className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative flex items-center justify-between">
          <div>
            <p className="text-indigo-300 text-xs font-medium mb-0.5">Communication hub 💬</p>
            <h1 className="text-xl font-bold text-white">Chat</h1>
          </div>
          <div className="flex gap-2 text-xs">
            <div className="bg-white/8 border border-white/10 rounded-xl px-3 py-1.5 text-center">
              <p className="text-slate-400 text-[10px]">Rooms</p>
              <p className="text-white font-bold">{rooms.length}</p>
            </div>
            <div className="bg-sky-500/20 border border-sky-400/20 rounded-xl px-3 py-1.5 text-center">
              <p className="text-sky-300 text-[10px]">Direct</p>
              <p className="text-sky-200 font-bold">{directRoomsCount}</p>
            </div>
            <div className="bg-indigo-500/20 border border-indigo-400/20 rounded-xl px-3 py-1.5 text-center">
              <p className="text-indigo-300 text-[10px]">Unread</p>
              <p className="text-indigo-200 font-bold">{totalUnread}</p>
            </div>
          </div>
        </div>
      </div>

      {/* Split panels */}
      <div className="flex flex-1 overflow-hidden">
        {/* Desktop */}
        <div className="hidden md:flex w-full">
          <div className="w-72 lg:w-80 flex-shrink-0 flex flex-col overflow-hidden">
            {RoomsPanel}
          </div>
          <div className="flex-1 flex flex-col overflow-hidden">
            {MessagesPanel}
          </div>
        </div>
        {/* Mobile */}
        <div className="flex md:hidden w-full overflow-hidden">
          {showMobileRoom
            ? <div className="flex-1 flex flex-col overflow-hidden">{MessagesPanel}</div>
            : <div className="flex-1 flex flex-col overflow-hidden">{RoomsPanel}</div>}
        </div>
      </div>
    </div>
  );
}
