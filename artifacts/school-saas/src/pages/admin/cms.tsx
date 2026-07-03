import { useState, useEffect, useCallback, useMemo, useRef } from "react";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { Skeleton } from "@/components/ui/skeleton";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogFooter } from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Checkbox } from "@/components/ui/checkbox";
import { Switch } from "@/components/ui/switch";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Sheet, SheetContent, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { useToast } from "@/hooks/use-toast";
import {
  FileText, Plus, Search, Globe, Archive, Edit2, Trash2, Eye,
  Megaphone, BookOpen, Star, Layout, Newspaper,
  EyeOff, Calendar, Tag, User, Clock, Filter, Image as ImageIcon,
  Settings, ChevronRight, BarChart2,
  History, Copy, RotateCcw, X, Folder,
  HelpCircle, Navigation, ArrowUp, ArrowDown,
  Download, Upload, AlertCircle, CheckCircle2,
  LayoutList, LayoutGrid, ArrowUpDown, ChevronUp, ChevronDown,
  Sparkles, Save, ExternalLink, DollarSign, RefreshCw,
  Home, Palette, Layers, ChevronLeft, GalleryHorizontalEnd,
  Mail, Shield, Briefcase, Link2, Handshake, Target, Heart,
} from "lucide-react";

// ─── Types ───────────────────────────────────────────────────────────────────

type CmsType = "post" | "article" | "announcement" | "testimonial" | "page" | "faq" | "nav";
type CmsStatus = "draft" | "published" | "archived" | "scheduled";

interface CmsItem {
  id: string;
  type: CmsType;
  title: string;
  slug: string;
  body: string;
  excerpt: string;
  status: CmsStatus;
  author: string;
  tags: string;
  coverImageUrl: string | null;
  publishedAt: string | null;
  metaTitle: string;
  metaDescription: string;
  ogImageUrl: string;
  canonicalUrl: string;
  isFeatured: boolean;
  scheduledAt: string | null;
  sortOrder: number;
  viewCount: number;
  categoryId: string | null;
  createdAt: string;
  updatedAt: string;
  snippet?: string;
  snippetQuery?: string;
}

interface Category {
  id: string;
  name: string;
  slug: string;
  description: string | null;
  createdAt: string;
}

interface Media {
  id: string;
  title: string;
  url: string;
  mimeType: string | null;
  createdAt: string;
}

interface Revision {
  id: string;
  contentId: string;
  snapshot: string;
  createdAt: string;
  createdBy: string | null;
}

interface NavLink { label: string; url: string; }

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_META: Record<CmsType, { label: string; icon: React.ElementType; color: string; bg: string }> = {
  post:         { label: "Blog Post",    icon: Newspaper,   color: "text-blue-700",   bg: "bg-blue-100" },
  article:      { label: "Help Article", icon: BookOpen,    color: "text-purple-700", bg: "bg-purple-100" },
  announcement: { label: "Announcement", icon: Megaphone,   color: "text-amber-700",  bg: "bg-amber-100" },
  testimonial:  { label: "Testimonial",  icon: Star,        color: "text-pink-700",   bg: "bg-pink-100" },
  page:         { label: "Page",         icon: Layout,      color: "text-green-700",  bg: "bg-green-100" },
  faq:          { label: "FAQ",          icon: HelpCircle,  color: "text-teal-700",   bg: "bg-teal-100" },
  nav:          { label: "Navigation",   icon: Navigation,  color: "text-indigo-700", bg: "bg-indigo-100" },
};

const STATUS_META: Record<CmsStatus, { label: string; color: string }> = {
  draft:     { label: "Draft",     color: "bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300" },
  published: { label: "Published", color: "bg-green-100 text-green-700" },
  archived:  { label: "Archived",  color: "bg-yellow-100 text-yellow-700" },
  scheduled: { label: "Scheduled", color: "bg-blue-100 text-blue-700" },
};

const SIDEBAR_SECTIONS = [
  { id: "dashboard",    label: "Dashboard",        icon: Home },
  { id: "landing_page", label: "Home Page",        icon: Home },
  { id: "branding",    label: "Branding",           icon: Palette },
  { id: "pages",       label: "Page Builder",       icon: Layers },
  { id: "content",     label: "Blog",               icon: Newspaper },
  { id: "media",       label: "Media Library",      icon: ImageIcon },
  { id: "categories",  label: "Categories",         icon: Folder },
  { id: "navigation",  label: "Navigation",         icon: Navigation },
  { id: "settings",    label: "Settings",           icon: Settings },
  { id: "messages",    label: "Contact Messages",   icon: Mail },
] as const;
type SidebarSection = typeof SIDEBAR_SECTIONS[number]["id"];

const EMPTY_FORM = {
  type: "post" as CmsType,
  title: "",
  body: "",
  excerpt: "",
  author: "",
  tags: "",
  coverImageUrl: "",
  metaTitle: "",
  metaDescription: "",
  ogImageUrl: "",
  canonicalUrl: "",
  isFeatured: false,
  scheduledAt: "",
  sortOrder: 0,
  categoryId: "",
  status: "draft" as CmsStatus,
};

// ─── Helpers ─────────────────────────────────────────────────────────────────

function timeAgo(date: string) {
  const diff = (Date.now() - new Date(date).getTime()) / 1000;
  if (diff < 60) return "just now";
  if (diff < 3600) return `${Math.floor(diff / 60)}m ago`;
  if (diff < 86400) return `${Math.floor(diff / 3600)}h ago`;
  if (diff < 86400 * 7) return `${Math.floor(diff / 86400)}d ago`;
  return new Date(date).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function HighlightText({ text, query }: { text: string; query: string }) {
  if (!query || !text) return <span>{text}</span>;
  const idx = text.toLowerCase().indexOf(query.toLowerCase());
  if (idx === -1) return <span>{text}</span>;
  return (
    <span>
      {text.slice(0, idx)}
      <mark className="bg-yellow-200 text-yellow-900 rounded px-0.5 not-italic font-medium">
        {text.slice(idx, idx + query.length)}
      </mark>
      {text.slice(idx + query.length)}
    </span>
  );
}

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatsRow({ items }: { items: CmsItem[] }) {
  const counts = {
    total: items.length,
    published: items.filter((i) => i.status === "published").length,
    draft: items.filter((i) => i.status === "draft").length,
    archived: items.filter((i) => i.status === "archived").length,
    scheduled: items.filter((i) => i.status === "scheduled").length,
  };
  return (
    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
      {[
        { label: "Total",     value: counts.total,     icon: FileText,     color: "#1e3a5f" },
        { label: "Published", value: counts.published,  icon: Globe,        color: "#16a34a" },
        { label: "Drafts",    value: counts.draft,      icon: Edit2,        color: "#d97706" },
        { label: "Scheduled", value: counts.scheduled,  icon: Calendar,     color: "#2563eb" },
        { label: "Archived",  value: counts.archived,   icon: Archive,      color: "#6b7280" },
      ].map((s) => (
        <div key={s.label} className="bg-white dark:bg-gray-800 rounded-xl border shadow-sm p-3 flex items-center gap-2.5">
          <div className="w-8 h-8 rounded-lg flex items-center justify-center shrink-0" style={{ background: `${s.color}18` }}>
            <s.icon size={15} style={{ color: s.color }} />
          </div>
          <div>
            <p className="text-xl font-bold leading-none">{s.value}</p>
            <p className="text-[11px] text-muted-foreground mt-0.5">{s.label}</p>
          </div>
        </div>
      ))}
    </div>
  );
}

// ─── FAQ Editor ───────────────────────────────────────────────────────────────

function FaqEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  let parsed: { question: string; answer: string } = { question: "", answer: "" };
  try { parsed = JSON.parse(value) || parsed; } catch {}

  function update(field: "question" | "answer", v: string) {
    onChange(JSON.stringify({ ...parsed, [field]: v }));
  }

  return (
    <div className="space-y-3">
      <div className="space-y-1.5">
        <Label>Question <span className="text-red-500">*</span></Label>
        <Input
          placeholder="What is the question?"
          value={parsed.question}
          onChange={(e) => update("question", e.target.value)}
        />
      </div>
      <div className="space-y-1.5">
        <Label>Answer <span className="text-red-500">*</span></Label>
        <Textarea
          placeholder="Write the answer here…"
          value={parsed.answer}
          onChange={(e) => update("answer", e.target.value)}
          rows={6}
          className="resize-y"
        />
      </div>
    </div>
  );
}

// ─── Nav Editor ───────────────────────────────────────────────────────────────

function NavLinkEditor({
  value,
  onChange,
}: {
  value: string;
  onChange: (v: string) => void;
}) {
  let links: NavLink[] = [];
  try { links = JSON.parse(value) || []; } catch {}

  function update(updated: NavLink[]) {
    onChange(JSON.stringify(updated));
  }

  function addLink() {
    update([...links, { label: "", url: "" }]);
  }

  function removeLink(idx: number) {
    update(links.filter((_, i) => i !== idx));
  }

  function setLink(idx: number, field: keyof NavLink, val: string) {
    update(links.map((l, i) => i === idx ? { ...l, [field]: val } : l));
  }

  function moveLink(idx: number, dir: -1 | 1) {
    const next = [...links];
    const target = idx + dir;
    if (target < 0 || target >= next.length) return;
    [next[idx], next[target]] = [next[target], next[idx]];
    update(next);
  }

  return (
    <div className="space-y-3">
      <p className="text-xs text-muted-foreground">Define navigation links (label + URL). Use arrows to reorder. Stored as structured JSON.</p>
      <div className="space-y-2">
        {links.map((link, idx) => (
          <div key={idx} className="flex items-center gap-1.5">
            {/* Reorder controls */}
            <div className="flex flex-col gap-0 shrink-0">
              <button
                type="button"
                disabled={idx === 0}
                onClick={() => moveLink(idx, -1)}
                className="h-4 w-5 flex items-center justify-center rounded text-gray-400 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700 disabled:opacity-20 disabled:cursor-not-allowed"
                title="Move up"
              >
                <ArrowUp size={10} />
              </button>
              <button
                type="button"
                disabled={idx === links.length - 1}
                onClick={() => moveLink(idx, 1)}
                className="h-4 w-5 flex items-center justify-center rounded text-gray-400 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700 disabled:opacity-20 disabled:cursor-not-allowed"
                title="Move down"
              >
                <ArrowDown size={10} />
              </button>
            </div>
            <Input
              placeholder="Label"
              value={link.label}
              onChange={(e) => setLink(idx, "label", e.target.value)}
              className="flex-1"
            />
            <Input
              placeholder="https://…"
              value={link.url}
              onChange={(e) => setLink(idx, "url", e.target.value)}
              className="flex-1"
            />
            <Button
              type="button"
              variant="ghost"
              size="sm"
              className="h-8 w-8 p-0 text-red-400 hover:text-red-600 hover:bg-red-50 shrink-0"
              onClick={() => removeLink(idx)}
            >
              <X size={13} />
            </Button>
          </div>
        ))}
      </div>
      <Button type="button" variant="outline" size="sm" className="gap-1.5" onClick={addLink}>
        <Plus size={13} /> Add Link
      </Button>
    </div>
  );
}

// ─── Media Picker Dialog ──────────────────────────────────────────────────────

function MediaPickerDialog({
  open,
  onOpenChange,
  media,
  onPick,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  media: Media[];
  onPick: (url: string) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <ImageIcon size={16} className="text-[#1e3a5f] dark:text-blue-300" /> Pick from Media Library
          </DialogTitle>
        </DialogHeader>
        {media.length === 0 ? (
          <p className="text-sm text-muted-foreground py-6 text-center">No media yet. Add some in the Media Library section.</p>
        ) : (
          <div className="grid grid-cols-3 gap-2 max-h-72 overflow-y-auto py-1">
            {media.map((m) => (
              <button
                key={m.id}
                type="button"
                className="group relative rounded-lg overflow-hidden border hover:border-blue-400 transition-colors"
                onClick={() => { onPick(m.url); onOpenChange(false); }}
              >
                <img
                  src={m.url}
                  alt={m.title}
                  className="w-full h-20 object-cover"
                  onError={(e) => { (e.target as HTMLImageElement).src = "data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='100' height='80'%3E%3Crect fill='%23f3f4f6' width='100' height='80'/%3E%3Ctext x='50' y='45' text-anchor='middle' fill='%239ca3af' font-size='10'%3EURL%3C/text%3E%3C/svg%3E"; }}
                />
                <p className="text-[10px] text-center p-1 truncate text-muted-foreground">{m.title}</p>
              </button>
            ))}
          </div>
        )}
        <DialogFooter>
          <Button variant="outline" size="sm" onClick={() => onOpenChange(false)}>Cancel</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Revision Drawer ──────────────────────────────────────────────────────────

function RevisionDrawer({
  open,
  onOpenChange,
  contentId,
  onRestored,
}: {
  open: boolean;
  onOpenChange: (v: boolean) => void;
  contentId: string | null;
  onRestored: () => void;
}) {
  const { toast } = useToast();
  const [revisions, setRevisions] = useState<Revision[]>([]);
  const [loading, setLoading] = useState(false);
  const [restoring, setRestoring] = useState<string | null>(null);

  useEffect(() => {
    if (open && contentId) {
      setLoading(true);
      fetch(`/api/cms/content/${contentId}/revisions`)
        .then((r) => r.json())
        .then((d) => setRevisions(Array.isArray(d) ? d : []))
        .catch(() => {})
        .finally(() => setLoading(false));
    }
  }, [open, contentId]);

  async function restore(revisionId: string) {
    if (!contentId) return;
    setRestoring(revisionId);
    try {
      const r = await fetch(`/api/cms/content/${contentId}/revisions/restore/${revisionId}`, { method: "POST" });
      if (!r.ok) throw new Error(await r.text());
      toast({ title: "Revision restored" });
      onRestored();
      onOpenChange(false);
    } catch (err) {
      toast({ title: "Restore failed", description: String(err), variant: "destructive" });
    }
    setRestoring(null);
  }

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent className="w-80 sm:w-96">
        <SheetHeader>
          <SheetTitle className="flex items-center gap-2">
            <History size={16} /> Version History
          </SheetTitle>
        </SheetHeader>
        <div className="mt-4 space-y-2 overflow-y-auto max-h-[calc(100vh-120px)]">
          {loading ? (
            <div className="space-y-2">
              {[1,2,3].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
            </div>
          ) : revisions.length === 0 ? (
            <p className="text-sm text-muted-foreground py-6 text-center">No revisions yet. Revisions are created when you save changes.</p>
          ) : (
            revisions.map((rev) => {
              let snap: { title?: string; status?: string } = {};
              try { snap = JSON.parse(rev.snapshot); } catch {}
              return (
                <div key={rev.id} className="bg-gray-50 dark:bg-gray-700/50 rounded-xl border p-3 space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-xs font-medium truncate">{snap.title || "Untitled"}</p>
                      <p className="text-[11px] text-muted-foreground flex items-center gap-1 mt-0.5">
                        <Clock size={10} /> {timeAgo(rev.createdAt)}
                        {rev.createdBy && <> · {rev.createdBy}</>}
                      </p>
                    </div>
                    {snap.status && (
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full shrink-0 ${STATUS_META[snap.status as CmsStatus]?.color || ""}`}>
                        {STATUS_META[snap.status as CmsStatus]?.label || snap.status}
                      </span>
                    )}
                  </div>
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-7 w-full gap-1 text-xs"
                    disabled={restoring === rev.id}
                    onClick={() => restore(rev.id)}
                  >
                    <RotateCcw size={11} />
                    {restoring === rev.id ? "Restoring…" : "Restore this version"}
                  </Button>
                </div>
              );
            })
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}

// ─── Categories Panel ────────────────────────────────────────────────────────

function CategoriesPanel() {
  const { toast } = useToast();
  const [cats, setCats] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [newName, setNewName] = useState("");
  const [newDesc, setNewDesc] = useState("");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/cms/categories");
      if (r.ok) setCats(await r.json());
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function add() {
    if (!newName.trim()) { toast({ title: "Name is required", variant: "destructive" }); return; }
    setAdding(true);
    try {
      const r = await fetch("/api/cms/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: newName.trim(), description: newDesc.trim() || undefined }),
      });
      if (!r.ok) throw new Error(await r.text());
      setNewName("");
      setNewDesc("");
      toast({ title: "Category created" });
      load();
    } catch (err) {
      toast({ title: "Failed", description: String(err), variant: "destructive" });
    }
    setAdding(false);
  }

  async function del(id: string, name: string) {
    if (!confirm(`Delete category "${name}"?`)) return;
    try {
      await fetch(`/api/cms/categories/${id}`, { method: "DELETE" });
      toast({ title: "Deleted" });
      load();
    } catch {}
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Categories</h2>
          <p className="text-sm text-muted-foreground">Organise your content with named categories</p>
        </div>
      </div>

      {/* Add form */}
      <div className="bg-white dark:bg-gray-800 rounded-xl border p-4 space-y-3">
        <p className="text-sm font-medium">Add Category</p>
        <div className="flex gap-2">
          <Input
            placeholder="Category name…"
            value={newName}
            onChange={(e) => setNewName(e.target.value)}
            onKeyDown={(e) => { if (e.key === "Enter") add(); }}
          />
          <Input
            placeholder="Description (optional)"
            value={newDesc}
            onChange={(e) => setNewDesc(e.target.value)}
          />
          <Button onClick={add} disabled={adding} className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white shrink-0">
            <Plus size={14} />
          </Button>
        </div>
      </div>

      {/* List */}
      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-12 rounded-xl" />)}</div>
      ) : cats.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border py-12 text-center">
          <Folder size={32} className="mx-auto mb-2 text-gray-300" />
          <p className="text-sm text-muted-foreground">No categories yet</p>
        </div>
      ) : (
        <div className="bg-white dark:bg-gray-800 rounded-xl border divide-y overflow-hidden">
          {cats.map((cat) => (
            <div key={cat.id} className="flex items-center gap-3 px-4 py-3 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 group">
              <div className="w-7 h-7 rounded-lg bg-[#1e3a5f]/10 flex items-center justify-center shrink-0">
                <Folder size={13} className="text-[#1e3a5f] dark:text-blue-300" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">{cat.name}</p>
                <p className="text-[11px] text-muted-foreground font-mono">/{cat.slug}</p>
              </div>
              {cat.description && <p className="text-xs text-muted-foreground hidden sm:block">{cat.description}</p>}
              <Button
                size="sm"
                variant="ghost"
                className="h-7 w-7 p-0 text-red-400 hover:text-red-600 hover:bg-red-50 opacity-0 group-hover:opacity-100"
                onClick={() => del(cat.id, cat.name)}
              >
                <Trash2 size={13} />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── Media Library Panel ──────────────────────────────────────────────────────

function MediaLibraryPanel() {
  const { toast } = useToast();
  const [media, setMedia] = useState<Media[]>([]);
  const [loading, setLoading] = useState(true);
  const [addOpen, setAddOpen] = useState(false);
  const [newUrl, setNewUrl] = useState("");
  const [newTitle, setNewTitle] = useState("");
  const [adding, setAdding] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/cms/media");
      if (r.ok) setMedia(await r.json());
    } catch {}
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  async function add() {
    if (!newUrl.trim()) { toast({ title: "URL is required", variant: "destructive" }); return; }
    setAdding(true);
    try {
      const r = await fetch("/api/cms/media", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: newUrl.trim(), title: newTitle.trim() || newUrl.trim() }),
      });
      if (!r.ok) throw new Error(await r.text());
      setNewUrl(""); setNewTitle("");
      setAddOpen(false);
      toast({ title: "Media added" });
      load();
    } catch (err) {
      toast({ title: "Failed", description: String(err), variant: "destructive" });
    }
    setAdding(false);
  }

  async function del(id: string) {
    if (!confirm("Delete this media entry?")) return;
    await fetch(`/api/cms/media/${id}`, { method: "DELETE" });
    toast({ title: "Deleted" });
    load();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">Media Library</h2>
          <p className="text-sm text-muted-foreground">Store image URLs for use in your content</p>
        </div>
        <Button onClick={() => setAddOpen(true)} className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white gap-1.5">
          <Plus size={14} /> Add Media
        </Button>
      </div>

      {/* Add dialog */}
      <Dialog open={addOpen} onOpenChange={setAddOpen}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>Add Media</DialogTitle>
          </DialogHeader>
          <div className="space-y-3 py-2">
            <div className="space-y-1.5">
              <Label>Image URL <span className="text-red-500">*</span></Label>
              <Input placeholder="https://…" value={newUrl} onChange={(e) => setNewUrl(e.target.value)} />
            </div>
            <div className="space-y-1.5">
              <Label>Title</Label>
              <Input placeholder="Descriptive title…" value={newTitle} onChange={(e) => setNewTitle(e.target.value)} />
            </div>
            {newUrl && (
              <img
                src={newUrl}
                alt="Preview"
                className="w-full h-32 object-cover rounded-lg border"
                onError={(e) => { (e.target as HTMLImageElement).style.display = "none"; }}
              />
            )}
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setAddOpen(false)}>Cancel</Button>
            <Button onClick={add} disabled={adding} className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white">
              {adding ? "Adding…" : "Add Media"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {[1,2,3,4].map(i => <Skeleton key={i} className="h-36 rounded-xl" />)}
        </div>
      ) : media.length === 0 ? (
        <div className="bg-white dark:bg-gray-800 rounded-xl border py-16 text-center">
          <ImageIcon size={36} className="mx-auto mb-2 text-gray-300" />
          <p className="text-sm text-muted-foreground">No media yet. Add an image URL to get started.</p>
        </div>
      ) : (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
          {media.map((m) => (
            <div key={m.id} className="group relative bg-white dark:bg-gray-800 rounded-xl border overflow-hidden shadow-sm hover:shadow-md transition-shadow">
              <img
                src={m.url}
                alt={m.title}
                className="w-full h-28 object-cover"
                onError={(e) => {
                  const el = e.target as HTMLImageElement;
                  el.style.display = "none";
                  el.parentElement!.querySelector(".img-fallback")?.removeAttribute("hidden");
                }}
              />
              <div className="img-fallback hidden h-28 bg-gray-100 dark:bg-gray-700 flex items-center justify-center">
                <ImageIcon size={24} className="text-gray-300" />
              </div>
              <div className="p-2 space-y-1.5">
                <p className="text-xs font-medium truncate">{m.title}</p>
                <div className="flex gap-1">
                  <Button
                    size="sm"
                    variant="outline"
                    className="h-6 flex-1 text-[10px] gap-1 px-1"
                    onClick={() => { navigator.clipboard.writeText(m.url); }}
                    title="Copy URL"
                  >
                    <Copy size={10} /> Copy URL
                  </Button>
                  <Button
                    size="sm"
                    variant="ghost"
                    className="h-6 w-6 p-0 text-red-400 hover:text-red-600 hover:bg-red-50"
                    onClick={() => del(m.id)}
                  >
                    <Trash2 size={11} />
                  </Button>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

// ─── CSV Column Mapping Dialog ────────────────────────────────────────────────

const TARGET_FIELDS: { field: string; label: string; required?: boolean }[] = [
  { field: "title",           label: "Title",            required: true },
  { field: "type",            label: "Type" },
  { field: "status",          label: "Status" },
  { field: "body",            label: "Body / Content" },
  { field: "excerpt",         label: "Excerpt" },
  { field: "author",          label: "Author" },
  { field: "tags",            label: "Tags" },
  { field: "id",              label: "ID (for updates)" },
  { field: "categoryId",      label: "Category ID" },
  { field: "coverImageUrl",   label: "Cover Image URL" },
  { field: "metaTitle",       label: "Meta Title" },
  { field: "metaDescription", label: "Meta Description" },
  { field: "ogImageUrl",      label: "OG Image URL" },
  { field: "canonicalUrl",    label: "Canonical URL" },
  { field: "isFeatured",      label: "Is Featured" },
  { field: "sortOrder",       label: "Sort Order" },
];

function normalizeColName(s: string) {
  return s.toLowerCase().replace(/[\s_\-]+/g, "");
}

const FIELD_ALIASES: Record<string, string> = {
  "posttitle":        "title",
  "headline":         "title",
  "name":             "title",
  "content":          "body",
  "text":             "body",
  "bodycontent":      "body",
  "description":      "excerpt",
  "summary":          "excerpt",
  "posttype":         "type",
  "contenttype":      "type",
  "publishstatus":    "status",
  "state":            "status",
  "writtenby":        "author",
  "writer":           "author",
  "keywords":         "tags",
  "categories":       "categoryId",
  "category":         "categoryId",
  "featured":         "isFeatured",
  "isfeatured":       "isFeatured",
  "order":            "sortOrder",
  "sort":             "sortOrder",
  "coverimage":       "coverImageUrl",
  "thumbnail":        "coverImageUrl",
  "image":            "coverImageUrl",
  "coverimageurl":    "coverImageUrl",
  "ogimage":          "ogImageUrl",
  "ogimageurl":       "ogImageUrl",
  "canonical":        "canonicalUrl",
  "canonicalurl":     "canonicalUrl",
  "metatitle":        "metaTitle",
  "seotitle":         "metaTitle",
  "metadescription":  "metaDescription",
  "seodescription":   "metaDescription",
  "categoryid":       "categoryId",
};

function autoDetectMapping(sourceHeaders: string[]): Record<string, string> {
  const mapping: Record<string, string> = {};
  const used = new Set<string>();
  for (const src of sourceHeaders) {
    const norm = normalizeColName(src);
    let matched = "";
    const exact = TARGET_FIELDS.find(f => normalizeColName(f.field) === norm || normalizeColName(f.label) === norm);
    if (exact && !used.has(exact.field)) {
      matched = exact.field;
    } else if (FIELD_ALIASES[norm] && !used.has(FIELD_ALIASES[norm])) {
      matched = FIELD_ALIASES[norm];
    }
    if (matched) {
      mapping[src] = matched;
      used.add(matched);
    } else {
      mapping[src] = "skip";
    }
  }
  return mapping;
}

function CsvColumnMappingDialog({
  open,
  sourceHeaders,
  mapping,
  onMappingChange,
  onProceed,
  onCancel,
}: {
  open: boolean;
  sourceHeaders: string[];
  mapping: Record<string, string>;
  onMappingChange: (m: Record<string, string>) => void;
  onProceed: () => void;
  onCancel: () => void;
}) {
  const usedTargets = Object.values(mapping).filter(v => v !== "skip");
  const titleMapped = Object.values(mapping).includes("title");

  function setField(src: string, val: string) {
    onMappingChange({ ...mapping, [src]: val });
  }

  return (
    <Dialog open={open} onOpenChange={(v) => { if (!v) onCancel(); }}>
      <DialogContent className="max-w-lg max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Upload size={16} className="text-[#1e3a5f] dark:text-blue-300" /> Map CSV Columns
          </DialogTitle>
          <p className="text-xs text-muted-foreground mt-1">
            Your file has {sourceHeaders.length} column{sourceHeaders.length !== 1 ? "s" : ""}. Match each one to an import field, or mark it as <span className="font-medium">Skip</span> to ignore it.
          </p>
        </DialogHeader>

        <div className="flex-1 overflow-y-auto pr-1 space-y-2 py-1">
          {/* Header row */}
          <div className="grid grid-cols-2 gap-2 px-1 pb-1 border-b dark:border-gray-700">
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">CSV Column (from file)</p>
            <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Map to field</p>
          </div>

          {sourceHeaders.map((src) => {
            const val = mapping[src] ?? "skip";
            return (
              <div key={src} className="grid grid-cols-2 gap-2 items-center">
                <div className="bg-gray-50 dark:bg-gray-700/50 border rounded-lg px-3 py-2 min-w-0">
                  <p className="text-xs font-mono truncate text-gray-700 dark:text-gray-300" title={src}>{src}</p>
                </div>
                <Select value={val} onValueChange={(v) => setField(src, v)}>
                  <SelectTrigger className={`h-9 text-xs ${val === "skip" ? "text-muted-foreground" : "text-foreground font-medium"}`}>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="skip" className="text-muted-foreground text-xs">— Skip this column —</SelectItem>
                    {TARGET_FIELDS.map((f) => {
                      const alreadyUsed = usedTargets.filter(v => v === f.field).length > 1
                        || (usedTargets.includes(f.field) && mapping[src] !== f.field);
                      return (
                        <SelectItem
                          key={f.field}
                          value={f.field}
                          disabled={alreadyUsed}
                          className="text-xs"
                        >
                          {f.label}{f.required ? " *" : ""}{alreadyUsed ? " (already mapped)" : ""}
                        </SelectItem>
                      );
                    })}
                  </SelectContent>
                </Select>
              </div>
            );
          })}
        </div>

        {!titleMapped && (
          <div className="flex items-start gap-2 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 text-xs text-amber-700 mt-1">
            <AlertCircle size={13} className="shrink-0 mt-0.5 text-amber-500" />
            <span><span className="font-semibold">Title</span> is required — map at least one column to Title to proceed.</span>
          </div>
        )}

        <DialogFooter className="gap-2 pt-2">
          <Button variant="outline" size="sm" onClick={onCancel}>Cancel</Button>
          <Button
            size="sm"
            className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white gap-1.5"
            disabled={!titleMapped}
            onClick={onProceed}
          >
            <Upload size={13} /> Proceed with Import
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

// ─── Settings Panel ───────────────────────────────────────────────────────────

const SETTINGS_DEFAULTS = {
  general: {
    siteTitle: "EdvixPro — AI-Powered School ERP",
    tagline: "Empowering schools with technology.",
    supportEmail: "hello@edvixpro.com",
    supportPhone: "+92 300 0000000",
    copyrightText: "© 2024 EdvixPro. All rights reserved.",
    defaultLanguage: "en",
    timezone: "Asia/Karachi",
  },
  seo: {
    metaTitleTemplate: "%s | EdvixPro",
    defaultMetaDescription: "EdvixPro is an AI-powered School ERP platform for modern educational institutions.",
    googleAnalyticsId: "",
    googleTagManagerId: "",
    facebookPixelId: "",
    allowIndexing: true,
    canonicalBase: "https://edvixpro.com",
  },
  registration: {
    enableRegistration: true,
    trialDays: 30,
    requireEmailVerification: true,
    defaultMaxStudents: 300,
    welcomeEmailSubject: "Welcome to EdvixPro!",
    welcomeEmailBody: "Your school account is ready. Log in to get started.",
  },
  maintenance: {
    enabled: false,
    message: "We're upgrading EdvixPro for a better experience. We'll be back shortly.",
    estimatedTime: "",
    allowedIps: "",
  },
};

function CmsSettingsField({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-sm font-medium text-slate-700 mb-1">{label}</label>
      {hint && <p className="text-xs text-slate-400 mb-1.5">{hint}</p>}
      {children}
    </div>
  );
}

function SettingsPanel() {
  const { toast } = useToast();
  const [settings, setSettings] = useState<Record<string, any>>({ ...SETTINGS_DEFAULTS });
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("general");

  useEffect(() => {
    setLoading(true);
    fetch("/api/cms/page-settings")
      .then(r => r.ok ? r.json() : {})
      .then(data => {
        setSettings({
          general: { ...SETTINGS_DEFAULTS.general, ...(data.settings_general ?? {}) },
          seo: { ...SETTINGS_DEFAULTS.seo, ...(data.settings_seo ?? {}) },
          registration: { ...SETTINGS_DEFAULTS.registration, ...(data.settings_registration ?? {}) },
          maintenance: { ...SETTINGS_DEFAULTS.maintenance, ...(data.settings_maintenance ?? {}) },
        });
        setDirty(new Set());
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const patch = (section: string, patch: any) => {
    setSettings(prev => ({ ...prev, [section]: { ...prev[section], ...patch } }));
    setDirty(prev => new Set(prev).add(section));
  };

  const save = async (section: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/cms/page-settings/settings_${section}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings[section]),
      });
      if (!res.ok) throw new Error();
      setDirty(prev => { const n = new Set(prev); n.delete(section); return n; });
      toast({ title: "Settings saved", description: "Changes applied successfully." });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const saveAll = async () => {
    setSaving(true);
    const sections = Array.from(dirty);
    try {
      await Promise.all(sections.map(s => fetch(`/api/cms/page-settings/settings_${s}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings[s]),
      })));
      setDirty(new Set());
      toast({ title: "All settings saved" });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const g = settings.general ?? {};
  const seo = settings.seo ?? {};
  const reg = settings.registration ?? {};
  const maint = settings.maintenance ?? {};

  const TABS = [
    { key: "general", label: "General", icon: Settings },
    { key: "seo", label: "SEO & Analytics", icon: BarChart2 },
    { key: "registration", label: "Registration", icon: User },
    { key: "maintenance", label: "Maintenance", icon: Shield },
  ];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-semibold">CMS Settings</h2>
          <p className="text-sm text-muted-foreground">Platform-level configuration for your landing page and content</p>
        </div>
        {dirty.size > 0 && (
          <Button size="sm" onClick={saveAll} disabled={saving} className="gap-2">
            <Save size={14} /> Save All Changes ({dirty.size})
          </Button>
        )}
      </div>

      {loading ? (
        <div className="space-y-3">
          {[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-xl" />)}
        </div>
      ) : (
        <div className="flex gap-0 border rounded-xl overflow-hidden bg-white dark:bg-gray-800">
          {/* Sidebar tabs */}
          <div className="w-44 shrink-0 border-r bg-gray-50 dark:bg-gray-700/50/60 flex flex-col py-2">
            {TABS.map(t => {
              const Icon = t.icon;
              const isDirty = dirty.has(t.key);
              return (
                <button
                  key={t.key}
                  onClick={() => setActiveTab(t.key)}
                  className={`flex items-center gap-2.5 px-3.5 py-2.5 text-sm font-medium transition-colors text-left ${
                    activeTab === t.key
                      ? "bg-white dark:bg-gray-800 text-slate-900 border-r-2 border-[#1e3a5f] -mr-px"
                      : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                  }`}
                >
                  <Icon size={14} />
                  <span className="flex-1">{t.label}</span>
                  {isDirty && <span className="w-1.5 h-1.5 rounded-full bg-amber-400 shrink-0" />}
                </button>
              );
            })}
          </div>

          {/* Content */}
          <div className="flex-1 p-6">
            {/* General */}
            {activeTab === "general" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-800">General Settings</h3>
                  <Button size="sm" variant="outline" onClick={() => save("general")} disabled={saving || !dirty.has("general")} className="gap-1.5 h-8 text-xs">
                    <Save size={12} /> Save
                  </Button>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  <CmsSettingsField label="Site Title">
                    <Input value={g.siteTitle ?? ""} onChange={e => patch("general", { siteTitle: e.target.value })} />
                  </CmsSettingsField>
                  <CmsSettingsField label="Tagline">
                    <Input value={g.tagline ?? ""} onChange={e => patch("general", { tagline: e.target.value })} />
                  </CmsSettingsField>
                  <CmsSettingsField label="Support Email">
                    <Input type="email" value={g.supportEmail ?? ""} onChange={e => patch("general", { supportEmail: e.target.value })} />
                  </CmsSettingsField>
                  <CmsSettingsField label="Support Phone">
                    <Input value={g.supportPhone ?? ""} onChange={e => patch("general", { supportPhone: e.target.value })} />
                  </CmsSettingsField>
                  <CmsSettingsField label="Copyright Text" >
                    <Input value={g.copyrightText ?? ""} onChange={e => patch("general", { copyrightText: e.target.value })} />
                  </CmsSettingsField>
                  <CmsSettingsField label="Default Language">
                    <Select value={g.defaultLanguage ?? "en"} onValueChange={v => patch("general", { defaultLanguage: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="en">English</SelectItem>
                        <SelectItem value="ur">Urdu</SelectItem>
                        <SelectItem value="ar">Arabic</SelectItem>
                      </SelectContent>
                    </Select>
                  </CmsSettingsField>
                  <CmsSettingsField label="Timezone">
                    <Select value={g.timezone ?? "Asia/Karachi"} onValueChange={v => patch("general", { timezone: v })}>
                      <SelectTrigger><SelectValue /></SelectTrigger>
                      <SelectContent>
                        <SelectItem value="Asia/Karachi">Asia/Karachi (PKT)</SelectItem>
                        <SelectItem value="Asia/Kolkata">Asia/Kolkata (IST)</SelectItem>
                        <SelectItem value="Asia/Dubai">Asia/Dubai (GST)</SelectItem>
                        <SelectItem value="UTC">UTC</SelectItem>
                      </SelectContent>
                    </Select>
                  </CmsSettingsField>
                </div>
              </div>
            )}

            {/* SEO */}
            {activeTab === "seo" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-800">SEO & Analytics</h3>
                  <Button size="sm" variant="outline" onClick={() => save("seo")} disabled={saving || !dirty.has("seo")} className="gap-1.5 h-8 text-xs">
                    <Save size={12} /> Save
                  </Button>
                </div>
                <div className="space-y-4">
                  <CmsSettingsField label="Meta Title Template" hint="Use %s as a placeholder for the page title. E.g. %s | EdvixPro">
                    <Input value={seo.metaTitleTemplate ?? ""} onChange={e => patch("seo", { metaTitleTemplate: e.target.value })} />
                  </CmsSettingsField>
                  <CmsSettingsField label="Default Meta Description">
                    <Textarea value={seo.defaultMetaDescription ?? ""} onChange={e => patch("seo", { defaultMetaDescription: e.target.value })} rows={2} />
                  </CmsSettingsField>
                  <CmsSettingsField label="Canonical Base URL" hint="The canonical domain for your landing page.">
                    <Input value={seo.canonicalBase ?? ""} onChange={e => patch("seo", { canonicalBase: e.target.value })} placeholder="https://edvixpro.com" />
                  </CmsSettingsField>
                  <div className="border-t pt-4">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Analytics & Tracking</p>
                    <div className="grid grid-cols-2 gap-4">
                      <CmsSettingsField label="Google Analytics ID" hint="Format: G-XXXXXXXXXX">
                        <Input value={seo.googleAnalyticsId ?? ""} onChange={e => patch("seo", { googleAnalyticsId: e.target.value })} placeholder="G-XXXXXXXXXX" />
                      </CmsSettingsField>
                      <CmsSettingsField label="Google Tag Manager ID" hint="Format: GTM-XXXXXXX">
                        <Input value={seo.googleTagManagerId ?? ""} onChange={e => patch("seo", { googleTagManagerId: e.target.value })} placeholder="GTM-XXXXXXX" />
                      </CmsSettingsField>
                      <CmsSettingsField label="Facebook Pixel ID">
                        <Input value={seo.facebookPixelId ?? ""} onChange={e => patch("seo", { facebookPixelId: e.target.value })} placeholder="123456789012345" />
                      </CmsSettingsField>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 pt-1">
                    <Switch
                      checked={!!seo.allowIndexing}
                      onCheckedChange={v => patch("seo", { allowIndexing: v })}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">Allow Search Engine Indexing</p>
                      <p className="text-xs text-slate-400">When off, a noindex meta tag is added to all pages.</p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Registration */}
            {activeTab === "registration" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-800">School Registration</h3>
                  <Button size="sm" variant="outline" onClick={() => save("registration")} disabled={saving || !dirty.has("registration")} className="gap-1.5 h-8 text-xs">
                    <Save size={12} /> Save
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border">
                    <Switch
                      checked={!!reg.enableRegistration}
                      onCheckedChange={v => patch("registration", { enableRegistration: v })}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">Allow New School Registrations</p>
                      <p className="text-xs text-slate-400">When off, the "Get Started" buttons are disabled and new accounts cannot be created.</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-3 p-4 bg-slate-50 rounded-xl border">
                    <Switch
                      checked={!!reg.requireEmailVerification}
                      onCheckedChange={v => patch("registration", { requireEmailVerification: v })}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">Require Email Verification</p>
                      <p className="text-xs text-slate-400">New users must verify their email before accessing the dashboard.</p>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <CmsSettingsField label="Free Trial Duration (days)">
                      <Input
                        type="number"
                        min={0}
                        max={365}
                        value={reg.trialDays ?? 30}
                        onChange={e => patch("registration", { trialDays: parseInt(e.target.value) || 0 })}
                      />
                    </CmsSettingsField>
                    <CmsSettingsField label="Default Max Students (Starter)">
                      <Input
                        type="number"
                        min={1}
                        value={reg.defaultMaxStudents ?? 300}
                        onChange={e => patch("registration", { defaultMaxStudents: parseInt(e.target.value) || 300 })}
                      />
                    </CmsSettingsField>
                  </div>
                  <div className="border-t pt-4">
                    <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-3">Welcome Email</p>
                    <div className="space-y-3">
                      <CmsSettingsField label="Subject">
                        <Input value={reg.welcomeEmailSubject ?? ""} onChange={e => patch("registration", { welcomeEmailSubject: e.target.value })} />
                      </CmsSettingsField>
                      <CmsSettingsField label="Body">
                        <Textarea value={reg.welcomeEmailBody ?? ""} onChange={e => patch("registration", { welcomeEmailBody: e.target.value })} rows={3} />
                      </CmsSettingsField>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* Maintenance */}
            {activeTab === "maintenance" && (
              <div className="space-y-5">
                <div className="flex items-center justify-between mb-2">
                  <h3 className="font-semibold text-slate-800">Maintenance Mode</h3>
                  <Button size="sm" variant="outline" onClick={() => save("maintenance")} disabled={saving || !dirty.has("maintenance")} className="gap-1.5 h-8 text-xs">
                    <Save size={12} /> Save
                  </Button>
                </div>
                <div className="space-y-4">
                  <div className={`flex items-center gap-3 p-4 rounded-xl border-2 transition-colors ${maint.enabled ? "border-amber-400 bg-amber-50" : "border-slate-200 bg-slate-50"}`}>
                    <Switch
                      checked={!!maint.enabled}
                      onCheckedChange={v => patch("maintenance", { enabled: v })}
                    />
                    <div>
                      <p className="text-sm font-medium text-slate-700">
                        Maintenance Mode is <span className={maint.enabled ? "text-amber-600 font-bold" : "text-slate-400"}>
                          {maint.enabled ? "ON" : "OFF"}
                        </span>
                      </p>
                      <p className="text-xs text-slate-400">When enabled, visitors see a maintenance page instead of the landing page.</p>
                    </div>
                  </div>
                  {maint.enabled && (
                    <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg flex items-start gap-2">
                      <AlertCircle size={14} className="text-amber-600 mt-0.5 shrink-0" />
                      <p className="text-xs text-amber-700">Maintenance mode is active. Your landing page is hidden from visitors. Remember to turn it off when done.</p>
                    </div>
                  )}
                  <CmsSettingsField label="Maintenance Message" hint="Shown to visitors during maintenance.">
                    <Textarea
                      value={maint.message ?? ""}
                      onChange={e => patch("maintenance", { message: e.target.value })}
                      rows={3}
                    />
                  </CmsSettingsField>
                  <CmsSettingsField label="Estimated Time" hint="Optional. E.g. 'Back in 2 hours' or a specific date.">
                    <Input value={maint.estimatedTime ?? ""} onChange={e => patch("maintenance", { estimatedTime: e.target.value })} placeholder="e.g. Back in 2 hours" />
                  </CmsSettingsField>
                  <CmsSettingsField label="Allowed IP Addresses" hint="Comma-separated IPs that can bypass maintenance. Leave blank to block everyone.">
                    <Input value={maint.allowedIps ?? ""} onChange={e => patch("maintenance", { allowedIps: e.target.value })} placeholder="e.g. 192.168.1.1, 10.0.0.1" />
                  </CmsSettingsField>
                </div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── Landing Page Panel ──────────────────────────────────────────────────────

const LP_DEFAULTS: Record<string, any> = {
  hero: {
    badge: "AI-Powered School ERP Platform",
    headline: "Run Your Entire School from One Smart Platform",
    subheadline: "AI-powered School ERP for Admissions, Attendance, Exams, Fees, HR, Payroll, PTM, and Communication — all in one place.",
    ctaPrimaryText: "Get Started Free", ctaPrimaryUrl: "#",
    ctaSecondaryText: "Watch Demo", ctaSecondaryUrl: "#",
    stats: [{ value: "5,000+", label: "Schools" }, { value: "2M+", label: "Students" }, { value: "99.9%", label: "Uptime" }],
  },
  stats_banner: {
    items: [
      { label: "Schools Using EdvixPro", value: "5,000+" }, { label: "Active Students", value: "2M+" },
      { label: "Avg Revenue Increase", value: "38%" }, { label: "Admin Time Saved/Week", value: "12 hrs" },
      { label: "Data Security", value: "ISO 27001" }, { label: "Countries Active", value: "8+" },
    ],
  },
  pricing: {
    title: "Plans for every school",
    subtitle: "No hidden fees. Start free, scale as you grow.",
    footerNote: "All plans include a 30-day free trial · No credit card required · Cancel anytime",
    plans: [
      { name: "Starter", price: "₨ 4,999", period: "/month", popular: false, desc: "Perfect for small schools getting started with digital management.", features: ["Up to 300 students", "5 staff accounts", "Student & fee management", "Attendance system", "Parent portal", "Basic reports", "Email support"] },
      { name: "Professional", price: "₨ 9,999", period: "/month", popular: true, desc: "The complete solution for growing schools with advanced needs.", features: ["Up to 1,500 students", "Unlimited staff accounts", "All Starter features", "Examination system", "HR & Payroll", "AI integration module", "PTM module", "SMS & Email notifications", "Priority support"] },
      { name: "Enterprise", price: "Custom", period: "", popular: false, desc: "For large school networks and campuses with custom requirements.", features: ["Unlimited students", "Multi-campus dashboard", "All Professional features", "Custom branding", "API access", "Dedicated account manager", "On-site training", "SLA guarantee", "Custom integrations"] },
    ],
  },
  testimonials: {
    badge: "Trusted by Schools", title: "Loved by school administrators", subtitle: "Real results from real schools across Pakistan and beyond.",
    items: [
      { name: "Dr. Zainab Mirza", role: "Principal, Beacon Grammar School", city: "Lahore", quote: "EdvixPro transformed our entire school administration. The AI circular generator alone saves our staff 3 hours every week.", rating: 5, initials: "ZM", color: "#3b82f6" },
      { name: "Muhammad Tariq", role: "Director, Al-Huda Academy Network", city: "Karachi", quote: "We manage 4 campuses from one dashboard. Fee collection improved by 40% in the first month.", rating: 5, initials: "MT", color: "#1e3a5f" },
      { name: "Mrs. Sadia Aslam", role: "Admin Head, City Convent School", city: "Islamabad", quote: "The payroll module is perfect. Salary processing that took 2 days now takes 20 minutes.", rating: 5, initials: "SA", color: "#10b981" },
    ],
  },
  final_cta: {
    badge: "Get started in under 24 hours",
    headline: "Ready to Digitize\nYour School?",
    subheadline: "Join 5,000+ schools that have already made the switch to EdvixPro. Your students, staff, and parents will thank you.",
    ctaPrimaryText: "Get Started Free", ctaPrimaryUrl: "#",
    ctaSecondaryText: "Book a Demo", ctaSecondaryUrl: "#",
    footerNote: "No credit card required · 30-day free trial · Cancel anytime",
  },
  navbar: { loginText: "Log in", loginUrl: "#", ctaPrimaryText: "Get Started Free", ctaPrimaryUrl: "#" },
  problem: {
    badge: "The Problem",
    headline: "Schools are drowning in manual work",
    subheadline: "Every day, school administrators spend hours on tasks that should take minutes. The result? Errors, stress, and frustrated parents.",
    pains: ["Manual attendance sheets", "Fee collection errors", "Paper-based exams", "Communication gaps", "Payroll mistakes"],
    solutionTitle: "Meet EdvixPro",
    solutionSubtitle: "One AI-powered platform that handles everything — from the first student admission to end-of-year reports. No more manual work, no more errors.",
    solutionBullets: ["Automated Attendance", "Digital Fee Collection", "Online Exams", "Instant Notifications", "AI-Generated Reports", "Smart Payroll"],
    solutionFooter: "Setup in under 24 hours",
  },
  features: {
    badge: "Full Feature Suite",
    title: "Everything your school needs",
    subtitle: "12 powerful modules that cover every aspect of school management — designed for the modern institution.",
    items: [
      { label: "Student Management", desc: "Complete student lifecycle from admission to graduation with profiles, documents, and history.", color: "#3b82f6" },
      { label: "Admission System", desc: "Online admission portal with application tracking, fee payment, and automated confirmations.", color: "#8b5cf6" },
      { label: "Attendance System", desc: "Biometric, RFID, or manual attendance with real-time alerts to parents via SMS and email.", color: "#10b981" },
      { label: "Timetable Management", desc: "Drag-and-drop timetable builder with conflict detection and teacher schedule management.", color: "#f59e0b" },
      { label: "Examination System", desc: "Online and offline exam management, result processing, and AI-powered report card generation.", color: "#ef4444" },
      { label: "Fee & Accounting", desc: "Flexible fee structures, online payment gateway, challan generation, and financial reports.", color: "#06b6d4" },
      { label: "HR & Payroll", desc: "Staff onboarding, attendance-linked payroll, salary slips, and tax calculations automatically.", color: "#ec4899" },
      { label: "PTM Module", desc: "Schedule parent-teacher meetings, send reminders, and track meeting outcomes digitally.", color: "#14b8a6" },
      { label: "Circulars & Communication", desc: "Broadcast circulars, announcements, and urgent alerts to all parents, staff, or specific groups.", color: "#f97316" },
      { label: "AI Integration Module", desc: "AI-generated circulars, report cards, performance analysis, and intelligent chatbot assistant.", color: "#6366f1" },
      { label: "Affiliate Marketing", desc: "Built-in affiliate program to grow your platform adoption with referral tracking and payouts.", color: "#84cc16" },
      { label: "Campus Settings", desc: "Full customization of logo, colors, academic year, grading system, and module permissions.", color: "#64748b" },
    ],
  },
  ai_features: {
    badge: "Powered by Artificial Intelligence",
    title: "AI That Runs Your School Smarter",
    subtitle: "Stop spending hours writing reports and circulars. EdvixPro's AI handles the busywork so your team focuses on education.",
    items: [
      { label: "AI Circular Generator", desc: "Generate professional circulars in English and Urdu instantly with AI.", color: "#6366f1" },
      { label: "AI Report Writing", desc: "Auto-generate detailed student progress reports in seconds.", color: "#8b5cf6" },
      { label: "Student Performance Analysis", desc: "Identify at-risk students and top performers with predictive analytics.", color: "#3b82f6" },
      { label: "Urdu English Translation", desc: "Seamlessly translate all documents between Urdu and English.", color: "#10b981" },
      { label: "AI Chat Assistant", desc: "24/7 intelligent assistant answering queries for staff and parents.", color: "#f59e0b" },
    ],
  },
};

const LP_SECTIONS = [
  { key: "hero",        label: "Hero Section",   icon: Sparkles,     desc: "Headline, subheadline & CTA buttons" },
  { key: "stats_banner", label: "Stats Banner",  icon: BarChart2,    desc: "Key metrics below the hero" },
  { key: "problem",    label: "The Problem",     icon: AlertCircle,  desc: "Pain points & solution panel" },
  { key: "features",   label: "Feature Suite",   icon: LayoutGrid,   desc: "All product feature cards" },
  { key: "ai_features", label: "AI Section",     icon: Sparkles,     desc: "AI features showcase" },
  { key: "pricing",    label: "Pricing Plans",   icon: DollarSign,   desc: "Plan names, prices & feature lists" },
  { key: "testimonials", label: "Testimonials",  icon: Star,         desc: "Customer reviews & ratings" },
  { key: "role_portals", label: "Role Portals",   icon: Layers,       desc: "Parent, Teacher & Student portal cards" },
  { key: "final_cta",  label: "Final CTA",       icon: Megaphone,    desc: "Bottom call-to-action section" },
  { key: "navbar",     label: "Navbar",           icon: Navigation,  desc: "Navigation bar links & CTA" },
];

function LpField({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div>
      <label className="block text-xs font-semibold text-slate-500 uppercase tracking-wide mb-1.5">{label}</label>
      {children}
    </div>
  );
}

function LpStringList({ items, onChange }: { items: string[]; onChange: (v: string[]) => void }) {
  return (
    <div className="space-y-2">
      {items.map((f, i) => (
        <div key={i} className="flex gap-2 items-center">
          <CheckCircle2 size={13} className="text-emerald-500 shrink-0" />
          <Input value={f} onChange={e => { const n = [...items]; n[i] = e.target.value; onChange(n); }} className="flex-1 h-8 text-sm" />
          <button onClick={() => onChange(items.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600"><Trash2 size={13} /></button>
        </div>
      ))}
      <button onClick={() => onChange([...items, ""])} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-1.5 w-full justify-center hover:border-slate-500 transition-colors">
        <Plus size={12} /> Add Feature
      </button>
    </div>
  );
}

function LpLabelValueList({ items, onChange }: { items: { label: string; value: string }[]; onChange: (v: { label: string; value: string }[]) => void }) {
  return (
    <div className="space-y-2">
      {items.map((item, i) => (
        <div key={i} className="flex gap-2 items-center">
          <Input placeholder="Value" value={item.value} onChange={e => { const n = [...items]; n[i] = { ...n[i], value: e.target.value }; onChange(n); }} className="w-28 shrink-0 h-8 text-sm" />
          <Input placeholder="Label" value={item.label} onChange={e => { const n = [...items]; n[i] = { ...n[i], label: e.target.value }; onChange(n); }} className="flex-1 h-8 text-sm" />
          <button onClick={() => onChange(items.filter((_, idx) => idx !== i))} className="text-red-400 hover:text-red-600"><Trash2 size={13} /></button>
        </div>
      ))}
      <button onClick={() => onChange([...items, { value: "", label: "" }])} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-1.5 w-full justify-center hover:border-slate-500 transition-colors">
        <Plus size={12} /> Add Item
      </button>
    </div>
  );
}

function LpHeroEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  const stats: { value: string; label: string }[] = data.stats || [];
  return (
    <div className="space-y-4">
      <LpField label="Badge Text"><Input value={data.badge || ""} onChange={e => onChange({ ...data, badge: e.target.value })} /></LpField>
      <LpField label="Main Headline"><Textarea value={data.headline || ""} onChange={e => onChange({ ...data, headline: e.target.value })} rows={2} /></LpField>
      <LpField label="Subheadline"><Textarea value={data.subheadline || ""} onChange={e => onChange({ ...data, subheadline: e.target.value })} rows={3} /></LpField>
      <div className="grid grid-cols-2 gap-3">
        <LpField label="Primary CTA Text"><Input value={data.ctaPrimaryText || ""} onChange={e => onChange({ ...data, ctaPrimaryText: e.target.value })} /></LpField>
        <LpField label="Primary CTA URL"><Input value={data.ctaPrimaryUrl || ""} onChange={e => onChange({ ...data, ctaPrimaryUrl: e.target.value })} /></LpField>
        <LpField label="Secondary CTA Text"><Input value={data.ctaSecondaryText || ""} onChange={e => onChange({ ...data, ctaSecondaryText: e.target.value })} /></LpField>
        <LpField label="Secondary CTA URL"><Input value={data.ctaSecondaryUrl || ""} onChange={e => onChange({ ...data, ctaSecondaryUrl: e.target.value })} /></LpField>
      </div>
      <LpField label="Hero Stats (Value + Label)"><LpLabelValueList items={stats} onChange={items => onChange({ ...data, stats: items })} /></LpField>
    </div>
  );
}

function LpStatsBannerEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  return (
    <div className="space-y-3">
      <p className="text-xs text-slate-400">Each stat has a Value (large) and Label (small). Icons are auto-assigned.</p>
      <LpLabelValueList items={data.items || []} onChange={items => onChange({ ...data, items })} />
    </div>
  );
}

function LpPricingEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  const plans: any[] = data.plans || [];
  const updatePlan = (i: number, patch: any) => {
    const next = plans.map((p, idx) => idx === i ? { ...p, ...patch } : p);
    onChange({ ...data, plans: next });
  };
  const removePlan = (i: number) => onChange({ ...data, plans: plans.filter((_, idx) => idx !== i) });
  const addPlan = () => onChange({
    ...data,
    plans: [...plans, { name: "New Plan", price: "₹0", period: "/month", desc: "", popular: false, features: [] }],
  });
  return (
    <div className="space-y-5">
      <div className="grid gap-3">
        <LpField label="Section Title"><Input value={data.title || ""} onChange={e => onChange({ ...data, title: e.target.value })} /></LpField>
        <LpField label="Section Subtitle"><Input value={data.subtitle || ""} onChange={e => onChange({ ...data, subtitle: e.target.value })} /></LpField>
        <LpField label="Footer Note"><Input value={data.footerNote || ""} onChange={e => onChange({ ...data, footerNote: e.target.value })} /></LpField>
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Plans</p>
        {plans.map((plan, i) => (
          <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-sm text-slate-800">{plan.name || `Plan ${i + 1}`}</span>
                {plan.popular && <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-blue-100 text-blue-700">Most Popular</span>}
              </div>
              <button
                onClick={() => { if (confirm(`Remove "${plan.name || `Plan ${i + 1}`}"?`)) removePlan(i); }}
                className="text-red-400 hover:text-red-600 transition-colors"
                title="Remove plan"
              >
                <Trash2 size={14} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <LpField label="Name"><Input value={plan.name || ""} onChange={e => updatePlan(i, { name: e.target.value })} className="h-8 text-sm" /></LpField>
              <LpField label="Price"><Input value={plan.price || ""} onChange={e => updatePlan(i, { price: e.target.value })} className="h-8 text-sm" /></LpField>
              <LpField label="Period"><Input value={plan.period || ""} onChange={e => updatePlan(i, { period: e.target.value })} className="h-8 text-sm" placeholder="/month" /></LpField>
              <LpField label="Mark as Popular">
                <div className="flex items-center gap-2 pt-2">
                  <input type="checkbox" checked={!!plan.popular} onChange={e => updatePlan(i, { popular: e.target.checked })} className="h-4 w-4 rounded border-slate-300 accent-[#1e3a5f]" />
                  <span className="text-xs text-slate-500">Popular plan</span>
                </div>
              </LpField>
            </div>
            <LpField label="Description"><Input value={plan.desc || ""} onChange={e => updatePlan(i, { desc: e.target.value })} className="h-8 text-sm" /></LpField>
            <LpField label="Features"><LpStringList items={plan.features || []} onChange={features => updatePlan(i, { features })} /></LpField>
          </div>
        ))}
        <button
          onClick={addPlan}
          className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors"
        >
          <Plus size={12} /> Add Plan
        </button>
      </div>
    </div>
  );
}

function LpTestimonialsEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  const items: any[] = data.items || [];
  const updateItem = (i: number, patch: any) => {
    const next = items.map((t, idx) => idx === i ? { ...t, ...patch } : t);
    onChange({ ...data, items: next });
  };
  const removeItem = (i: number) => onChange({ ...data, items: items.filter((_, idx) => idx !== i) });
  const addItem = () => onChange({ ...data, items: [...items, { name: "", role: "", city: "", quote: "", rating: 5, initials: "", color: "#3b82f6" }] });
  return (
    <div className="space-y-5">
      <div className="grid gap-3">
        <LpField label="Badge"><Input value={data.badge || ""} onChange={e => onChange({ ...data, badge: e.target.value })} /></LpField>
        <LpField label="Section Title"><Input value={data.title || ""} onChange={e => onChange({ ...data, title: e.target.value })} /></LpField>
        <LpField label="Section Subtitle"><Input value={data.subtitle || ""} onChange={e => onChange({ ...data, subtitle: e.target.value })} /></LpField>
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Reviews</p>
        {items.map((item, i) => (
          <div key={i} className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-7 h-7 rounded-full flex items-center justify-center text-white text-[10px] font-bold shrink-0" style={{ background: item.color || "#3b82f6" }}>{item.initials || "?"}</div>
                <span className="text-sm font-medium">{item.name || `Review ${i + 1}`}</span>
              </div>
              <button onClick={() => removeItem(i)} className="text-red-400 hover:text-red-600"><Trash2 size={13} /></button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <LpField label="Name"><Input value={item.name || ""} onChange={e => updateItem(i, { name: e.target.value })} className="h-8 text-sm" /></LpField>
              <LpField label="Initials (2-3 chars)"><Input value={item.initials || ""} onChange={e => updateItem(i, { initials: e.target.value })} className="h-8 text-sm" maxLength={3} /></LpField>
              <LpField label="Role / School"><Input value={item.role || ""} onChange={e => updateItem(i, { role: e.target.value })} className="h-8 text-sm" /></LpField>
              <LpField label="City"><Input value={item.city || ""} onChange={e => updateItem(i, { city: e.target.value })} className="h-8 text-sm" /></LpField>
            </div>
            <LpField label="Quote"><Textarea value={item.quote || ""} onChange={e => updateItem(i, { quote: e.target.value })} rows={3} className="text-sm" /></LpField>
            <div className="flex items-center gap-4">
              <LpField label="Rating (1-5)"><Input type="number" min={1} max={5} value={item.rating ?? 5} onChange={e => updateItem(i, { rating: Number(e.target.value) })} className="h-8 text-sm w-20" /></LpField>
              <LpField label="Avatar Color">
                <div className="flex items-center gap-2">
                  <input type="color" value={item.color || "#3b82f6"} onChange={e => updateItem(i, { color: e.target.value })} className="h-8 w-14 rounded cursor-pointer border border-slate-200" />
                  <span className="text-xs text-slate-400">{item.color || "#3b82f6"}</span>
                </div>
              </LpField>
            </div>
          </div>
        ))}
        <button onClick={addItem} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors">
          <Plus size={12} /> Add Review
        </button>
      </div>
    </div>
  );
}

function FileUploadButton({ onUploaded, accept = "*/*", label = "Upload File" }: {
  onUploaded: (url: string) => void; accept?: string; label?: string;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    setUploading(true);
    try {
      const urlRes = await fetch("/api/storage/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json();
      const uploadRes = await fetch(uploadURL, { method: "PUT", body: file, headers: { "Content-Type": file.type } });
      if (!uploadRes.ok) throw new Error("Upload failed");
      onUploaded(`/api/storage${objectPath}`);
      toast({ title: "File uploaded", description: file.name });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <>
      <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white dark:bg-gray-800 hover:bg-slate-50 text-slate-600 transition-colors disabled:opacity-50 whitespace-nowrap shrink-0">
        {uploading ? <RefreshCw size={11} className="animate-spin" /> : <Upload size={11} />}
        {uploading ? "Uploading…" : label}
      </button>
      <input ref={inputRef} type="file" accept={accept} className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
    </>
  );
}

function LpFinalCtaEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  return (
    <div className="space-y-4">
      <LpField label="Badge Text"><Input value={data.badge || ""} onChange={e => onChange({ ...data, badge: e.target.value })} /></LpField>
      <LpField label="Headline (use \n for line break)"><Textarea value={data.headline || ""} onChange={e => onChange({ ...data, headline: e.target.value })} rows={2} /></LpField>
      <LpField label="Subheadline"><Textarea value={data.subheadline || ""} onChange={e => onChange({ ...data, subheadline: e.target.value })} rows={3} /></LpField>
      <div className="grid grid-cols-2 gap-3">
        <LpField label="Primary CTA Text"><Input value={data.ctaPrimaryText || ""} onChange={e => onChange({ ...data, ctaPrimaryText: e.target.value })} /></LpField>
        <LpField label="Primary CTA URL"><Input value={data.ctaPrimaryUrl || ""} onChange={e => onChange({ ...data, ctaPrimaryUrl: e.target.value })} /></LpField>
        <LpField label="Secondary CTA Text"><Input value={data.ctaSecondaryText || ""} onChange={e => onChange({ ...data, ctaSecondaryText: e.target.value })} /></LpField>
        <LpField label="Secondary CTA URL">
          <div className="flex gap-2 items-center">
            <Input value={data.ctaSecondaryUrl || ""} onChange={e => onChange({ ...data, ctaSecondaryUrl: e.target.value })} placeholder="https://... or upload a file →" className="flex-1" />
            <FileUploadButton
              accept=".pdf,.doc,.docx,.ppt,.pptx,.xls,.xlsx,application/pdf"
              label="Upload"
              onUploaded={url => onChange({ ...data, ctaSecondaryUrl: url })}
            />
          </div>
          {data.ctaSecondaryUrl?.startsWith("/api/storage") && (
            <p className="text-[11px] text-emerald-600 mt-1 flex items-center gap-1">
              <CheckCircle2 size={11} /> File uploaded — URL auto-filled
            </p>
          )}
        </LpField>
      </div>
      <LpField label="Footer Note"><Input value={data.footerNote || ""} onChange={e => onChange({ ...data, footerNote: e.target.value })} /></LpField>
    </div>
  );
}

function LpNavbarEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3">
        <LpField label="Login Button Text"><Input value={data.loginText || ""} onChange={e => onChange({ ...data, loginText: e.target.value })} /></LpField>
        <LpField label="Login Button URL"><Input value={data.loginUrl || ""} onChange={e => onChange({ ...data, loginUrl: e.target.value })} /></LpField>
        <LpField label="Primary CTA Text"><Input value={data.ctaPrimaryText || ""} onChange={e => onChange({ ...data, ctaPrimaryText: e.target.value })} /></LpField>
        <LpField label="Primary CTA URL"><Input value={data.ctaPrimaryUrl || ""} onChange={e => onChange({ ...data, ctaPrimaryUrl: e.target.value })} /></LpField>
      </div>
    </div>
  );
}

// ─── Problem Editor ──────────────────────────────────────────────────────────

function LpProblemEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  const pains: string[] = data.pains || [];
  const bullets: string[] = data.solutionBullets || [];
  return (
    <div className="space-y-5">
      <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-red-50/30">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Problem Side</p>
        <LpField label="Badge Text"><Input value={data.badge || ""} onChange={e => onChange({ ...data, badge: e.target.value })} placeholder="The Problem" /></LpField>
        <LpField label="Headline"><Input value={data.headline || ""} onChange={e => onChange({ ...data, headline: e.target.value })} /></LpField>
        <LpField label="Subheadline"><Textarea value={data.subheadline || ""} onChange={e => onChange({ ...data, subheadline: e.target.value })} rows={2} /></LpField>
        <LpField label="Pain Points (one per line)">
          <div className="space-y-2">
            {pains.map((p, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Input value={p} onChange={e => { const n = [...pains]; n[i] = e.target.value; onChange({ ...data, pains: n }); }} className="flex-1 h-8 text-sm" />
                <button onClick={() => onChange({ ...data, pains: pains.filter((_, idx) => idx !== i) })} className="text-red-400 hover:text-red-600"><Trash2 size={13} /></button>
              </div>
            ))}
            <button onClick={() => onChange({ ...data, pains: [...pains, ""] })} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-1.5 w-full justify-center hover:border-slate-500 transition-colors">
              <Plus size={12} /> Add Pain Point
            </button>
          </div>
        </LpField>
      </div>

      <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-blue-50/30">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Solution Side</p>
        <LpField label="Solution Title"><Input value={data.solutionTitle || ""} onChange={e => onChange({ ...data, solutionTitle: e.target.value })} placeholder="Meet EdvixPro" /></LpField>
        <LpField label="Solution Subtitle"><Textarea value={data.solutionSubtitle || ""} onChange={e => onChange({ ...data, solutionSubtitle: e.target.value })} rows={2} /></LpField>
        <LpField label="Solution Bullets">
          <div className="space-y-2">
            {bullets.map((b, i) => (
              <div key={i} className="flex gap-2 items-center">
                <Input value={b} onChange={e => { const n = [...bullets]; n[i] = e.target.value; onChange({ ...data, solutionBullets: n }); }} className="flex-1 h-8 text-sm" />
                <button onClick={() => onChange({ ...data, solutionBullets: bullets.filter((_, idx) => idx !== i) })} className="text-red-400 hover:text-red-600"><Trash2 size={13} /></button>
              </div>
            ))}
            <button onClick={() => onChange({ ...data, solutionBullets: [...bullets, ""] })} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-1.5 w-full justify-center hover:border-slate-500 transition-colors">
              <Plus size={12} /> Add Bullet
            </button>
          </div>
        </LpField>
        <LpField label="Footer Note"><Input value={data.solutionFooter || ""} onChange={e => onChange({ ...data, solutionFooter: e.target.value })} placeholder="Setup in under 24 hours" /></LpField>
      </div>
    </div>
  );
}

// ─── Features Editor ─────────────────────────────────────────────────────────

function LpItemsEditor({ items, onChange }: { items: any[]; onChange: (v: any[]) => void }) {
  const updateItem = (i: number, patch: any) => onChange(items.map((it, idx) => idx === i ? { ...it, ...patch } : it));
  const removeItem = (i: number) => onChange(items.filter((_, idx) => idx !== i));
  const addItem = () => onChange([...items, { label: "New Feature", desc: "", color: "#6366f1" }]);
  return (
    <div className="space-y-3">
      {items.map((item, i) => (
        <div key={i} className="border border-slate-200 rounded-xl p-3 space-y-2 bg-slate-50/50">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">{item.label || `Item ${i + 1}`}</span>
            <button onClick={() => { if (confirm(`Remove "${item.label}"?`)) removeItem(i); }} className="text-red-400 hover:text-red-600"><Trash2 size={13} /></button>
          </div>
          <div className="grid grid-cols-2 gap-2">
            <LpField label="Label"><Input value={item.label || ""} onChange={e => updateItem(i, { label: e.target.value })} className="h-8 text-sm" /></LpField>
            <LpField label="Accent Color">
              <div className="flex items-center gap-2">
                <input type="color" value={item.color || "#6366f1"} onChange={e => updateItem(i, { color: e.target.value })} className="h-8 w-12 rounded cursor-pointer border border-slate-200" />
                <span className="text-xs text-slate-400">{item.color || "#6366f1"}</span>
              </div>
            </LpField>
          </div>
          <LpField label="Description"><Textarea value={item.desc || ""} onChange={e => updateItem(i, { desc: e.target.value })} rows={2} className="text-sm" /></LpField>
        </div>
      ))}
      <button onClick={addItem} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors">
        <Plus size={12} /> Add Item
      </button>
    </div>
  );
}

function LpFeaturesEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3">
        <LpField label="Badge Text"><Input value={data.badge || ""} onChange={e => onChange({ ...data, badge: e.target.value })} /></LpField>
        <LpField label="Section Title"><Input value={data.title || ""} onChange={e => onChange({ ...data, title: e.target.value })} /></LpField>
        <LpField label="Section Subtitle"><Textarea value={data.subtitle || ""} onChange={e => onChange({ ...data, subtitle: e.target.value })} rows={2} /></LpField>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Feature Cards</p>
        <LpItemsEditor items={data.items || []} onChange={items => onChange({ ...data, items })} />
      </div>
    </div>
  );
}

function LpAiFeaturesEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  return (
    <div className="space-y-5">
      <div className="grid gap-3">
        <LpField label="Badge Text"><Input value={data.badge || ""} onChange={e => onChange({ ...data, badge: e.target.value })} /></LpField>
        <LpField label="Section Title"><Input value={data.title || ""} onChange={e => onChange({ ...data, title: e.target.value })} /></LpField>
        <LpField label="Section Subtitle"><Textarea value={data.subtitle || ""} onChange={e => onChange({ ...data, subtitle: e.target.value })} rows={2} /></LpField>
      </div>
      <div className="space-y-2">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">AI Feature Cards</p>
        <LpItemsEditor items={data.items || []} onChange={items => onChange({ ...data, items })} />
      </div>
    </div>
  );
}

function LpPortalCardEditor({ portal, onChange, onRemove, index }: { portal: any; onChange: (p: any) => void; onRemove: () => void; index: number }) {
  return (
    <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-slate-600 uppercase tracking-wide">Portal {index + 1}</span>
        <button onClick={() => { if (confirm(`Remove "${portal.title}"?`)) onRemove(); }} className="text-red-400 hover:text-red-600"><Trash2 size={13} /></button>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <LpField label="Portal Title"><Input value={portal.title || ""} onChange={e => onChange({ ...portal, title: e.target.value })} className="h-8 text-sm" /></LpField>
        <LpField label="CTA Link Text"><Input value={portal.ctaText || ""} onChange={e => onChange({ ...portal, ctaText: e.target.value })} className="h-8 text-sm" /></LpField>
      </div>
      <LpField label="Tagline"><Input value={portal.tagline || ""} onChange={e => onChange({ ...portal, tagline: e.target.value })} className="h-8 text-sm" /></LpField>
      <div>
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide mb-2">Features List</p>
        <LpStringList items={portal.features || []} onChange={features => onChange({ ...portal, features })} />
      </div>
    </div>
  );
}

function LpPortalsEditor({ data, onChange }: { data: any; onChange: (d: any) => void }) {
  const portals: any[] = data.portals || [];
  const updatePortal = (i: number, p: any) => onChange({ ...data, portals: portals.map((x, idx) => idx === i ? p : x) });
  const removePortal = (i: number) => onChange({ ...data, portals: portals.filter((_, idx) => idx !== i) });
  const addPortal = () => onChange({ ...data, portals: [...portals, { title: "New Portal", tagline: "", ctaText: "Explore Portal", features: [] }] });
  return (
    <div className="space-y-5">
      <div className="grid gap-3">
        <LpField label="Badge Text"><Input value={data.badge || ""} onChange={e => onChange({ ...data, badge: e.target.value })} /></LpField>
        <LpField label="Section Headline"><Input value={data.headline || ""} onChange={e => onChange({ ...data, headline: e.target.value })} /></LpField>
        <LpField label="Section Subheadline"><Textarea value={data.subheadline || ""} onChange={e => onChange({ ...data, subheadline: e.target.value })} rows={2} /></LpField>
      </div>
      <div className="space-y-3">
        <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Portal Cards</p>
        {portals.map((portal, i) => (
          <LpPortalCardEditor key={i} portal={portal} index={i} onChange={p => updatePortal(i, p)} onRemove={() => removePortal(i)} />
        ))}
        <button onClick={addPortal} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors">
          <Plus size={12} /> Add Portal Card
        </button>
      </div>
    </div>
  );
}

function renderLpEditor(key: string, data: any, onChange: (d: any) => void) {
  if (key === "hero") return <LpHeroEditor data={data} onChange={onChange} />;
  if (key === "stats_banner") return <LpStatsBannerEditor data={data} onChange={onChange} />;
  if (key === "problem") return <LpProblemEditor data={data} onChange={onChange} />;
  if (key === "features") return <LpFeaturesEditor data={data} onChange={onChange} />;
  if (key === "ai_features") return <LpAiFeaturesEditor data={data} onChange={onChange} />;
  if (key === "pricing") return <LpPricingEditor data={data} onChange={onChange} />;
  if (key === "testimonials") return <LpTestimonialsEditor data={data} onChange={onChange} />;
  if (key === "role_portals") return <LpPortalsEditor data={data} onChange={onChange} />;
  if (key === "final_cta") return <LpFinalCtaEditor data={data} onChange={onChange} />;
  if (key === "navbar") return <LpNavbarEditor data={data} onChange={onChange} />;
  return null;
}

// ─── Contact Messages Inbox ───────────────────────────────────────────────────

interface ContactMessage {
  id: string;
  name: string;
  email: string;
  subject: string;
  department: string;
  message: string;
  status: "unread" | "read" | "archived";
  created_at: string;
}

const DEPT_LABELS: Record<string, string> = {
  sales: "Sales & Pricing", support: "Technical Support", demo: "Book a Demo",
  partner: "Partnership", billing: "Billing & Accounts", other: "Other",
};

function ContactMessagesPanel() {
  const { toast } = useToast();
  const [messages, setMessages] = useState<ContactMessage[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<"all" | "unread" | "read" | "archived">("all");
  const [selected, setSelected] = useState<ContactMessage | null>(null);
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const r = await fetch("/api/cms/contact-messages");
      if (!r.ok) throw new Error(await r.text());
      setMessages(await r.json());
    } catch (err) {
      toast({ title: "Failed to load messages", description: String(err), variant: "destructive" });
    }
    setLoading(false);
  }, []);

  useEffect(() => { load(); }, [load]);

  const filtered = messages.filter(m => filter === "all" || m.status === filter);
  const unreadCount = messages.filter(m => m.status === "unread").length;

  async function setStatus(id: string, status: "read" | "unread" | "archived") {
    setActionLoading(id + status);
    try {
      const r = await fetch(`/api/cms/contact-messages/${id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status }),
      });
      if (!r.ok) throw new Error(await r.text());
      setMessages(prev => prev.map(m => m.id === id ? { ...m, status } : m));
      if (selected?.id === id) setSelected(prev => prev ? { ...prev, status } : prev);
    } catch (err) {
      toast({ title: "Failed to update", description: String(err), variant: "destructive" });
    }
    setActionLoading(null);
  }

  async function deleteMsg(id: string) {
    if (!confirm("Delete this message permanently?")) return;
    setActionLoading(id + "delete");
    try {
      const r = await fetch(`/api/cms/contact-messages/${id}`, { method: "DELETE" });
      if (!r.ok) throw new Error(await r.text());
      setMessages(prev => prev.filter(m => m.id !== id));
      if (selected?.id === id) setSelected(null);
      toast({ title: "Message deleted" });
    } catch (err) {
      toast({ title: "Failed to delete", description: String(err), variant: "destructive" });
    }
    setActionLoading(null);
  }

  function openMessage(msg: ContactMessage) {
    setSelected(msg);
    if (msg.status === "unread") setStatus(msg.id, "read");
  }

  return (
    <div className="max-w-5xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">Contact Messages</h2>
          <p className="text-sm text-gray-500 dark:text-gray-300 mt-0.5">
            Messages submitted via the website contact form.
            {unreadCount > 0 && <span className="ml-2 font-semibold text-blue-600">{unreadCount} unread</span>}
          </p>
        </div>
        <Button variant="outline" size="sm" onClick={load} className="gap-1.5">
          <RefreshCw size={13} /> Refresh
        </Button>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-1 mb-4 border-b dark:border-gray-700">
        {(["all", "unread", "read", "archived"] as const).map(f => (
          <button key={f} onClick={() => setFilter(f)}
            className={`px-3 py-2 text-sm font-medium capitalize border-b-2 transition-colors ${
              filter === f ? "border-blue-600 text-blue-600" : "border-transparent text-gray-500 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300"
            }`}>
            {f} {f === "unread" && unreadCount > 0 && (
              <span className="ml-1 bg-blue-100 text-blue-700 text-xs font-bold px-1.5 py-0.5 rounded-full">{unreadCount}</span>
            )}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-16 w-full rounded-lg" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-16 text-gray-400 dark:text-gray-300">
          <Mail size={36} className="mx-auto mb-3 opacity-30" />
          <p className="font-medium">No messages{filter !== "all" ? ` in "${filter}"` : ""}</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
          {/* Message list */}
          <div className="lg:col-span-2 space-y-1.5">
            {filtered.map(msg => (
              <button key={msg.id} onClick={() => openMessage(msg)}
                className={`w-full text-left rounded-xl border px-4 py-3 transition-all hover:border-blue-200 hover:bg-blue-50/40 ${
                  selected?.id === msg.id ? "border-blue-400 bg-blue-50" : "border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800"
                } ${msg.status === "unread" ? "ring-2 ring-blue-100" : ""}`}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      {msg.status === "unread" && <span className="w-2 h-2 rounded-full bg-blue-500 shrink-0" />}
                      <span className="font-semibold text-sm text-gray-900 dark:text-white truncate">{msg.name}</span>
                    </div>
                    <p className="text-xs text-gray-500 dark:text-gray-300 truncate">{msg.email}</p>
                    <p className="text-xs text-gray-600 dark:text-gray-300 truncate mt-0.5">{msg.subject || "(no subject)"}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="text-[10px] text-gray-400 dark:text-gray-300">{new Date(msg.created_at).toLocaleDateString()}</span>
                    <div className="mt-1">
                      <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full ${
                        msg.status === "unread" ? "bg-blue-100 text-blue-700" :
                        msg.status === "archived" ? "bg-gray-100 dark:bg-gray-700 text-gray-500 dark:text-gray-300" : "bg-green-100 text-green-700"
                      }`}>{msg.status}</span>
                    </div>
                  </div>
                </div>
              </button>
            ))}
          </div>

          {/* Message detail */}
          <div className="lg:col-span-3">
            {selected ? (
              <div className="rounded-xl border border-gray-200 dark:border-gray-700 bg-white dark:bg-gray-800 p-5 h-full">
                <div className="flex items-start justify-between gap-3 mb-4">
                  <div>
                    <h3 className="font-bold text-gray-900 dark:text-white">{selected.name}</h3>
                    <a href={`mailto:${selected.email}`} className="text-sm text-blue-600 hover:underline">{selected.email}</a>
                  </div>
                  <div className="flex gap-1.5 shrink-0">
                    {selected.status !== "unread" && (
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1"
                        disabled={!!actionLoading}
                        onClick={() => setStatus(selected.id, "unread")}>
                        Mark Unread
                      </Button>
                    )}
                    {selected.status !== "archived" && (
                      <Button size="sm" variant="outline" className="h-7 text-xs gap-1"
                        disabled={!!actionLoading}
                        onClick={() => setStatus(selected.id, "archived")}>
                        <Archive size={11} /> Archive
                      </Button>
                    )}
                    <Button size="sm" variant="outline" className="h-7 text-xs gap-1 text-red-600 border-red-200 hover:bg-red-50"
                      disabled={!!actionLoading}
                      onClick={() => deleteMsg(selected.id)}>
                      <Trash2 size={11} /> Delete
                    </Button>
                  </div>
                </div>
                <div className="flex flex-wrap gap-2 mb-4">
                  <span className="text-xs bg-gray-100 dark:bg-gray-700 text-gray-600 dark:text-gray-300 px-2 py-1 rounded-full">
                    {DEPT_LABELS[selected.department] ?? selected.department}
                  </span>
                  {selected.subject && (
                    <span className="text-xs bg-indigo-50 text-indigo-700 px-2 py-1 rounded-full">{selected.subject}</span>
                  )}
                  <span className="text-xs text-gray-400 dark:text-gray-300 px-2 py-1">{new Date(selected.created_at).toLocaleString()}</span>
                </div>
                <div className="bg-gray-50 dark:bg-gray-700/50 rounded-lg p-4 text-sm text-gray-700 dark:text-gray-300 leading-relaxed whitespace-pre-wrap border">
                  {selected.message}
                </div>
                <div className="mt-4">
                  <a href={`mailto:${selected.email}?subject=Re: ${encodeURIComponent(selected.subject || "Your enquiry")}`}
                    className="inline-flex items-center gap-1.5 text-sm font-medium text-white bg-blue-600 hover:bg-blue-700 px-3 py-1.5 rounded-lg transition-colors">
                    <Mail size={13} /> Reply via Email
                  </a>
                </div>
              </div>
            ) : (
              <div className="rounded-xl border border-dashed border-gray-200 dark:border-gray-700 h-full flex items-center justify-center text-gray-400 dark:text-gray-300 text-sm py-20">
                Select a message to view it
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

// ─── CMS Dashboard ───────────────────────────────────────────────────────────

const CMS_CARDS = [
  {
    id: "landing_page" as SidebarSection,
    title: "Home Page",
    description: "Complete CMS for website home page management.",
    icon: Home,
    iconBg: "bg-indigo-50",
    iconColor: "text-indigo-600",
    accentColor: "border-indigo-200 hover:border-indigo-400",
    features: [
      "Hero Images & Slideshow",
      "Hero Text & CTA Buttons",
      "Statistics Section",
      "Featured Categories",
      "Testimonials",
      "FAQ Section",
    ],
  },
  {
    id: "branding" as SidebarSection,
    title: "Header, Footer & Branding",
    description: "Logo, favicon, navigation links, and footer content.",
    icon: GalleryHorizontalEnd,
    iconBg: "bg-amber-50",
    iconColor: "text-amber-600",
    accentColor: "border-amber-200 hover:border-amber-400",
    features: [
      "Logo Image & Fallback Text",
      "Favicon & Browser Tab Title",
      "Navigation Links (with reorder)",
      "Header CTA Button",
      "Footer Tagline & Contact Info",
      "Social Links & Footer Groups",
    ],
  },
  {
    id: "pages" as SidebarSection,
    title: "Page Builder",
    description: "Create and manage static pages without coding.",
    icon: Layers,
    iconBg: "bg-purple-50",
    iconColor: "text-purple-600",
    accentColor: "border-purple-200 hover:border-purple-400",
    features: [
      "About Us",
      "Contact Us",
      "Privacy Policy",
      "Terms & Conditions",
      "Careers",
      "Drag-and-drop blocks",
    ],
  },
  {
    id: "content" as SidebarSection,
    title: "Blog Management",
    description: "Create and manage blog posts with SEO support.",
    icon: BookOpen,
    iconBg: "bg-rose-50",
    iconColor: "text-rose-600",
    accentColor: "border-rose-200 hover:border-rose-400",
    features: [
      "Create & Edit Posts",
      "Upload Featured Images",
      "Category Management",
      "Tags & SEO Fields",
      "Draft / Publish Workflow",
      "Google Preview",
    ],
  },
] as const;

function CMSDashboard({ onNavigate }: { onNavigate: (s: SidebarSection) => void }) {
  return (
    <div className="px-8 py-8 max-w-6xl">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-gray-900 dark:text-white">Content Management</h1>
        <p className="text-gray-500 dark:text-gray-300 mt-1 text-sm">
          Manage your website content, pages, and blog — no coding required.
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        {CMS_CARDS.map((card) => {
          const Icon = card.icon;
          return (
            <button
              key={card.id}
              onClick={() => onNavigate(card.id)}
              className={`text-left bg-white dark:bg-gray-800 rounded-xl border-2 p-5 shadow-sm transition-all duration-150 hover:shadow-md ${card.accentColor} focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-300`}
            >
              <div className={`w-10 h-10 rounded-lg flex items-center justify-center mb-4 ${card.iconBg}`}>
                <Icon size={20} className={card.iconColor} />
              </div>
              <h2 className="font-semibold text-gray-900 dark:text-white text-base mb-1">{card.title}</h2>
              <p className="text-gray-500 dark:text-gray-300 text-xs leading-relaxed mb-4">{card.description}</p>
              <ul className="space-y-1.5">
                {card.features.map((f) => (
                  <li key={f} className="flex items-center gap-2 text-xs text-gray-600 dark:text-gray-300">
                    <span className="w-1.5 h-1.5 rounded-full bg-gray-400 shrink-0" />
                    {f}
                  </li>
                ))}
              </ul>
            </button>
          );
        })}
      </div>
    </div>
  );
}

// ─── Branding Panel ───────────────────────────────────────────────────────────

const BRANDING_DEFAULTS = {
  logoUrl: "",
  logoFallback: "EdvixPro",
  faviconUrl: "",
  siteTitle: "EdvixPro — AI-Powered School ERP",
  navLinks: [
    { label: "Features", url: "#features" },
    { label: "Pricing", url: "#pricing" },
    { label: "Contact", url: "#contact" },
  ],
  headerCtaText: "Get Started Free",
  headerCtaUrl: "#",
  footerTagline: "Empowering schools with technology.",
  footerEmail: "hello@edvixpro.com",
  footerPhone: "+92 300 0000000",
  footerAddress: "Lahore, Pakistan",
  footerFeaturesLinks: [
    { label: "Student Management", url: "#features" },
    { label: "Fee & Accounting", url: "#features" },
    { label: "HR & Payroll", url: "#features" },
    { label: "Examination System", url: "#features" },
    { label: "AI Integration", url: "#features" },
    { label: "Affiliate Marketing", url: "#features" },
  ],
  footerCompanyLinks: [
    { label: "About EdvixPro", url: "/about" },
    { label: "Careers", url: "/careers" },
    { label: "Press Kit", url: "#" },
    { label: "Partners", url: "/partner" },
    { label: "Affiliate Program", url: "/partner" },
    { label: "Blog & Updates", url: "/blog" },
  ],
  socialFacebook: "",
  socialTwitter: "",
  socialInstagram: "",
  socialLinkedin: "",
  socialYoutube: "",
};

/* ── Image Upload Field ─────────────────────────────────────────────────── */
function ImageUploadField({
  label, value, onChange, accept = "image/*", hint,
}: {
  label: string; value: string; onChange: (url: string) => void;
  accept?: string; hint?: string;
}) {
  const { toast } = useToast();
  const inputRef = useRef<HTMLInputElement>(null);
  const [uploading, setUploading] = useState(false);

  const handleFile = async (file: File) => {
    if (!file) return;
    setUploading(true);
    try {
      const urlRes = await fetch("/api/storage/uploads/request-url", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ name: file.name, size: file.size, contentType: file.type }),
      });
      if (!urlRes.ok) throw new Error("Failed to get upload URL");
      const { uploadURL, objectPath } = await urlRes.json();
      const uploadRes = await fetch(uploadURL, {
        method: "PUT", body: file, headers: { "Content-Type": file.type },
      });
      if (!uploadRes.ok) throw new Error("Upload failed");
      onChange(`/api/storage${objectPath}`);
      toast({ title: `${label} uploaded`, description: "File saved successfully." });
    } catch (err: any) {
      toast({ title: "Upload failed", description: err.message, variant: "destructive" });
    } finally {
      setUploading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <Label className="text-xs font-medium text-slate-600">{label}</Label>
      {/* Preview */}
      {value && (
        <div className="relative w-fit">
          <img src={value} alt={label} className="h-10 max-w-[120px] object-contain rounded border border-slate-200 bg-white dark:bg-gray-800 p-1" />
          <button type="button" onClick={() => onChange("")}
            className="absolute -top-1.5 -right-1.5 w-4 h-4 bg-red-500 text-white rounded-full flex items-center justify-center hover:bg-red-600 transition-colors text-[10px]">
            <X size={9} />
          </button>
        </div>
      )}
      <div className="flex gap-2">
        <Input
          value={value} onChange={e => onChange(e.target.value)}
          placeholder="https://... or upload →"
          className="h-8 text-xs flex-1"
        />
        <button type="button" onClick={() => inputRef.current?.click()} disabled={uploading}
          className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold rounded-lg border border-slate-300 bg-white dark:bg-gray-800 hover:bg-slate-50 text-slate-600 transition-colors disabled:opacity-50 shrink-0">
          {uploading ? <RefreshCw size={11} className="animate-spin" /> : <Upload size={11} />}
          {uploading ? "Uploading…" : "Upload"}
        </button>
      </div>
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
      <input ref={inputRef} type="file" accept={accept} className="hidden"
        onChange={e => { const f = e.target.files?.[0]; if (f) handleFile(f); e.target.value = ""; }} />
    </div>
  );
}

function BrandingPanel({ onBack }: { onBack: () => void }) {
  const { toast } = useToast();
  const [data, setData] = useState<any>({ ...BRANDING_DEFAULTS });
  const [dirty, setDirty] = useState(false);
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/cms/page-settings")
      .then(r => r.ok ? r.json() : {})
      .then(s => { if (s.branding) setData({ ...BRANDING_DEFAULTS, ...s.branding }); setDirty(false); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const update = (patch: any) => { setData((prev: any) => ({ ...prev, ...patch })); setDirty(true); };

  const handleSave = async () => {
    setSaving(true);
    try {
      const res = await fetch("/api/cms/page-settings/branding", {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data),
      });
      if (!res.ok) throw new Error();
      setDirty(false);
      toast({ title: "Branding saved", description: "Changes are live on the landing page." });
    } catch { toast({ title: "Save failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleReset = async () => {
    if (!confirm("Reset branding to defaults?")) return;
    setSaving(true);
    try {
      await fetch("/api/cms/page-settings/branding", { method: "DELETE" });
      setData({ ...BRANDING_DEFAULTS }); setDirty(false);
      toast({ title: "Reset to defaults" });
    } catch { toast({ title: "Reset failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const updateNavLink = (i: number, patch: any) =>
    update({ navLinks: data.navLinks.map((l: any, idx: number) => idx === i ? { ...l, ...patch } : l) });
  const removeNavLink = (i: number) => update({ navLinks: data.navLinks.filter((_: any, idx: number) => idx !== i) });
  const addNavLink = () => update({ navLinks: [...(data.navLinks || []), { label: "Link", url: "#" }] });
  const moveNavLink = (i: number, dir: -1 | 1) => {
    const j = i + dir;
    if (j < 0 || j >= (data.navLinks?.length ?? 0)) return;
    const next = [...data.navLinks];
    [next[i], next[j]] = [next[j], next[i]];
    update({ navLinks: next });
  };

  return (
    <div className="flex gap-0 -mx-6 -my-5 h-[calc(100vh-80px)] overflow-y-auto">
      <div className="flex-1 min-w-0 overflow-y-auto">
        <div className="max-w-2xl mx-auto px-6 py-5 space-y-5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button onClick={onBack} className="text-gray-400 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300 transition-colors">
                <ChevronLeft size={18} />
              </button>
              <div>
                <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Header, Footer & Branding</h2>
                <p className="text-sm text-muted-foreground">Logo, favicon, navigation links, and footer content.</p>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <button onClick={handleReset} disabled={saving}
                className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg px-3 py-1.5 hover:border-slate-400 transition-colors">
                <RotateCcw size={12} /> Reset
              </button>
              <button onClick={handleSave} disabled={saving || !dirty}
                className={`flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-1.5 transition-colors ${dirty ? "bg-[#1e3a5f] text-white hover:bg-[#0f2340]" : "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-300 cursor-not-allowed"}`}>
                <Save size={12} /> {dirty ? "Save Changes" : "Saved"}
              </button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-20">
              <RefreshCw size={22} className="animate-spin text-gray-300" />
            </div>
          ) : (
            <>
              {/* Logo & Favicon */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-4 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Logo & Favicon</p>
                <div className="grid grid-cols-2 gap-4">
                  <ImageUploadField
                    label="Site Logo"
                    value={data.logoUrl || ""}
                    onChange={v => update({ logoUrl: v })}
                    accept="image/png,image/svg+xml,image/jpeg,image/webp"
                    hint="PNG, SVG or WebP recommended"
                  />
                  <LpField label="Logo Fallback Text">
                    <Input value={data.logoFallback || ""} onChange={e => update({ logoFallback: e.target.value })} placeholder="EdvixPro" className="h-8 text-xs" />
                  </LpField>
                  <ImageUploadField
                    label="Favicon"
                    value={data.faviconUrl || ""}
                    onChange={v => update({ faviconUrl: v })}
                    accept="image/x-icon,image/png,image/svg+xml"
                    hint=".ico or 32×32 PNG recommended"
                  />
                  <LpField label="Browser Tab Title">
                    <Input value={data.siteTitle || ""} onChange={e => update({ siteTitle: e.target.value })} placeholder="EdvixPro" className="h-8 text-xs" />
                  </LpField>
                </div>
              </div>

              {/* Navigation Links */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Navigation Links</p>
                {(data.navLinks || []).map((link: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <div className="flex flex-col gap-0.5">
                      <button onClick={() => moveNavLink(i, -1)} disabled={i === 0} className="text-gray-400 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300 disabled:opacity-30"><ChevronUp size={12} /></button>
                      <button onClick={() => moveNavLink(i, 1)} disabled={i === (data.navLinks?.length ?? 0) - 1} className="text-gray-400 dark:text-gray-300 hover:text-gray-700 dark:text-gray-300 disabled:opacity-30"><ChevronDown size={12} /></button>
                    </div>
                    <Input value={link.label} onChange={e => updateNavLink(i, { label: e.target.value })} className="h-8 text-sm w-32" placeholder="Label" />
                    <Input value={link.url} onChange={e => updateNavLink(i, { url: e.target.value })} className="h-8 text-sm flex-1" placeholder="URL or #section" />
                    <button onClick={() => removeNavLink(i)} className="text-red-400 hover:text-red-600 shrink-0"><Trash2 size={13} /></button>
                  </div>
                ))}
                <button onClick={addNavLink} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors">
                  <Plus size={12} /> Add Link
                </button>
              </div>

              {/* Header CTA */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Header CTA Button</p>
                <div className="grid grid-cols-2 gap-3">
                  <LpField label="Button Text"><Input value={data.headerCtaText || ""} onChange={e => update({ headerCtaText: e.target.value })} /></LpField>
                  <LpField label="Button URL"><Input value={data.headerCtaUrl || ""} onChange={e => update({ headerCtaUrl: e.target.value })} /></LpField>
                </div>
              </div>

              {/* Footer */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Footer Info</p>
                <LpField label="Tagline"><Input value={data.footerTagline || ""} onChange={e => update({ footerTagline: e.target.value })} /></LpField>
                <div className="grid grid-cols-2 gap-3">
                  <LpField label="Email"><Input value={data.footerEmail || ""} onChange={e => update({ footerEmail: e.target.value })} type="email" /></LpField>
                  <LpField label="Phone"><Input value={data.footerPhone || ""} onChange={e => update({ footerPhone: e.target.value })} /></LpField>
                </div>
                <LpField label="Address"><Input value={data.footerAddress || ""} onChange={e => update({ footerAddress: e.target.value })} /></LpField>
                <LpField label="Partners / Affiliates Email"><Input value={data.partnersEmail || ""} onChange={e => update({ partnersEmail: e.target.value })} type="email" placeholder="partners@edvixpro.com" /></LpField>
              </div>

              {/* Business Hours */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Business Hours (Contact Page)</p>
                {(data.businessHours || []).map((row: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input value={row.day || ""} onChange={e => update({ businessHours: (data.businessHours || []).map((r: any, idx: number) => idx === i ? { ...r, day: e.target.value } : r) })} className="h-8 text-sm flex-1" placeholder="e.g. Monday – Friday" />
                    <Input value={row.time || ""} onChange={e => update({ businessHours: (data.businessHours || []).map((r: any, idx: number) => idx === i ? { ...r, time: e.target.value } : r) })} className="h-8 text-sm flex-1" placeholder="e.g. 9:00 AM – 6:00 PM (PKT)" />
                    <button onClick={() => update({ businessHours: (data.businessHours || []).filter((_: any, idx: number) => idx !== i) })} className="text-red-400 hover:text-red-600 shrink-0"><Trash2 size={13} /></button>
                  </div>
                ))}
                <button onClick={() => update({ businessHours: [...(data.businessHours || []), { day: "", time: "" }] })} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors">
                  <Plus size={12} /> Add Row
                </button>
              </div>

              {/* Footer — Features Column */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Footer "Features" Column Links</p>
                {(data.footerFeaturesLinks || []).map((link: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input value={link.label} onChange={e => update({ footerFeaturesLinks: (data.footerFeaturesLinks || []).map((l: any, idx: number) => idx === i ? { ...l, label: e.target.value } : l) })} className="h-8 text-sm w-36" placeholder="Label" />
                    <Input value={link.url} onChange={e => update({ footerFeaturesLinks: (data.footerFeaturesLinks || []).map((l: any, idx: number) => idx === i ? { ...l, url: e.target.value } : l) })} className="h-8 text-sm flex-1" placeholder="URL or #section" />
                    <button onClick={() => update({ footerFeaturesLinks: (data.footerFeaturesLinks || []).filter((_: any, idx: number) => idx !== i) })} className="text-red-400 hover:text-red-600 shrink-0"><Trash2 size={13} /></button>
                  </div>
                ))}
                <button onClick={() => update({ footerFeaturesLinks: [...(data.footerFeaturesLinks || []), { label: "New Link", url: "#" }] })} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors">
                  <Plus size={12} /> Add Link
                </button>
              </div>

              {/* Footer — Company Column */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Footer "Company" Column Links</p>
                {(data.footerCompanyLinks || []).map((link: any, i: number) => (
                  <div key={i} className="flex items-center gap-2">
                    <Input value={link.label} onChange={e => update({ footerCompanyLinks: (data.footerCompanyLinks || []).map((l: any, idx: number) => idx === i ? { ...l, label: e.target.value } : l) })} className="h-8 text-sm w-36" placeholder="Label" />
                    <Input value={link.url} onChange={e => update({ footerCompanyLinks: (data.footerCompanyLinks || []).map((l: any, idx: number) => idx === i ? { ...l, url: e.target.value } : l) })} className="h-8 text-sm flex-1" placeholder="URL or #section" />
                    <button onClick={() => update({ footerCompanyLinks: (data.footerCompanyLinks || []).filter((_: any, idx: number) => idx !== i) })} className="text-red-400 hover:text-red-600 shrink-0"><Trash2 size={13} /></button>
                  </div>
                ))}
                <button onClick={() => update({ footerCompanyLinks: [...(data.footerCompanyLinks || []), { label: "New Link", url: "#" }] })} className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-dashed border-slate-300 rounded-lg px-3 py-2 w-full justify-center hover:border-slate-500 transition-colors">
                  <Plus size={12} /> Add Link
                </button>
              </div>

              {/* Social Links */}
              <div className="border border-slate-200 rounded-xl p-4 space-y-3 bg-slate-50/50">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide">Social Links</p>
                <div className="grid grid-cols-2 gap-3">
                  <LpField label="Facebook"><Input value={data.socialFacebook || ""} onChange={e => update({ socialFacebook: e.target.value })} placeholder="https://facebook.com/..." /></LpField>
                  <LpField label="Twitter / X"><Input value={data.socialTwitter || ""} onChange={e => update({ socialTwitter: e.target.value })} placeholder="https://x.com/..." /></LpField>
                  <LpField label="Instagram"><Input value={data.socialInstagram || ""} onChange={e => update({ socialInstagram: e.target.value })} placeholder="https://instagram.com/..." /></LpField>
                  <LpField label="LinkedIn"><Input value={data.socialLinkedin || ""} onChange={e => update({ socialLinkedin: e.target.value })} placeholder="https://linkedin.com/..." /></LpField>
                  <LpField label="YouTube"><Input value={data.socialYoutube || ""} onChange={e => update({ socialYoutube: e.target.value })} placeholder="https://youtube.com/..." /></LpField>
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}

// ─── Pages Panel ─────────────────────────────────────────────────────────────

const STATIC_PAGES = [
  { key: "page_about",   label: "About Us",              icon: User,      desc: "Company story and mission." },
  { key: "page_contact", label: "Contact Us",             icon: Mail,      desc: "Contact details and form." },
  { key: "page_privacy", label: "Privacy Policy",         icon: Shield,    desc: "Data and privacy disclosures." },
  { key: "page_terms",   label: "Terms & Conditions",     icon: FileText,  desc: "Usage terms and legal info." },
  { key: "page_careers", label: "Careers",                icon: Briefcase, desc: "Open positions and culture." },
  { key: "page_partner", label: "Partner With EdvixPro",  icon: Handshake, desc: "Partner program hero, CTA, and body copy." },
] as const;

const PAGE_DEFAULTS: Record<string, any> = {
  page_about: {
    title: "About Us",
    heroBadge: "About EdvixPro",
    heroHeadline: "Empowering Schools Through Smart Digital Management",
    heroSub: "A modern, cloud-based School ERP designed to simplify every aspect of school administration — from admissions to analytics — in one secure, easy-to-use platform.",
    stat1Value: "5,000+", stat1Label: "Schools Trusted",
    stat2Value: "1M+",    stat2Label: "Students Managed",
    stat3Value: "31+",    stat3Label: "Core Modules",
    stat4Value: "99.9%",  stat4Label: "Uptime SLA",
    whoHeadline: "Built for Schools, Built to Last",
    whoPara1: "EdvixPro is a modern, cloud-based School ERP & Management System designed to simplify every aspect of school administration. From admissions and attendance to examinations, fee management, HR, transport, communication, and analytics — everything in one secure platform.",
    whoPara2: "Built with schools in mind, EdvixPro helps educational institutions reduce paperwork, automate daily operations, improve communication, and make data-driven decisions.",
    whoPara3: "Whether you manage a single campus or a large multi-campus network, EdvixPro provides the flexibility and scalability to support your growth.",
    visionText: "To become one of the most trusted and innovative School ERP solutions, transforming educational institutions through intelligent technology, automation, and data-driven management.",
    mission1: "Simplify school administration through automation",
    mission2: "Reduce manual work and paperwork",
    mission3: "Improve communication between schools, teachers, parents, and students",
    mission4: "Provide secure, reliable, and scalable cloud solutions",
    mission5: "Help schools make informed decisions using real-time data",
    mission6: "Continuously innovate with AI-powered technologies",
    commitmentPara: "At EdvixPro, we are committed to delivering a reliable, secure, and continuously evolving platform that meets the changing needs of educational institutions. We believe technology should simplify school management, strengthen communication, and allow educators to focus on what matters most: delivering quality education.",
    commitmentPara2: "We provide continuous updates, dedicated support, and innovative solutions that help institutions grow with confidence.",
    ctaHeadline: "Ready to Transform Your School?",
    ctaSub: "Join 5,000+ schools already running smarter with EdvixPro. Start your free trial today.",
    metaTitle: "About Us | EdvixPro",
    metaDescription: "Learn about EdvixPro — the AI-powered School ERP trusted by thousands of schools.",
  },
  page_contact: {
    title: "Contact Us",
    body: "## Get in Touch\n\nWe'd love to hear from you. Reach out through any of the channels below.\n\n**Email:** hello@edvixpro.com\n\n**Phone:** +92 300 0000000\n\n**Address:** Lahore, Pakistan\n\n**Support Hours:** Mon–Fri, 9am–6pm PKT",
    metaTitle: "Contact Us | EdvixPro",
    metaDescription: "Contact the EdvixPro team for sales, support, or partnership inquiries.",
  },
  page_privacy: {
    title: "Privacy Policy",
    body: "## Privacy Policy\n\n*Last updated: January 2024*\n\n### Information We Collect\n\nWe collect information you provide when registering, using the platform, or contacting support.\n\n### How We Use It\n\nYour data is used solely to provide and improve our services.\n\n### Data Security\n\nWe use industry-standard encryption and access controls to protect your data.\n\n### Contact\n\nFor privacy concerns, email privacy@edvixpro.com.",
    metaTitle: "Privacy Policy | EdvixPro",
    metaDescription: "Read EdvixPro's privacy policy to understand how we handle your data.",
  },
  page_terms: {
    title: "Terms & Conditions",
    body: "## Terms & Conditions\n\n*Last updated: January 2024*\n\n### Acceptance\n\nBy using EdvixPro, you agree to these terms.\n\n### Use of Service\n\nEdvixPro is provided for lawful school management purposes only.\n\n### Payment & Refunds\n\nSubscriptions are billed monthly or annually. Refunds are handled per our refund policy.\n\n### Termination\n\nWe reserve the right to suspend accounts that violate these terms.\n\n### Changes\n\nWe may update these terms with 30 days notice.",
    metaTitle: "Terms & Conditions | EdvixPro",
    metaDescription: "EdvixPro terms and conditions governing use of our platform.",
  },
  page_careers: {
    title: "Careers",
    body: "## Join Our Team\n\nWe're building the future of school management technology.\n\n### Why EdvixPro?\n\n- Impactful work — your code reaches millions of students\n- Remote-friendly culture\n- Competitive compensation\n- Fast-growing startup\n\n### Open Positions\n\n- Full-Stack Engineer (React + Node.js)\n- Product Designer\n- Customer Success Manager\n- Sales Representative\n\nSend your CV to careers@edvixpro.com",
    metaTitle: "Careers | EdvixPro",
    metaDescription: "Join the EdvixPro team and help transform education with technology.",
  },
  page_partner: {
    title: "Partner With EdvixPro",
    heroBadge: "EdvixPro Affiliate Program",
    heroTitle: "Partner With EdvixPro",
    heroSubtitle: "Earn a recurring monthly commission for every school you bring on board. Join Pakistan's fastest-growing school ERP affiliate network.",
    heroCta: "Create Your Affiliate Account",
    body: `# Become an EdvixPro Affiliate\n\n## Partner With EdvixPro & Earn Recurring Monthly Commissions\n\nJoin the EdvixPro Affiliate Program and help schools transform their operations with a modern School Management System while earning a recurring monthly income.\n\nWhether you're an educational consultant, software reseller, freelancer, digital marketer, school administrator, or business partner, our affiliate program gives you the opportunity to generate revenue by referring schools to EdvixPro.\n\n---\n\n## Why Join the EdvixPro Affiliate Program?\n\n### Earn 10% Monthly Recurring Commission\n\nReceive a 10% commission every month for as long as your referred school remains an active EdvixPro subscriber.\n\n### Unlimited Earning Potential\n\nThere is no limit to the number of schools you can refer. The more schools you onboard, the more you earn.\n\n### Dedicated Affiliate Dashboard\n\nTrack your referrals, subscriptions, commissions, payouts, and performance in real-time through your affiliate portal.\n\n### Marketing & Sales Resources\n\nGet access to brochures, presentations, videos, product information, and promotional materials to help you close more deals.\n\n### Reliable Monthly Payouts\n\nCommissions are calculated automatically and paid on a regular schedule with complete transparency.\n\n---\n\n## How It Works\n\n### Step 1: Register\n\nCreate your affiliate account and get approved.\n\n### Step 2: Refer Schools\n\nShare EdvixPro with schools, academies, colleges, and educational institutions.\n\n### Step 3: School Subscribes\n\nWhen your referral becomes a paying customer, the school is linked to your affiliate account.\n\n### Step 4: Earn Monthly Commission\n\nReceive 10% recurring commission on every active subscription payment.\n\n---\n\n## Who Can Become an Affiliate?\n\n* Educational Consultants\n* School Marketing Agencies\n* IT Service Providers\n* Freelancers\n* Digital Marketers\n* School Administrators\n* Training Institutes\n* Business Development Professionals\n* Software Resellers\n* Anyone with connections in the education sector\n\n---\n\n## Affiliate Benefits\n\n✓ 10% Recurring Monthly Commission\n\n✓ Real-Time Tracking Dashboard\n\n✓ Referral Management\n\n✓ Commission Reports\n\n✓ Performance Analytics\n\n✓ Marketing Resources\n\n✓ Dedicated Support Team\n\n✓ Fast & Secure Payouts\n\n---\n\n## Why Schools Choose EdvixPro\n\nEdvixPro is a complete School Management Platform designed to simplify school operations through powerful modules including:\n\n* Student Management\n* Front Desk Management\n* Attendance System\n* Fee Management\n* Examination Management\n* Curriculum Planning\n* Timetable & Date Sheet\n* HR & Payroll\n* Accounting\n* Parent Teacher Communication\n* Performance Analytics\n* Activity Calendar\n* Circulars & Announcements\n* AI-Powered Features\n* Mobile Applications\n* Multi-Campus Management\n\nBy referring EdvixPro, you're offering schools a modern solution that saves time, improves efficiency, and enhances communication.\n\n---\n\n## Start Earning Today\n\nJoin hundreds of professionals helping schools digitize their operations with EdvixPro.\n\nBecome an Affiliate today and build a recurring income stream while contributing to the future of education.\n\n### Ready to Get Started?\n\n**Create Your Affiliate Account Now** and start earning 10% recurring commission on every successful referral.`,
    metaTitle: "Partner With EdvixPro | Affiliate Program",
    metaDescription: "Join the EdvixPro affiliate program and earn 10% recurring monthly commissions for every school you refer.",
  },
};

function PagesPanel({ onBack }: { onBack: () => void }) {
  const { toast } = useToast();
  const [activePage, setActivePage] = useState<string>("page_about");
  const [settings, setSettings] = useState<Record<string, any>>({ ...PAGE_DEFAULTS });
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/cms/page-settings")
      .then(r => r.ok ? r.json() : {})
      .then(data => {
        setSettings(prev => {
          const next = { ...prev };
          for (const p of STATIC_PAGES) {
            if (data[p.key]) next[p.key] = { ...PAGE_DEFAULTS[p.key], ...data[p.key] };
          }
          return next;
        });
        setDirty(new Set());
      })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleChange = (key: string, patch: any) => {
    setSettings(prev => ({ ...prev, [key]: { ...prev[key], ...patch } }));
    setDirty(prev => new Set(prev).add(key));
  };

  const handleSave = async (key: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/cms/page-settings/${key}`, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(settings[key]),
      });
      if (!res.ok) throw new Error();
      setDirty(prev => { const n = new Set(prev); n.delete(key); return n; });
      toast({ title: "Page saved" });
    } catch { toast({ title: "Save failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const handleReset = async (key: string) => {
    if (!confirm("Reset this page to defaults?")) return;
    setSaving(true);
    try {
      await fetch(`/api/cms/page-settings/${key}`, { method: "DELETE" });
      setSettings(prev => ({ ...prev, [key]: { ...PAGE_DEFAULTS[key] } }));
      setDirty(prev => { const n = new Set(prev); n.delete(key); return n; });
      toast({ title: "Reset to defaults" });
    } catch { toast({ title: "Reset failed", variant: "destructive" }); }
    finally { setSaving(false); }
  };

  const activeMeta = STATIC_PAGES.find(p => p.key === activePage)!;
  const pageData = settings[activePage] || PAGE_DEFAULTS[activePage];

  return (
    <div className="flex gap-0 -mx-6 -my-5 h-[calc(100vh-80px)]">
      {/* Left nav */}
      <div className="w-52 shrink-0 border-r bg-gray-50 dark:bg-gray-700/50/50 flex flex-col py-3 space-y-0.5">
        <button onClick={onBack} className="flex items-center gap-2 px-3 py-1.5 mb-1.5 text-xs text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:text-white transition-colors">
          <ChevronLeft size={13} /> Back to CMS
        </button>
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide px-3 pb-2">Pages</p>
        {STATIC_PAGES.map(({ key, label, icon: Icon }) => {
          const isActive = activePage === key;
          const isDirty = dirty.has(key);
          return (
            <button key={key} onClick={() => setActivePage(key)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full text-left mx-1 ${isActive ? "bg-[#1e3a5f] text-white shadow-sm" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700 hover:text-gray-900 dark:text-white"}`}
            >
              <Icon size={14} className="shrink-0" />
              <span className="flex-1">{label}</span>
              {isDirty && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? "bg-amber-300" : "bg-amber-400"}`} />}
              {isActive && !isDirty && <ChevronRight size={12} className="ml-auto opacity-60" />}
            </button>
          );
        })}
      </div>

      {/* Editor */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw size={22} className="animate-spin text-gray-300" />
          </div>
        ) : (
          <div className="max-w-2xl mx-auto px-6 py-5 space-y-5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900">{activeMeta.label}</h3>
                <p className="text-xs text-slate-400">{activeMeta.desc}</p>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleReset(activePage)} disabled={saving}
                  className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg px-3 py-1.5 hover:border-slate-400 transition-colors">
                  <RotateCcw size={12} /> Reset
                </button>
                <button onClick={() => handleSave(activePage)} disabled={saving || !dirty.has(activePage)}
                  className={`flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-1.5 transition-colors ${dirty.has(activePage) ? "bg-[#1e3a5f] text-white hover:bg-[#0f2340]" : "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-300 cursor-not-allowed"}`}>
                  <Save size={12} /> {dirty.has(activePage) ? "Save Page" : "Saved"}
                </button>
              </div>
            </div>

            {dirty.has(activePage) && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs">
                <AlertCircle size={13} /> Unsaved changes
              </div>
            )}

            <div className="space-y-4">
              <LpField label="Page Title">
                <Input value={pageData.title || ""} onChange={e => handleChange(activePage, { title: e.target.value })} />
              </LpField>

              {activePage === "page_about" && (
                <>
                  {/* Hero */}
                  <div className="rounded-lg border border-dashed border-slate-200 p-3 space-y-3 bg-slate-50/50">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                      <Sparkles size={11} /> Hero Section
                    </p>
                    <LpField label="Badge Text">
                      <Input value={pageData.heroBadge || ""} onChange={e => handleChange(activePage, { heroBadge: e.target.value })} placeholder="About EdvixPro" />
                    </LpField>
                    <LpField label="Headline">
                      <Textarea value={pageData.heroHeadline || ""} onChange={e => handleChange(activePage, { heroHeadline: e.target.value })} rows={2} placeholder="Empowering Schools Through Smart Digital Management" />
                    </LpField>
                    <LpField label="Subheadline">
                      <Textarea value={pageData.heroSub || ""} onChange={e => handleChange(activePage, { heroSub: e.target.value })} rows={3} placeholder="A modern, cloud-based School ERP..." />
                    </LpField>
                  </div>
                  {/* Stats */}
                  <div className="rounded-lg border border-dashed border-slate-200 p-3 space-y-3 bg-slate-50/50">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                      <BarChart2 size={11} /> Stats Bar
                    </p>
                    <div className="grid grid-cols-2 gap-3">
                      {[1,2,3,4].map(n => (
                        <div key={n} className="flex gap-2">
                          <Input className="w-20 shrink-0" placeholder="5,000+" value={pageData[`stat${n}Value`] || ""} onChange={e => handleChange(activePage, { [`stat${n}Value`]: e.target.value })} />
                          <Input placeholder="Schools Trusted" value={pageData[`stat${n}Label`] || ""} onChange={e => handleChange(activePage, { [`stat${n}Label`]: e.target.value })} />
                        </div>
                      ))}
                    </div>
                  </div>
                  {/* Who We Are */}
                  <div className="rounded-lg border border-dashed border-slate-200 p-3 space-y-3 bg-slate-50/50">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                      <BookOpen size={11} /> Who We Are
                    </p>
                    <LpField label="Section Headline">
                      <Input value={pageData.whoHeadline || ""} onChange={e => handleChange(activePage, { whoHeadline: e.target.value })} placeholder="Built for Schools, Built to Last" />
                    </LpField>
                    <LpField label="Paragraph 1">
                      <Textarea value={pageData.whoPara1 || ""} onChange={e => handleChange(activePage, { whoPara1: e.target.value })} rows={3} />
                    </LpField>
                    <LpField label="Paragraph 2">
                      <Textarea value={pageData.whoPara2 || ""} onChange={e => handleChange(activePage, { whoPara2: e.target.value })} rows={3} />
                    </LpField>
                    <LpField label="Paragraph 3">
                      <Textarea value={pageData.whoPara3 || ""} onChange={e => handleChange(activePage, { whoPara3: e.target.value })} rows={3} />
                    </LpField>
                  </div>
                  {/* Vision & Mission */}
                  <div className="rounded-lg border border-dashed border-slate-200 p-3 space-y-3 bg-slate-50/50">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                      <Target size={11} /> Vision &amp; Mission
                    </p>
                    <LpField label="Our Vision">
                      <Textarea value={pageData.visionText || ""} onChange={e => handleChange(activePage, { visionText: e.target.value })} rows={3} />
                    </LpField>
                    {[1,2,3,4,5,6].map(n => (
                      <LpField key={n} label={`Mission Point ${n}`}>
                        <Input value={pageData[`mission${n}`] || ""} onChange={e => handleChange(activePage, { [`mission${n}`]: e.target.value })} />
                      </LpField>
                    ))}
                  </div>
                  {/* Commitment */}
                  <div className="rounded-lg border border-dashed border-slate-200 p-3 space-y-3 bg-slate-50/50">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                      <Heart size={11} /> Commitment &amp; CTA
                    </p>
                    <LpField label="Commitment Paragraph 1">
                      <Textarea value={pageData.commitmentPara || ""} onChange={e => handleChange(activePage, { commitmentPara: e.target.value })} rows={4} />
                    </LpField>
                    <LpField label="Commitment Paragraph 2">
                      <Textarea value={pageData.commitmentPara2 || ""} onChange={e => handleChange(activePage, { commitmentPara2: e.target.value })} rows={3} />
                    </LpField>
                    <LpField label="CTA Headline">
                      <Input value={pageData.ctaHeadline || ""} onChange={e => handleChange(activePage, { ctaHeadline: e.target.value })} placeholder="Ready to Transform Your School?" />
                    </LpField>
                    <LpField label="CTA Subtext">
                      <Input value={pageData.ctaSub || ""} onChange={e => handleChange(activePage, { ctaSub: e.target.value })} placeholder="Join 5,000+ schools..." />
                    </LpField>
                  </div>
                </>
              )}

              {activePage === "page_partner" && (
                <>
                  <div className="rounded-lg border border-dashed border-slate-200 p-3 space-y-3 bg-slate-50/50">
                    <p className="text-[11px] font-semibold text-slate-400 uppercase tracking-wide flex items-center gap-1.5">
                      <Handshake size={11} /> Hero Section
                    </p>
                    <LpField label="Hero Badge Text">
                      <Input value={pageData.heroBadge || ""} onChange={e => handleChange(activePage, { heroBadge: e.target.value })} placeholder="EdvixPro Affiliate Program" />
                    </LpField>
                    <LpField label="Hero Headline">
                      <Input value={pageData.heroTitle || ""} onChange={e => handleChange(activePage, { heroTitle: e.target.value })} placeholder="Partner With EdvixPro" />
                    </LpField>
                    <LpField label="Hero Subtitle">
                      <Textarea value={pageData.heroSubtitle || ""} onChange={e => handleChange(activePage, { heroSubtitle: e.target.value })} rows={2} placeholder="Earn a recurring monthly commission..." />
                    </LpField>
                    <LpField label="CTA Button Text">
                      <Input value={pageData.heroCta || ""} onChange={e => handleChange(activePage, { heroCta: e.target.value })} placeholder="Create Your Affiliate Account" />
                    </LpField>
                  </div>
                </>
              )}

              <LpField label="Page Content (Markdown supported)">
                <Textarea value={pageData.body || ""} onChange={e => handleChange(activePage, { body: e.target.value })} rows={activePage === "page_partner" ? 24 : 16} className="font-mono text-sm" />
              </LpField>
            </div>

            <div className="border-t pt-4 space-y-3">
              <p className="text-xs font-semibold text-slate-500 uppercase tracking-wide flex items-center gap-1.5">
                <Link2 size={12} /> SEO Settings
              </p>
              <LpField label="Meta Title">
                <Input value={pageData.metaTitle || ""} onChange={e => handleChange(activePage, { metaTitle: e.target.value })} />
              </LpField>
              <LpField label="Meta Description">
                <Textarea value={pageData.metaDescription || ""} onChange={e => handleChange(activePage, { metaDescription: e.target.value })} rows={3} />
              </LpField>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function LandingPagePanel() {
  const { toast } = useToast();
  const [activeKey, setActiveKey] = useState("hero");
  const [settings, setSettings] = useState<Record<string, any>>({ ...LP_DEFAULTS });
  const [dirty, setDirty] = useState<Set<string>>(new Set());
  const [saving, setSaving] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch("/api/cms/page-settings")
      .then(r => r.ok ? r.json() : {})
      .then(data => { setSettings({ ...LP_DEFAULTS, ...data }); setDirty(new Set()); })
      .catch(() => {})
      .finally(() => setLoading(false));
  }, []);

  const handleChange = useCallback((key: string, data: any) => {
    setSettings(prev => ({ ...prev, [key]: data }));
    setDirty(prev => new Set(prev).add(key));
  }, []);

  const handleSave = async (key: string) => {
    setSaving(true);
    try {
      const res = await fetch(`/api/cms/page-settings/${key}`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings[key]),
      });
      if (!res.ok) throw new Error();
      setDirty(prev => { const n = new Set(prev); n.delete(key); return n; });
      toast({ title: "Section saved", description: `Changes are live on the landing page.` });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleReset = async (key: string) => {
    if (!confirm(`Reset "${LP_SECTIONS.find(s => s.key === key)?.label}" to defaults?`)) return;
    setSaving(true);
    try {
      await fetch(`/api/cms/page-settings/${key}`, { method: "DELETE" });
      setSettings(prev => ({ ...prev, [key]: LP_DEFAULTS[key] }));
      setDirty(prev => { const n = new Set(prev); n.delete(key); return n; });
      toast({ title: "Reset to defaults" });
    } catch {
      toast({ title: "Reset failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const handleSaveAll = async () => {
    setSaving(true);
    const keys = Array.from(dirty);
    try {
      await Promise.all(keys.map(k => fetch(`/api/cms/page-settings/${k}`, {
        method: "PUT", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(settings[k]),
      })));
      setDirty(new Set());
      toast({ title: "All saved", description: `${keys.length} section(s) updated on the landing page.` });
    } catch {
      toast({ title: "Save failed", variant: "destructive" });
    } finally {
      setSaving(false);
    }
  };

  const activeSection = LP_SECTIONS.find(s => s.key === activeKey)!;
  const ActiveIcon = activeSection.icon;

  return (
    <div className="flex gap-0 -mx-6 -my-5 h-[calc(100vh-80px)]">
      {/* Left section nav */}
      <div className="w-52 shrink-0 border-r bg-gray-50 dark:bg-gray-700/50/50 flex flex-col py-3 space-y-0.5">
        <div className="flex items-center justify-between px-3 pb-2">
          <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide">Page Sections</p>
          {dirty.size > 0 && (
            <button onClick={handleSaveAll} disabled={saving} className="text-[10px] font-semibold text-emerald-700 bg-emerald-100 hover:bg-emerald-200 px-2 py-0.5 rounded-full transition-colors">
              Save {dirty.size}
            </button>
          )}
        </div>
        {LP_SECTIONS.map(({ key, label, icon: Icon }) => {
          const isActive = activeKey === key;
          const isDirty = dirty.has(key);
          return (
            <button key={key} onClick={() => setActiveKey(key)}
              className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full text-left mx-1 ${isActive ? "bg-[#1e3a5f] text-white shadow-sm" : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700 hover:text-gray-900 dark:text-white"}`}
            >
              <Icon size={14} className="shrink-0" />
              <span className="flex-1">{label}</span>
              {isDirty && <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${isActive ? "bg-amber-300" : "bg-amber-400"}`} />}
              {isActive && !isDirty && <ChevronRight size={12} className="ml-auto opacity-60" />}
            </button>
          );
        })}
        <div className="mt-auto pt-3 border-t mx-2">
          <a href="/edvixpro-landing/" target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-2 text-xs text-slate-500 hover:text-slate-800 px-2 py-2 rounded-lg hover:bg-gray-100 dark:bg-gray-700 transition-colors">
            <ExternalLink size={12} /> Open Landing Page
          </a>
        </div>
      </div>

      {/* Editor area */}
      <div className="flex-1 min-w-0 overflow-y-auto">
        {loading ? (
          <div className="flex items-center justify-center h-64">
            <RefreshCw size={22} className="animate-spin text-gray-300" />
          </div>
        ) : (
          <div className="max-w-2xl mx-auto px-6 py-5">
            <div className="flex items-center justify-between mb-5">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-slate-100 flex items-center justify-center">
                  <ActiveIcon size={18} className="text-slate-500" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900">{activeSection.label}</h3>
                  <p className="text-xs text-slate-400">{activeSection.desc}</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button onClick={() => handleReset(activeKey)} disabled={saving}
                  className="flex items-center gap-1.5 text-xs text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg px-3 py-1.5 hover:border-slate-400 transition-colors">
                  <RotateCcw size={12} /> Reset
                </button>
                <button onClick={() => handleSave(activeKey)} disabled={saving || !dirty.has(activeKey)}
                  className={`flex items-center gap-1.5 text-xs font-semibold rounded-lg px-3 py-1.5 transition-colors ${dirty.has(activeKey) ? "bg-[#1e3a5f] text-white hover:bg-[#0f2340]" : "bg-gray-100 dark:bg-gray-700 text-gray-400 dark:text-gray-300 cursor-not-allowed"}`}>
                  <Save size={12} /> {dirty.has(activeKey) ? "Save Section" : "Saved"}
                </button>
              </div>
            </div>

            {dirty.has(activeKey) && (
              <div className="flex items-center gap-2 px-3 py-2 rounded-lg bg-amber-50 border border-amber-200 text-amber-700 text-xs mb-4">
                <AlertCircle size={13} /> Unsaved changes in this section
              </div>
            )}

            <div className="bg-white dark:bg-gray-800 rounded-xl border border-slate-200 p-5">
              {renderLpEditor(activeKey, settings[activeKey] || LP_DEFAULTS[activeKey] || {}, (data) => handleChange(activeKey, data))}
            </div>

            <p className="mt-3 text-[11px] text-slate-400 text-center">
              Changes appear on the live landing page after saving.{" "}
              <a href="/edvixpro-landing/" target="_blank" rel="noopener noreferrer" className="underline hover:text-slate-600">Preview →</a>
            </p>
          </div>
        )}
      </div>
    </div>
  );
}

// ─── Main CMS Page ────────────────────────────────────────────────────────────

export default function CMSPage() {
  const { data: me } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });
  const { toast } = useToast();

  const [section, setSection] = useState<SidebarSection>("dashboard");

  // Content state
  const [items, setItems] = useState<CmsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [typeFilter, setTypeFilter] = useState("all");
  const [statusFilter, setStatusFilter] = useState("all");
  const [categoryFilter, setCategoryFilter] = useState("all");
  const [featuredOnly, setFeaturedOnly] = useState(false);
  const [tagFilter, setTagFilter] = useState("");
  const [sortMode, setSortMode] = useState<"recent" | "views" | "order" | "title">("recent");
  const [viewMode, setViewMode] = useState<"cards" | "table">("cards");
  const [tableSort, setTableSort] = useState<{ col: "title" | "updatedAt" | "viewCount" | "sortOrder"; dir: "asc" | "desc" }>({ col: "updatedAt", dir: "desc" });

  // Selection / bulk
  const [selected, setSelected] = useState<Set<string>>(new Set());
  const [bulkLoading, setBulkLoading] = useState(false);

  // Edit dialog
  const [editItem, setEditItem] = useState<CmsItem | null>(null);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [form, setForm] = useState({ ...EMPTY_FORM });
  const [saving, setSaving] = useState(false);
  const [dialogTab, setDialogTab] = useState("content");
  const [mediaPickerOpen, setMediaPickerOpen] = useState(false);

  // Revision drawer
  const [revDrawerOpen, setRevDrawerOpen] = useState(false);
  const [revContentId, setRevContentId] = useState<string | null>(null);

  // Action state
  const [actionLoading, setActionLoading] = useState<string | null>(null);

  // Import / Export
  const [exporting, setExporting] = useState(false);
  const [importing, setImporting] = useState(false);
  const importAbortRef = useRef<AbortController | null>(null);
  const [importProgress, setImportProgress] = useState<{
    current: number;
    total: number;
    created: number;
    updated: number;
    errors: { row: number; field?: string; message: string }[];
  } | null>(null);
  const [importResult, setImportResult] = useState<{
    created: number;
    updated: number;
    errors: { row: number; field?: string; message: string }[];
  } | null>(null);
  const [importCsvText, setImportCsvText] = useState<string>("");
  const importFileRef = useRef<HTMLInputElement>(null);

  // Column-mapping dialog
  const [csvMappingOpen, setCsvMappingOpen] = useState(false);
  const [csvRawText, setCsvRawText] = useState("");
  const [csvSourceHeaders, setCsvSourceHeaders] = useState<string[]>([]);
  const [csvColumnMapping, setCsvColumnMapping] = useState<Record<string, string>>({});

  // Categories
  const [categories, setCategories] = useState<Category[]>([]);

  // Media (shared for picker)
  const [media, setMedia] = useState<Media[]>([]);

  const fetchItems = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (categoryFilter !== "all") params.set("categoryId", categoryFilter);
      if (search.trim()) params.set("q", search.trim());
      if (sortMode === "views") params.set("sort", "views");
      if (sortMode === "order") params.set("sort", "sort_order");
      if (sortMode === "title") params.set("sort", "title");
      const r = await fetch(`/api/cms/content?${params}`);
      if (r.ok) setItems(await r.json());
    } catch {}
    setLoading(false);
  }, [typeFilter, statusFilter, categoryFilter, search, sortMode]);

  useEffect(() => { fetchItems(); }, [fetchItems]);

  useEffect(() => {
    fetch("/api/cms/categories").then(r => r.ok ? r.json() : []).then(d => setCategories(Array.isArray(d) ? d : [])).catch(() => {});
    fetch("/api/cms/media").then(r => r.ok ? r.json() : []).then(d => setMedia(Array.isArray(d) ? d : [])).catch(() => {});
  }, []);

  // For Navigation section, auto-set type filter
  useEffect(() => {
    if (section === "navigation") setTypeFilter("nav");
    else if (typeFilter === "nav") setTypeFilter("all");
  }, [section]);

  // ── Filtered list ──────────────────────────────────────────────────────────
  const filtered = useMemo(() => {
    return items.filter((i) => {
      if (featuredOnly && !i.isFeatured) return false;
      if (tagFilter) {
        const tags = (i.tags || "").split(",").map(t => t.trim().toLowerCase()).filter(Boolean);
        if (!tags.includes(tagFilter.toLowerCase())) return false;
      }
      return true;
    });
  }, [items, featuredOnly, tagFilter]);

  // ── Tag cloud (from all loaded items) ──────────────────────────────────────
  const tagCloud = useMemo(() => {
    const counts: Record<string, number> = {};
    for (const item of items) {
      if (!item.tags) continue;
      for (const tag of item.tags.split(",").map(t => t.trim()).filter(Boolean)) {
        counts[tag] = (counts[tag] || 0) + 1;
      }
    }
    return Object.entries(counts).sort((a, b) => b[1] - a[1]).slice(0, 24);
  }, [items]);

  // ── Table-view sorted list ─────────────────────────────────────────────────
  const tableSorted = useMemo(() => {
    const arr = [...filtered];
    arr.sort((a, b) => {
      let va: string | number, vb: string | number;
      if (tableSort.col === "title") { va = a.title.toLowerCase(); vb = b.title.toLowerCase(); }
      else if (tableSort.col === "viewCount") { va = a.viewCount; vb = b.viewCount; }
      else if (tableSort.col === "sortOrder") { va = a.sortOrder; vb = b.sortOrder; }
      else { va = new Date(a.updatedAt).getTime(); vb = new Date(b.updatedAt).getTime(); }
      if (va < vb) return tableSort.dir === "asc" ? -1 : 1;
      if (va > vb) return tableSort.dir === "asc" ? 1 : -1;
      return 0;
    });
    return arr;
  }, [filtered, tableSort]);

  if (!me?.isPlatformOwner) {
    return (
      <div className="flex flex-col items-center justify-center py-32 text-muted-foreground">
        <FileText size={40} className="mb-3 opacity-30" />
        <p className="font-medium">Platform Owner access required</p>
      </div>
    );
  }

  // ── Dialog helpers ─────────────────────────────────────────────────────────
  function openCreate() {
    setEditItem(null);
    const defaultType = section === "navigation" ? "nav" : "post";
    setForm({ ...EMPTY_FORM, type: defaultType });
    setDialogTab("content");
    setDialogOpen(true);
  }

  function openEdit(item: CmsItem) {
    setEditItem(item);
    setForm({
      type: item.type,
      title: item.title,
      body: item.body,
      excerpt: item.excerpt,
      author: item.author,
      tags: item.tags,
      coverImageUrl: item.coverImageUrl ?? "",
      metaTitle: item.metaTitle,
      metaDescription: item.metaDescription,
      ogImageUrl: item.ogImageUrl,
      canonicalUrl: item.canonicalUrl,
      isFeatured: item.isFeatured,
      scheduledAt: item.scheduledAt ? new Date(item.scheduledAt).toISOString().slice(0, 16) : "",
      sortOrder: item.sortOrder,
      categoryId: item.categoryId ?? "",
      status: item.status,
    });
    setDialogTab("content");
    setDialogOpen(true);
  }

  async function handleSave() {
    if (!form.title.trim()) { toast({ title: "Title is required", variant: "destructive" }); return; }
    setSaving(true);
    try {
      const payload = {
        ...form,
        categoryId: form.categoryId || null,
        scheduledAt: form.scheduledAt || null,
      };
      const url = editItem ? `/api/cms/content/${editItem.id}` : "/api/cms/content";
      const method = editItem ? "PATCH" : "POST";
      const r = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!r.ok) throw new Error(await r.text());
      setDialogOpen(false);
      toast({ title: editItem ? "Content updated" : "Content created" });
      fetchItems();
    } catch (err) {
      toast({ title: "Save failed", description: String(err), variant: "destructive" });
    }
    setSaving(false);
  }

  // ── Row actions ────────────────────────────────────────────────────────────
  async function handleAction(id: string, action: "publish" | "unpublish" | "archive" | "delete") {
    setActionLoading(id + action);
    try {
      let r: Response;
      if (action === "delete") {
        r = await fetch(`/api/cms/content/${id}`, { method: "DELETE" });
      } else {
        r = await fetch(`/api/cms/content/${id}/${action}`, { method: "POST" });
      }
      if (!r.ok) throw new Error(await r.text());
      toast({ title: action === "delete" ? "Deleted" : `Content ${action}ed` });
      fetchItems();
    } catch (err) {
      toast({ title: "Action failed", description: String(err), variant: "destructive" });
    }
    setActionLoading(null);
  }

  // ── Bulk actions ───────────────────────────────────────────────────────────
  async function handleBulk(action: "publish" | "archive" | "delete") {
    if (selected.size === 0) return;
    if (action === "delete" && !confirm(`Delete ${selected.size} items? This cannot be undone.`)) return;
    setBulkLoading(true);
    try {
      const r = await fetch(`/api/cms/content/bulk/${action}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ ids: Array.from(selected) }),
      });
      if (!r.ok) throw new Error(await r.text());
      setSelected(new Set());
      toast({ title: `Bulk ${action} done` });
      fetchItems();
    } catch (err) {
      toast({ title: "Bulk action failed", description: String(err), variant: "destructive" });
    }
    setBulkLoading(false);
  }

  function toggleSelect(id: string) {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id); else next.add(id);
      return next;
    });
  }

  function toggleSelectAll() {
    if (selected.size === filtered.length) setSelected(new Set());
    else setSelected(new Set(filtered.map(i => i.id)));
  }

  // ── Insert image into editor ───────────────────────────────────────────────
  function handleImagePick(url: string) {
    const md = `![image](${url})`;
    setForm((f) => ({ ...f, body: f.body + (f.body ? "\n" : "") + md }));
  }

  // ── Export ─────────────────────────────────────────────────────────────────
  async function handleExport() {
    setExporting(true);
    try {
      const params = new URLSearchParams();
      if (typeFilter !== "all") params.set("type", typeFilter);
      if (statusFilter !== "all") params.set("status", statusFilter);
      if (search.trim()) params.set("q", search.trim());
      const r = await fetch(`/api/cms/content/export?${params}`);
      if (!r.ok) throw new Error(await r.text());
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cms-export.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Export downloaded" });
    } catch (err) {
      toast({ title: "Export failed", description: String(err), variant: "destructive" });
    }
    setExporting(false);
  }

  // ── Download Template ───────────────────────────────────────────────────────
  async function handleDownloadTemplate() {
    try {
      const r = await fetch("/api/cms/content/import-template");
      if (!r.ok) throw new Error(await r.text());
      const blob = await r.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = "cms-import-template.csv";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast({ title: "Template downloaded" });
    } catch (err) {
      toast({ title: "Download failed", description: String(err), variant: "destructive" });
    }
  }

  // ── Import ─────────────────────────────────────────────────────────────────
  function handleCancelImport() {
    if (importAbortRef.current) {
      importAbortRef.current.abort();
      importAbortRef.current = null;
    }
  }

  // Minimal client-side CSV header parser (first row only)
  function parseFirstCsvRow(text: string): string[] {
    const cols: string[] = [];
    let col = "";
    let inQ = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQ) {
        if (ch === '"') { if (text[i + 1] === '"') { col += '"'; i++; } else { inQ = false; } }
        else { col += ch; }
      } else {
        if (ch === '"') { inQ = true; }
        else if (ch === ",") { cols.push(col); col = ""; }
        else if (ch === "\n" || ch === "\r") break;
        else { col += ch; }
      }
    }
    cols.push(col);
    return cols.map(c => c.trim()).filter((_, i, arr) => i === 0 || arr[i] !== "" || i < arr.length - 1);
  }

  // RFC4180-compliant full CSV parser — handles multiline quoted cells, CRLF, doubled-quote escapes.
  // Returns an array of rows, each row being an array of cell strings (no trimming of data).
  function parseFullCsv(text: string): string[][] {
    const rows: string[][] = [];
    let cell = "";
    let row: string[] = [];
    let inQuotes = false;
    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inQuotes) {
        if (ch === '"') {
          if (text[i + 1] === '"') { cell += '"'; i++; }
          else { inQuotes = false; }
        } else {
          cell += ch;
        }
      } else {
        if (ch === '"') {
          inQuotes = true;
        } else if (ch === ",") {
          row.push(cell); cell = "";
        } else if (ch === "\n" || ch === "\r") {
          if (ch === "\r" && text[i + 1] === "\n") i++;
          row.push(cell); cell = "";
          rows.push(row); row = [];
        } else {
          cell += ch;
        }
      }
    }
    // Flush last cell/row
    row.push(cell);
    if (row.some((c) => c !== "")) rows.push(row);
    return rows;
  }

  // Escape a single CSV cell value (RFC4180)
  function csvEscapeCell(val: string): string {
    if (val.includes('"') || val.includes(",") || val.includes("\n") || val.includes("\r")) {
      return `"${val.replace(/"/g, '""')}"`;
    }
    return val;
  }

  // Build a transformed CSV using the user's column mapping.
  // Uses a full RFC4180 parser so multiline quoted cells (e.g. body content) are preserved exactly.
  function applyColumnMapping(rawCsv: string, mapping: Record<string, string>): string {
    const allRows = parseFullCsv(rawCsv);
    if (allRows.length < 2) return rawCsv;

    // Header row — trim header names only (not data) for matching
    const origHeaders = allRows[0].map(h => h.trim());

    // Build ordered list of (targetField, srcColIndex) for non-skipped columns
    const mappedCols: { field: string; srcIdx: number }[] = [];
    origHeaders.forEach((h, idx) => {
      const target = mapping[h];
      if (target && target !== "skip") {
        mappedCols.push({ field: target, srcIdx: idx });
      }
    });

    if (mappedCols.length === 0) return rawCsv;

    const outputRows: string[] = [];
    // New header row with target field names
    outputRows.push(mappedCols.map(c => csvEscapeCell(c.field)).join(","));

    // Data rows — preserve cell values exactly, no trimming
    for (let r = 1; r < allRows.length; r++) {
      const cells = allRows[r];
      outputRows.push(mappedCols.map(c => csvEscapeCell(cells[c.srcIdx] ?? "")).join(","));
    }

    return outputRows.join("\n");
  }

  // Core SSE import runner — called after mapping is confirmed
  async function runCsvImport(transformedCsv: string) {
    setImporting(true);
    setImportProgress(null);
    const controller = new AbortController();
    importAbortRef.current = controller;
    try {
      const r = await fetch("/api/cms/content/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ csv: transformedCsv }),
        signal: controller.signal,
      });

      const contentType = r.headers.get("content-type") ?? "";
      if (!contentType.includes("text/event-stream")) {
        const data = await r.json();
        toast({ title: "Import failed", description: data.error || "Unknown error", variant: "destructive" });
        setImporting(false);
        return;
      }

      const reader = r.body!.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let lastProgress: { current: number; total: number; created: number; updated: number } = { current: 0, total: 0, created: 0, updated: 0 };

      const parseEvents = (chunk: string) => {
        buffer += chunk;
        const parts = buffer.split("\n\n");
        buffer = parts.pop() ?? "";
        for (const part of parts) {
          const lines2 = part.split("\n");
          let event = "message";
          let dataStr = "";
          for (const line of lines2) {
            if (line.startsWith("event: ")) event = line.slice(7).trim();
            else if (line.startsWith("data: ")) dataStr = line.slice(6);
          }
          if (!dataStr) continue;
          try {
            const payload = JSON.parse(dataStr);
            if (event === "start") {
              lastProgress = { current: 0, total: payload.total, created: 0, updated: 0 };
              setImportProgress({ current: 0, total: payload.total, created: 0, updated: 0, errors: [] });
            } else if (event === "progress") {
              lastProgress = { current: payload.current, total: payload.total, created: payload.created, updated: payload.updated };
              setImportProgress({ current: payload.current, total: payload.total, created: payload.created, updated: payload.updated, errors: payload.errors });
            } else if (event === "done") {
              setImportProgress(null);
              setImportResult({ created: payload.created, updated: payload.updated, errors: payload.errors });
              fetchItems();
            } else if (event === "cancelled") {
              setImportProgress(null);
              toast({
                title: "Import cancelled",
                description: `Stopped after ${payload.current} of ${payload.total} rows — ${payload.created} created, ${payload.updated} updated.`,
              });
              fetchItems();
            } else if (event === "error") {
              setImportProgress(null);
              toast({ title: "Import failed", description: payload.message || "Unknown error", variant: "destructive" });
            }
          } catch {
            // ignore malformed events
          }
        }
      };

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;
          parseEvents(decoder.decode(value, { stream: true }));
        }
        // Flush any remaining buffer
        if (buffer.trim()) parseEvents("\n\n");
      } catch (readErr: any) {
        if (readErr?.name === "AbortError") {
          // AbortController fired — server will detect close and stop; show a toast
          setImportProgress(null);
          toast({
            title: "Import cancelled",
            description: `Stopped after ${lastProgress.current} of ${lastProgress.total} rows — ${lastProgress.created} created, ${lastProgress.updated} updated.`,
          });
          fetchItems();
        } else {
          throw readErr;
        }
      }
    } catch (err: any) {
      if (err?.name !== "AbortError") {
        setImportProgress(null);
        toast({ title: "Import failed", description: String(err), variant: "destructive" });
      }
    } finally {
      importAbortRef.current = null;
      setImporting(false);
    }
  }

  async function handleImportFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    e.target.value = "";
    try {
      const text = await file.text();
      const headers = parseFirstCsvRow(text.split(/\r?\n/)[0] ?? "");
      if (headers.length === 0) {
        toast({ title: "Import failed", description: "Could not detect any columns in the CSV.", variant: "destructive" });
        return;
      }
      setCsvRawText(text);
      setCsvSourceHeaders(headers);
      setCsvColumnMapping(autoDetectMapping(headers));
      setCsvMappingOpen(true);
    } catch (err) {
      toast({ title: "Import failed", description: String(err), variant: "destructive" });
    }
  }

  function handleMappingProceed() {
    setCsvMappingOpen(false);
    const transformed = applyColumnMapping(csvRawText, csvColumnMapping);
    setImportCsvText(transformed);
    runCsvImport(transformed);
  }

  function downloadFailedRows() {
    if (!importResult || importResult.errors.length === 0 || !importCsvText) return;
    const parsedRows = parseFullCsv(importCsvText.trim());
    if (parsedRows.length < 1) return;
    const headerFields = parsedRows[0];
    const errorsByRow = new Map<number, string[]>();
    for (const err of importResult.errors) {
      const msg = err.field ? `[${err.field}] ${err.message}` : err.message;
      if (!errorsByRow.has(err.row)) errorsByRow.set(err.row, []);
      errorsByRow.get(err.row)!.push(msg);
    }
    const outputLines: string[] = [[...headerFields, "error"].map(csvEscapeCell).join(",")];
    for (const [rowNum, msgs] of Array.from(errorsByRow.entries()).sort((a, b) => a[0] - b[0])) {
      const fields = parsedRows[rowNum - 1] ?? [];
      outputLines.push([...fields, msgs.join("; ")].map(csvEscapeCell).join(","));
    }
    const blob = new Blob([outputLines.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "cms-import-failed-rows.csv";
    a.click();
    URL.revokeObjectURL(url);
  }

  // ─── Content Section ───────────────────────────────────────────────────────
  const ContentSection = (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold">
            {section === "navigation" ? "Navigation Content" : "All Content"}
          </h2>
          <p className="text-sm text-muted-foreground">
            {section === "navigation"
              ? "Manage header/footer navigation link sets"
              : "Blog posts, articles, announcements, testimonials, pages, FAQs"}
          </p>
        </div>
        <div className="flex items-center gap-2 flex-wrap">
          <input
            ref={importFileRef}
            type="file"
            accept=".csv,text/csv"
            className="hidden"
            onChange={handleImportFile}
          />
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-sm"
            onClick={handleDownloadTemplate}
            title="Download a blank CSV template with all supported columns and an example row"
          >
            <Download size={13} />
            Download Template
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-sm"
            onClick={() => importFileRef.current?.click()}
            disabled={importing}
            title="Import CSV — rows without an id create new items; rows with a matching id update existing ones"
          >
            <Upload size={13} />
            {importing ? "Importing…" : "Import CSV"}
          </Button>
          <Button
            variant="outline"
            size="sm"
            className="h-8 gap-1.5 text-sm"
            onClick={handleExport}
            disabled={exporting}
            title="Export current filter selection as CSV"
          >
            <Download size={13} />
            {exporting ? "Exporting…" : "Export CSV"}
          </Button>
          <Button onClick={openCreate} className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white gap-1.5 h-8 text-sm">
            <Plus size={14} /> New Content
          </Button>
        </div>
      </div>

      {/* Stats */}
      {loading ? (
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
          {[1,2,3,4,5].map(i => <Skeleton key={i} className="h-16 rounded-xl" />)}
        </div>
      ) : <StatsRow items={items} />}

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative flex-1 min-w-40">
          <Search size={13} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search content…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-8 h-8 text-sm"
          />
          {search && (
            <button
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
              onClick={() => setSearch("")}
            >
              <X size={12} />
            </button>
          )}
        </div>
        {section !== "navigation" && (
          <Select value={typeFilter} onValueChange={setTypeFilter}>
            <SelectTrigger className="h-8 w-36 text-sm">
              <Filter size={12} className="mr-1.5 text-muted-foreground" />
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Types</SelectItem>
              <SelectItem value="post">Blog Posts</SelectItem>
              <SelectItem value="article">Help Articles</SelectItem>
              <SelectItem value="announcement">Announcements</SelectItem>
              <SelectItem value="testimonial">Testimonials</SelectItem>
              <SelectItem value="page">Pages</SelectItem>
              <SelectItem value="faq">FAQs</SelectItem>
              <SelectItem value="nav">Navigation</SelectItem>
            </SelectContent>
          </Select>
        )}
        <Select value={statusFilter} onValueChange={setStatusFilter}>
          <SelectTrigger className="h-8 w-32 text-sm"><SelectValue placeholder="All Status" /></SelectTrigger>
          <SelectContent>
            <SelectItem value="all">All Status</SelectItem>
            <SelectItem value="draft">Draft</SelectItem>
            <SelectItem value="published">Published</SelectItem>
            <SelectItem value="scheduled">Scheduled</SelectItem>
            <SelectItem value="archived">Archived</SelectItem>
          </SelectContent>
        </Select>
        {categories.length > 0 && (
          <Select value={categoryFilter} onValueChange={setCategoryFilter}>
            <SelectTrigger className="h-8 w-36 text-sm"><SelectValue placeholder="All Categories" /></SelectTrigger>
            <SelectContent>
              <SelectItem value="all">All Categories</SelectItem>
              {categories.map((c) => (
                <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
        {viewMode === "cards" && (
          <Select value={sortMode} onValueChange={(v) => setSortMode(v as typeof sortMode)}>
            <SelectTrigger className="h-8 w-36 text-sm"><SelectValue /></SelectTrigger>
            <SelectContent>
              <SelectItem value="recent">Recently Updated</SelectItem>
              <SelectItem value="views">Top Views</SelectItem>
              <SelectItem value="order">Sort Order</SelectItem>
              <SelectItem value="title">Title A–Z</SelectItem>
            </SelectContent>
          </Select>
        )}
        <Button
          variant={featuredOnly ? "default" : "outline"}
          size="sm"
          className={`h-8 gap-1.5 text-xs shrink-0 ${featuredOnly ? "bg-amber-500 hover:bg-amber-600 text-white border-amber-500" : ""}`}
          onClick={() => setFeaturedOnly(f => !f)}
          title="Featured only"
        >
          <Star size={12} className={featuredOnly ? "fill-white" : ""} />
          Featured
        </Button>
        <div className="flex items-center border rounded-lg overflow-hidden h-8 shrink-0">
          <button
            className={`px-2 h-full flex items-center gap-1 text-xs transition-colors ${viewMode === "cards" ? "bg-[#1e3a5f] text-white" : "text-muted-foreground hover:bg-gray-100 dark:bg-gray-700"}`}
            onClick={() => setViewMode("cards")}
            title="Card view"
          >
            <LayoutGrid size={13} />
          </button>
          <button
            className={`px-2 h-full flex items-center gap-1 text-xs transition-colors ${viewMode === "table" ? "bg-[#1e3a5f] text-white" : "text-muted-foreground hover:bg-gray-100 dark:bg-gray-700"}`}
            onClick={() => setViewMode("table")}
            title="Table view"
          >
            <LayoutList size={13} />
          </button>
        </div>
      </div>

      {/* Active filter chips */}
      {(tagFilter || (categoryFilter !== "all") || featuredOnly) && (
        <div className="flex flex-wrap items-center gap-1.5">
          {tagFilter && (
            <span className="inline-flex items-center gap-1 bg-blue-100 text-blue-700 text-[11px] font-medium px-2 py-0.5 rounded-full">
              <Tag size={9} /> #{tagFilter}
              <button className="ml-0.5 hover:text-blue-900" onClick={() => setTagFilter("")}><X size={9} /></button>
            </span>
          )}
          {categoryFilter !== "all" && (
            <span className="inline-flex items-center gap-1 bg-purple-100 text-purple-700 text-[11px] font-medium px-2 py-0.5 rounded-full">
              <Folder size={9} /> {categories.find(c => c.id === categoryFilter)?.name ?? "Category"}
              <button className="ml-0.5 hover:text-purple-900" onClick={() => setCategoryFilter("all")}><X size={9} /></button>
            </span>
          )}
          {featuredOnly && (
            <span className="inline-flex items-center gap-1 bg-amber-100 text-amber-700 text-[11px] font-medium px-2 py-0.5 rounded-full">
              <Star size={9} /> Featured only
              <button className="ml-0.5 hover:text-amber-900" onClick={() => setFeaturedOnly(false)}><X size={9} /></button>
            </span>
          )}
        </div>
      )}

      {/* Tag cloud */}
      {tagCloud.length > 0 && !search && (
        <div className="bg-white dark:bg-gray-800 rounded-xl border p-3">
          <p className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wide mb-2">Tags</p>
          <div className="flex flex-wrap gap-1.5">
            {tagCloud.map(([tag, count]) => (
              <button
                key={tag}
                onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                className={`inline-flex items-center gap-1 text-[11px] font-medium px-2 py-0.5 rounded-full border transition-colors ${
                  tagFilter === tag
                    ? "bg-[#1e3a5f] text-white border-[#1e3a5f]"
                    : "bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:bg-gray-700 hover:text-gray-800 dark:text-gray-200"
                }`}
              >
                #{tag}
                <span className={`text-[10px] ${tagFilter === tag ? "text-white/70" : "text-muted-foreground"}`}>{count}</span>
              </button>
            ))}
          </div>
        </div>
      )}

      {/* Bulk action bar */}
      {selected.size > 0 && (
        <div className="bg-[#1e3a5f] text-white rounded-xl px-4 py-2.5 flex items-center gap-3 shadow-lg">
          <span className="text-sm font-medium">{selected.size} selected</span>
          <div className="flex-1" />
          <Button
            size="sm"
            variant="secondary"
            className="h-7 gap-1 text-xs"
            disabled={bulkLoading}
            onClick={() => handleBulk("publish")}
          >
            <Globe size={12} /> Publish All
          </Button>
          <Button
            size="sm"
            variant="secondary"
            className="h-7 gap-1 text-xs"
            disabled={bulkLoading}
            onClick={() => handleBulk("archive")}
          >
            <Archive size={12} /> Archive All
          </Button>
          <Button
            size="sm"
            variant="destructive"
            className="h-7 gap-1 text-xs"
            disabled={bulkLoading}
            onClick={() => handleBulk("delete")}
          >
            <Trash2 size={12} /> Delete All
          </Button>
          <Button
            size="sm"
            variant="ghost"
            className="h-7 w-7 p-0 text-white hover:bg-white/20"
            onClick={() => setSelected(new Set())}
          >
            <X size={12} />
          </Button>
        </div>
      )}

      {/* Content list */}
      {loading ? (
        <div className="space-y-2">{[1,2,3].map(i => <Skeleton key={i} className="h-20 rounded-xl" />)}</div>
      ) : filtered.length === 0 ? (
        <div className="border rounded-xl py-16 text-center bg-white dark:bg-gray-800">
          <FileText size={36} className="mx-auto mb-2 text-gray-300" />
          <p className="font-medium text-muted-foreground">No content found</p>
          <Button variant="outline" size="sm" className="mt-4 gap-1.5" onClick={openCreate}>
            <Plus size={13} /> Create Content
          </Button>
        </div>
      ) : viewMode === "table" ? (
        /* ── Table view ── */
        <div className="bg-white dark:bg-gray-800 rounded-xl border overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b dark:border-gray-700 bg-gray-50 dark:bg-gray-700/50 text-[11px] text-muted-foreground uppercase tracking-wide">
                  <th className="w-8 px-3 py-2.5">
                    <Checkbox
                      checked={selected.size > 0 && selected.size === filtered.length}
                      onCheckedChange={toggleSelectAll}
                    />
                  </th>
                  <th className="px-3 py-2.5 text-left">
                    <button
                      className="flex items-center gap-1 hover:text-foreground transition-colors"
                      onClick={() => setTableSort(s => ({ col: "title", dir: s.col === "title" ? (s.dir === "asc" ? "desc" : "asc") : "asc" }))}
                    >
                      Title
                      {tableSort.col === "title"
                        ? (tableSort.dir === "asc" ? <ChevronUp size={11} /> : <ChevronDown size={11} />)
                        : <ArrowUpDown size={11} className="opacity-40" />}
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-left hidden sm:table-cell">Status / Type</th>
                  <th className="px-3 py-2.5 text-left hidden lg:table-cell">Tags</th>
                  <th className="px-3 py-2.5 text-right">
                    <button
                      className="flex items-center gap-1 hover:text-foreground transition-colors ml-auto"
                      onClick={() => setTableSort(s => ({ col: "viewCount", dir: s.col === "viewCount" ? (s.dir === "asc" ? "desc" : "asc") : "desc" }))}
                    >
                      Views
                      {tableSort.col === "viewCount"
                        ? (tableSort.dir === "asc" ? <ChevronUp size={11} /> : <ChevronDown size={11} />)
                        : <ArrowUpDown size={11} className="opacity-40" />}
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right hidden md:table-cell">
                    <button
                      className="flex items-center gap-1 hover:text-foreground transition-colors ml-auto"
                      onClick={() => setTableSort(s => ({ col: "updatedAt", dir: s.col === "updatedAt" ? (s.dir === "asc" ? "desc" : "asc") : "desc" }))}
                    >
                      Updated
                      {tableSort.col === "updatedAt"
                        ? (tableSort.dir === "asc" ? <ChevronUp size={11} /> : <ChevronDown size={11} />)
                        : <ArrowUpDown size={11} className="opacity-40" />}
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right hidden lg:table-cell">
                    <button
                      className="flex items-center gap-1 hover:text-foreground transition-colors ml-auto"
                      onClick={() => setTableSort(s => ({ col: "sortOrder", dir: s.col === "sortOrder" ? (s.dir === "asc" ? "desc" : "asc") : "asc" }))}
                    >
                      Order
                      {tableSort.col === "sortOrder"
                        ? (tableSort.dir === "asc" ? <ChevronUp size={11} /> : <ChevronDown size={11} />)
                        : <ArrowUpDown size={11} className="opacity-40" />}
                    </button>
                  </th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {tableSorted.map((item) => {
                  const tm = TYPE_META[item.type] || TYPE_META.post;
                  const sm = STATUS_META[item.status] || STATUS_META.draft;
                  const TypeIcon = tm.icon;
                  const isSelected = selected.has(item.id);
                  return (
                    <tr key={item.id} className={`group hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50 transition-colors ${isSelected ? "bg-blue-50/40" : ""}`}>
                      <td className="px-3 py-2">
                        <Checkbox checked={isSelected} onCheckedChange={() => toggleSelect(item.id)} />
                      </td>
                      <td className="px-3 py-2 max-w-xs">
                        <div className="flex items-center gap-2 min-w-0">
                          <div className={`w-6 h-6 rounded flex items-center justify-center shrink-0 ${tm.bg}`}>
                            <TypeIcon size={11} className={tm.color} />
                          </div>
                          <div className="min-w-0">
                            <div className="flex items-center gap-1">
                              <p className="font-medium text-xs truncate max-w-[180px]">
                                {search.trim()
                                  ? <HighlightText text={item.title} query={search.trim()} />
                                  : item.title}
                              </p>
                              {item.isFeatured && <Star size={10} className="text-amber-500 shrink-0" fill="currentColor" />}
                            </div>
                            <p className="text-[10px] font-mono text-gray-400 dark:text-gray-300 truncate">/{item.slug}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-3 py-2 hidden sm:table-cell">
                        <div className="flex flex-col gap-0.5">
                          <span className={`text-[10px] font-semibold px-1.5 py-0.5 rounded-full w-fit ${sm.color}`}>{sm.label}</span>
                          <span className={`text-[10px] font-medium px-1.5 py-0.5 rounded-full w-fit ${tm.bg} ${tm.color}`}>{tm.label}</span>
                        </div>
                      </td>
                      <td className="px-3 py-2 hidden lg:table-cell">
                        {item.tags ? (
                          <div className="flex flex-wrap gap-1 max-w-[150px]">
                            {item.tags.split(",").slice(0, 3).map(t => t.trim()).filter(Boolean).map(tag => (
                              <button
                                key={tag}
                                onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                                className={`text-[10px] px-1.5 py-0.5 rounded-full border transition-colors ${tagFilter === tag ? "bg-[#1e3a5f] text-white border-[#1e3a5f]" : "bg-gray-50 dark:bg-gray-700/50 text-gray-600 dark:text-gray-300 border-gray-200 dark:border-gray-700 hover:bg-gray-100 dark:bg-gray-700"}`}
                              >
                                #{tag}
                              </button>
                            ))}
                          </div>
                        ) : <span className="text-gray-300 text-[10px]">—</span>}
                      </td>
                      <td className="px-3 py-2 text-right text-xs text-muted-foreground">
                        {item.viewCount > 0 ? <span className="text-blue-600 font-medium">{item.viewCount}</span> : "—"}
                      </td>
                      <td className="px-3 py-2 text-right text-[11px] text-muted-foreground hidden md:table-cell whitespace-nowrap">
                        {timeAgo(item.updatedAt)}
                      </td>
                      <td className="px-3 py-2 text-right text-xs text-muted-foreground hidden lg:table-cell">
                        {item.sortOrder}
                      </td>
                      <td className="px-3 py-2">
                        <div className="flex items-center gap-0.5 justify-end opacity-0 group-hover:opacity-100 transition-opacity">
                          <Button size="sm" variant="ghost" className="h-6 w-6 p-0" title="Edit" onClick={() => openEdit(item)}>
                            <Edit2 size={11} />
                          </Button>
                          <Button size="sm" variant="ghost" className="h-6 w-6 p-0" title="History" onClick={() => { setRevContentId(item.id); setRevDrawerOpen(true); }}>
                            <History size={11} />
                          </Button>
                          {item.status === "draft" && (
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-green-600 hover:bg-green-50" title="Publish"
                              disabled={actionLoading === item.id + "publish"} onClick={() => handleAction(item.id, "publish")}>
                              <Globe size={11} />
                            </Button>
                          )}
                          {item.status === "published" && (
                            <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-amber-600 hover:bg-amber-50" title="Unpublish"
                              disabled={actionLoading === item.id + "unpublish"} onClick={() => handleAction(item.id, "unpublish")}>
                              <EyeOff size={11} />
                            </Button>
                          )}
                          <Button size="sm" variant="ghost" className="h-6 w-6 p-0 text-red-400 hover:text-red-600 hover:bg-red-50" title="Delete"
                            disabled={actionLoading === item.id + "delete"}
                            onClick={() => { if (confirm(`Delete "${item.title}"?`)) handleAction(item.id, "delete"); }}>
                            <Trash2 size={11} />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="px-3 py-2 border-t bg-gray-50 dark:bg-gray-700/50 text-[11px] text-muted-foreground">
            {filtered.length} item{filtered.length !== 1 ? "s" : ""}
          </div>
        </div>
      ) : (
        /* ── Card view ── */
        <div className="space-y-2">
          {/* Select all row */}
          <div className="flex items-center gap-2 px-1">
            <Checkbox
              checked={selected.size > 0 && selected.size === filtered.length}
              onCheckedChange={toggleSelectAll}
            />
            <span className="text-xs text-muted-foreground">Select all ({filtered.length})</span>
          </div>
          {filtered.map((item) => {
            const tm = TYPE_META[item.type] || TYPE_META.post;
            const sm = STATUS_META[item.status] || STATUS_META.draft;
            const TypeIcon = tm.icon;
            const isSelected = selected.has(item.id);
            return (
              <div
                key={item.id}
                className={`bg-white dark:bg-gray-800 rounded-xl border shadow-sm p-3 flex items-start gap-3 hover:shadow-md transition-shadow group ${isSelected ? "border-[#1e3a5f]/40 bg-blue-50/30" : ""}`}
              >
                <Checkbox
                  checked={isSelected}
                  onCheckedChange={() => toggleSelect(item.id)}
                  className="mt-0.5 shrink-0"
                />
                <div className={`w-8 h-8 rounded-lg shrink-0 flex items-center justify-center ${tm.bg}`}>
                  <TypeIcon size={15} className={tm.color} />
                </div>
                <div className="flex-1 min-w-0 space-y-1">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-1.5">
                        <h3 className="font-semibold text-sm text-foreground truncate">
                          {search.trim()
                            ? <HighlightText text={item.title} query={search.trim()} />
                            : item.title}
                        </h3>
                        {item.isFeatured && <Star size={11} className="text-amber-500 shrink-0" fill="currentColor" />}
                      </div>
                      {/* Highlighted body snippet */}
                      {search.trim() && item.snippet ? (
                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-2 italic">
                          <HighlightText text={item.snippet} query={item.snippetQuery ?? search.trim()} />
                        </p>
                      ) : item.excerpt ? (
                        <p className="text-[11px] text-muted-foreground mt-0.5 line-clamp-1">{item.excerpt}</p>
                      ) : null}
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full ${sm.color}`}>{sm.label}</span>
                      <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full ${tm.bg} ${tm.color}`}>{tm.label}</span>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-muted-foreground">
                    {item.author && <span className="flex items-center gap-0.5"><User size={9} /> {item.author}</span>}
                    {item.tags && (
                      <span className="flex items-center gap-0.5 flex-wrap">
                        <Tag size={9} />
                        {item.tags.split(",").slice(0, 3).map(t => t.trim()).filter(Boolean).map(tag => (
                          <button
                            key={tag}
                            onClick={() => setTagFilter(tagFilter === tag ? "" : tag)}
                            className={`underline-offset-2 hover:underline ${tagFilter === tag ? "font-semibold text-[#1e3a5f] dark:text-blue-300" : ""}`}
                          >
                            #{tag}
                          </button>
                        ))}
                      </span>
                    )}
                    {item.viewCount > 0 && (
                      <span className="flex items-center gap-0.5 text-blue-600">
                        <BarChart2 size={9} /> {item.viewCount} views
                      </span>
                    )}
                    {item.scheduledAt && item.status === "scheduled" && (
                      <span className="flex items-center gap-0.5 text-blue-600">
                        <Calendar size={9} /> Scheduled {timeAgo(item.scheduledAt)}
                      </span>
                    )}
                    {item.publishedAt && item.status === "published" && (
                      <span className="flex items-center gap-0.5 text-green-600">
                        <Globe size={9} /> {timeAgo(item.publishedAt)}
                      </span>
                    )}
                    <span className="flex items-center gap-0.5"><Clock size={9} /> {timeAgo(item.updatedAt)}</span>
                    <span className="font-mono text-gray-400 dark:text-gray-300">/{item.slug}</span>
                  </div>
                </div>
                {/* Actions */}
                <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                  <Button
                    size="sm" variant="ghost"
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                    title="Edit"
                    onClick={() => openEdit(item)}
                  >
                    <Edit2 size={13} />
                  </Button>
                  <Button
                    size="sm" variant="ghost"
                    className="h-7 w-7 p-0 text-muted-foreground hover:text-foreground"
                    title="Version History"
                    onClick={() => { setRevContentId(item.id); setRevDrawerOpen(true); }}
                  >
                    <History size={13} />
                  </Button>
                  {item.status === "draft" && (
                    <Button size="sm" variant="ghost"
                      className="h-7 w-7 p-0 text-green-600 hover:text-green-700 hover:bg-green-50"
                      title="Publish" disabled={actionLoading === item.id + "publish"}
                      onClick={() => handleAction(item.id, "publish")}
                    >
                      <Globe size={13} />
                    </Button>
                  )}
                  {item.status === "published" && (
                    <Button size="sm" variant="ghost"
                      className="h-7 w-7 p-0 text-amber-600 hover:text-amber-700 hover:bg-amber-50"
                      title="Unpublish" disabled={actionLoading === item.id + "unpublish"}
                      onClick={() => handleAction(item.id, "unpublish")}
                    >
                      <EyeOff size={13} />
                    </Button>
                  )}
                  {item.status !== "archived" && (
                    <Button size="sm" variant="ghost"
                      className="h-7 w-7 p-0 text-gray-400 dark:text-gray-300 hover:text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700/40 dark:bg-gray-700/50"
                      title="Archive" disabled={actionLoading === item.id + "archive"}
                      onClick={() => handleAction(item.id, "archive")}
                    >
                      <Archive size={13} />
                    </Button>
                  )}
                  <Button size="sm" variant="ghost"
                    className="h-7 w-7 p-0 text-red-400 hover:text-red-600 hover:bg-red-50"
                    title="Delete" disabled={actionLoading === item.id + "delete"}
                    onClick={() => { if (confirm(`Delete "${item.title}"? This cannot be undone.`)) handleAction(item.id, "delete"); }}
                  >
                    <Trash2 size={13} />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  // ─── Render ────────────────────────────────────────────────────────────────

  if (section === "dashboard") {
    return <CMSDashboard onNavigate={setSection} />;
  }

  const SIDEBAR_VISIBLE = SIDEBAR_SECTIONS.filter((s) => s.id !== "dashboard");

  return (
    <div className="flex gap-0 h-full">
      {/* Sidebar */}
      <div className="w-52 shrink-0 border-r bg-gray-50 dark:bg-gray-700/50/50 flex flex-col py-3 pr-2 space-y-0.5">
        {/* Back to dashboard */}
        <button
          onClick={() => setSection("dashboard")}
          className="flex items-center gap-2 px-3 py-1.5 mb-1.5 text-xs text-gray-500 dark:text-gray-300 hover:text-gray-900 dark:text-white transition-colors"
        >
          <ChevronLeft size={13} />
          Back to CMS
        </button>
        <p className="text-[11px] font-semibold text-muted-foreground uppercase tracking-wide px-3 pb-2">
          Sections
        </p>
        {SIDEBAR_VISIBLE.map(({ id, label, icon: Icon }) => (
          <button
            key={id}
            onClick={() => setSection(id)}
            className={`flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm font-medium transition-colors w-full text-left ${
              section === id
                ? "bg-[#1e3a5f] text-white shadow-sm"
                : "text-gray-600 dark:text-gray-300 hover:bg-gray-100 dark:bg-gray-700 hover:text-gray-900 dark:text-white"
            }`}
          >
            <Icon size={15} className="shrink-0" />
            {label}
            {section === id && <ChevronRight size={13} className="ml-auto" />}
          </button>
        ))}
      </div>

      {/* Main content */}
      <div className="flex-1 min-w-0 overflow-y-auto px-6 py-5">
        {(section === "content" || section === "navigation") && ContentSection}
        {section === "media" && <MediaLibraryPanel />}
        {section === "categories" && <CategoriesPanel />}
        {section === "landing_page" && <LandingPagePanel />}
        {section === "branding" && <BrandingPanel onBack={() => setSection("dashboard")} />}
        {section === "pages" && <PagesPanel onBack={() => setSection("dashboard")} />}
        {section === "settings" && <SettingsPanel />}
        {section === "messages" && <ContactMessagesPanel />}
      </div>

      {/* Edit / Create Dialog */}
      <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
        <DialogContent className="max-w-3xl max-h-[92vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editItem ? "Edit Content" : "New Content"}</DialogTitle>
          </DialogHeader>
          <Tabs value={dialogTab} onValueChange={setDialogTab}>
            <TabsList className="mb-4">
              <TabsTrigger value="content">Content</TabsTrigger>
              <TabsTrigger value="seo">SEO</TabsTrigger>
              <TabsTrigger value="publish">Publish</TabsTrigger>
            </TabsList>

            {/* ── Content Tab ── */}
            <TabsContent value="content" className="space-y-4 mt-0">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Type</Label>
                  <Select value={form.type} onValueChange={(v) => setForm((f) => ({ ...f, type: v as CmsType }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="post">Blog Post</SelectItem>
                      <SelectItem value="article">Help Article</SelectItem>
                      <SelectItem value="announcement">Announcement</SelectItem>
                      <SelectItem value="testimonial">Testimonial</SelectItem>
                      <SelectItem value="page">Page</SelectItem>
                      <SelectItem value="faq">FAQ</SelectItem>
                      <SelectItem value="nav">Navigation</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Author</Label>
                  <Input
                    placeholder="Author name"
                    value={form.author}
                    onChange={(e) => setForm((f) => ({ ...f, author: e.target.value }))}
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label>Title <span className="text-red-500">*</span></Label>
                <Input
                  placeholder="Enter a compelling title…"
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                />
              </div>

              {form.type !== "faq" && form.type !== "nav" && (
                <div className="space-y-1.5">
                  <Label>Excerpt / Summary</Label>
                  <Textarea
                    placeholder="Short description shown in listings…"
                    value={form.excerpt}
                    onChange={(e) => setForm((f) => ({ ...f, excerpt: e.target.value }))}
                    rows={2}
                    className="resize-none"
                  />
                </div>
              )}

              {/* Body / Content — conditional by type */}
              {form.type === "faq" ? (
                <FaqEditor
                  value={form.body}
                  onChange={(v) => setForm((f) => ({ ...f, body: v }))}
                />
              ) : form.type === "nav" ? (
                <NavLinkEditor
                  value={form.body}
                  onChange={(v) => setForm((f) => ({ ...f, body: v }))}
                />
              ) : (
                <div className="space-y-1.5">
                  <Label>Body / Content</Label>
                  <Textarea
                    value={form.body}
                    onChange={(e) => setForm((f) => ({ ...f, body: e.target.value }))}
                    placeholder="Write your content here..."
                    className="min-h-[280px] font-mono text-sm"
                  />
                </div>
              )}

              {form.type !== "faq" && form.type !== "nav" && (
                <div className="grid grid-cols-2 gap-3">
                  <div className="space-y-1.5">
                    <Label>Tags</Label>
                    <Input
                      placeholder="e.g. features, update, tips"
                      value={form.tags}
                      onChange={(e) => setForm((f) => ({ ...f, tags: e.target.value }))}
                    />
                    <p className="text-[11px] text-muted-foreground">Comma-separated</p>
                  </div>
                  <div className="space-y-1.5">
                    <Label>Cover Image URL</Label>
                    <Input
                      placeholder="https://…"
                      value={form.coverImageUrl}
                      onChange={(e) => setForm((f) => ({ ...f, coverImageUrl: e.target.value }))}
                    />
                  </div>
                </div>
              )}
            </TabsContent>

            {/* ── SEO Tab ── */}
            <TabsContent value="seo" className="space-y-4 mt-0">
              <div className="space-y-1.5">
                <Label>Meta Title</Label>
                <Input
                  placeholder="Page title for search engines (50–60 chars)"
                  value={form.metaTitle}
                  onChange={(e) => setForm((f) => ({ ...f, metaTitle: e.target.value }))}
                />
                <p className="text-[11px] text-muted-foreground">{form.metaTitle.length}/60 characters</p>
              </div>
              <div className="space-y-1.5">
                <Label>Meta Description</Label>
                <Textarea
                  placeholder="Short description for search results (150–160 chars)"
                  value={form.metaDescription}
                  onChange={(e) => setForm((f) => ({ ...f, metaDescription: e.target.value }))}
                  rows={3}
                  className="resize-none"
                />
                <p className="text-[11px] text-muted-foreground">{form.metaDescription.length}/160 characters</p>
              </div>
              <div className="space-y-1.5">
                <Label>OG Image URL</Label>
                <Input
                  placeholder="https://… (Open Graph social preview image)"
                  value={form.ogImageUrl}
                  onChange={(e) => setForm((f) => ({ ...f, ogImageUrl: e.target.value }))}
                />
              </div>
              <div className="space-y-1.5">
                <Label>Canonical URL</Label>
                <Input
                  placeholder="https://… (optional, for duplicate content)"
                  value={form.canonicalUrl}
                  onChange={(e) => setForm((f) => ({ ...f, canonicalUrl: e.target.value }))}
                />
              </div>
              {/* Preview card */}
              <div className="rounded-xl border bg-gray-50 dark:bg-gray-700/50 p-4 space-y-1">
                <p className="text-xs font-medium text-muted-foreground uppercase tracking-wide">Search Preview</p>
                <p className="text-sm font-medium text-blue-700 truncate">{form.metaTitle || form.title || "Page Title"}</p>
                <p className="text-[11px] text-green-700 truncate">https://yoursite.com/{form.canonicalUrl || "…"}</p>
                <p className="text-xs text-muted-foreground line-clamp-2">{form.metaDescription || "No description set."}</p>
              </div>
            </TabsContent>

            {/* ── Publish Tab ── */}
            <TabsContent value="publish" className="space-y-4 mt-0">
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Status</Label>
                  <Select value={form.status} onValueChange={(v) => setForm((f) => ({ ...f, status: v as CmsStatus }))}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="draft">Draft</SelectItem>
                      <SelectItem value="published">Published</SelectItem>
                      <SelectItem value="archived">Archived</SelectItem>
                      <SelectItem value="scheduled">Scheduled</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <div className="space-y-1.5">
                  <Label>Category</Label>
                  <Select
                    value={form.categoryId || "none"}
                    onValueChange={(v) => setForm((f) => ({ ...f, categoryId: v === "none" ? "" : v }))}
                  >
                    <SelectTrigger><SelectValue placeholder="No category" /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">No category</SelectItem>
                      {categories.map((c) => (
                        <SelectItem key={c.id} value={c.id}>{c.name}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>
              <div className="space-y-1.5">
                <Label>Schedule At</Label>
                <Input
                  type="datetime-local"
                  value={form.scheduledAt}
                  onChange={(e) => setForm((f) => ({ ...f, scheduledAt: e.target.value, status: e.target.value ? "scheduled" : f.status }))}
                />
                <p className="text-[11px] text-muted-foreground">Set a future date/time to auto-publish. Clears to remove schedule.</p>
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label>Sort Order</Label>
                  <Input
                    type="number"
                    value={form.sortOrder}
                    onChange={(e) => setForm((f) => ({ ...f, sortOrder: Number(e.target.value) }))}
                    placeholder="0"
                  />
                  <p className="text-[11px] text-muted-foreground">Lower = higher priority</p>
                </div>
                <div className="space-y-1.5">
                  <Label>Featured</Label>
                  <div className="flex items-center gap-2 pt-2">
                    <Switch
                      checked={form.isFeatured}
                      onCheckedChange={(v) => setForm((f) => ({ ...f, isFeatured: v }))}
                    />
                    <span className="text-sm text-muted-foreground">{form.isFeatured ? "Featured ★" : "Not featured"}</span>
                  </div>
                </div>
              </div>
            </TabsContent>
          </Tabs>

          <DialogFooter className="gap-2 pt-2">
            <Button variant="outline" onClick={() => setDialogOpen(false)}>Cancel</Button>
            <Button
              className="bg-[#1e3a5f] hover:bg-[#162d4a] text-white"
              onClick={handleSave}
              disabled={saving}
            >
              {saving ? "Saving…" : editItem ? "Save Changes" : "Create Draft"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Media Picker */}
      <MediaPickerDialog
        open={mediaPickerOpen}
        onOpenChange={setMediaPickerOpen}
        media={media}
        onPick={handleImagePick}
      />

      {/* Revision Drawer */}
      <RevisionDrawer
        open={revDrawerOpen}
        onOpenChange={setRevDrawerOpen}
        contentId={revContentId}
        onRestored={fetchItems}
      />

      {/* CSV Column Mapping Dialog */}
      <CsvColumnMappingDialog
        open={csvMappingOpen}
        sourceHeaders={csvSourceHeaders}
        mapping={csvColumnMapping}
        onMappingChange={setCsvColumnMapping}
        onProceed={handleMappingProceed}
        onCancel={() => setCsvMappingOpen(false)}
      />

      {/* Import Progress Dialog — shown while import is in flight */}
      <Dialog open={importProgress !== null} onOpenChange={() => {}}>
        <DialogContent className="max-w-md" onPointerDownOutside={(e) => e.preventDefault()}>
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload size={16} className="text-[#1e3a5f] dark:text-blue-300" /> Importing CSV…
            </DialogTitle>
          </DialogHeader>
          {importProgress && (
            <div className="space-y-4 py-1">
              {/* Progress bar */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">
                    {importProgress.current} of {importProgress.total} rows processed
                  </span>
                  <span className="font-semibold text-[#1e3a5f] dark:text-blue-300">
                    {importProgress.total > 0 ? Math.round((importProgress.current / importProgress.total) * 100) : 0}%
                  </span>
                </div>
                <div className="w-full h-2.5 bg-gray-100 dark:bg-gray-700 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300 bg-[#1e3a5f]"
                    style={{ width: importProgress.total > 0 ? `${(importProgress.current / importProgress.total) * 100}%` : "0%" }}
                  />
                </div>
              </div>
              {/* Live counters */}
              <div className="grid grid-cols-3 gap-2">
                <div className="bg-green-50 border border-green-200 rounded-lg p-2.5 text-center">
                  <p className="text-lg font-bold text-green-700">{importProgress.created}</p>
                  <p className="text-[11px] text-green-600">Created</p>
                </div>
                <div className="bg-blue-50 border border-blue-200 rounded-lg p-2.5 text-center">
                  <p className="text-lg font-bold text-blue-700">{importProgress.updated}</p>
                  <p className="text-[11px] text-blue-600">Updated</p>
                </div>
                <div className={`rounded-lg p-2.5 text-center border ${importProgress.errors.length > 0 ? "bg-red-50 border-red-200" : "bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700"}`}>
                  <p className={`text-lg font-bold ${importProgress.errors.length > 0 ? "text-red-700" : "text-gray-500 dark:text-gray-300"}`}>{importProgress.errors.length}</p>
                  <p className={`text-[11px] ${importProgress.errors.length > 0 ? "text-red-600" : "text-gray-400 dark:text-gray-300"}`}>Errors</p>
                </div>
              </div>
              {/* Live error list */}
              {importProgress.errors.length > 0 && (
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">Row Errors (so far)</p>
                  <div className="border rounded-xl divide-y overflow-hidden max-h-36 overflow-y-auto">
                    {importProgress.errors.map((err, i) => (
                      <div key={i} className="flex items-start gap-2.5 px-3 py-2 bg-red-50/50">
                        <AlertCircle size={13} className="text-red-500 shrink-0 mt-0.5" />
                        <span className="text-xs">
                          <span className="font-semibold text-red-700">Row {err.row}:</span>{" "}
                          <span className="text-gray-700 dark:text-gray-300">{err.message}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {/* Cancel button */}
              <div className="flex justify-end pt-1">
                <Button
                  variant="outline"
                  size="sm"
                  className="h-8 gap-1.5 text-sm border-red-200 text-red-600 hover:bg-red-50 hover:text-red-700"
                  onClick={handleCancelImport}
                >
                  <X size={13} /> Cancel Import
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

      {/* Import Results Dialog */}
      <Dialog open={importResult !== null} onOpenChange={(v) => { if (!v) { setImportResult(null); setImportCsvText(""); } }}>
        <DialogContent className="max-w-lg max-h-[80vh] flex flex-col">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Upload size={16} className="text-[#1e3a5f] dark:text-blue-300" /> Import Results
            </DialogTitle>
          </DialogHeader>
          {importResult && (
            <div className="flex-1 overflow-y-auto space-y-4 py-1">
              {/* Summary */}
              <div className="grid grid-cols-2 gap-3">
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 flex items-center gap-2.5">
                  <CheckCircle2 size={18} className="text-green-600 shrink-0" />
                  <div>
                    <p className="text-lg font-bold leading-none text-green-700">{importResult.created + importResult.updated}</p>
                    <p className="text-[11px] text-green-600 mt-0.5">
                      {importResult.created} created · {importResult.updated} updated
                    </p>
                  </div>
                </div>
                <div className={`rounded-xl p-3 flex items-center gap-2.5 border ${importResult.errors.length > 0 ? "bg-red-50 border-red-200" : "bg-gray-50 dark:bg-gray-700/50 border-gray-200 dark:border-gray-700"}`}>
                  <AlertCircle size={18} className={importResult.errors.length > 0 ? "text-red-600 shrink-0" : "text-gray-400 dark:text-gray-300 shrink-0"} />
                  <div>
                    <p className={`text-lg font-bold leading-none ${importResult.errors.length > 0 ? "text-red-700" : "text-gray-500 dark:text-gray-300"}`}>{importResult.errors.length}</p>
                    <p className={`text-[11px] mt-0.5 ${importResult.errors.length > 0 ? "text-red-600" : "text-gray-400 dark:text-gray-300"}`}>
                      {importResult.errors.length === 1 ? "row error" : "row errors"}
                    </p>
                  </div>
                </div>
              </div>
              {/* Errors */}
              {importResult.errors.length > 0 && (
                <div className="space-y-1.5">
                  <p className="text-xs font-semibold text-muted-foreground uppercase tracking-wide">
                    Row Errors — fix these in your CSV and re-import
                  </p>
                  <div className="border rounded-xl divide-y overflow-hidden">
                    {importResult.errors.map((err, i) => (
                      <div key={i} className="flex items-start gap-2.5 px-3 py-2.5 bg-red-50/50">
                        <AlertCircle size={13} className="text-red-500 shrink-0 mt-0.5" />
                        <span className="text-xs leading-relaxed">
                          <span className="font-semibold text-red-700">Row {err.row}</span>
                          {err.field && (
                            <>
                              {" · "}
                              <code className="bg-red-100 text-red-800 rounded px-1 py-0.5 font-mono text-[10px]">
                                {err.field}
                              </code>
                            </>
                          )}
                          <span className="text-gray-500 dark:text-gray-300 mx-1">—</span>
                          <span className="text-gray-700 dark:text-gray-300">{err.message}</span>
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
              {importResult.errors.length === 0 && (
                <p className="text-sm text-muted-foreground text-center py-2">All rows imported successfully.</p>
              )}
            </div>
          )}
          <DialogFooter className="flex-col-reverse sm:flex-row gap-2">
            {importResult && importResult.errors.length > 0 && (
              <Button
                variant="outline"
                className="gap-1.5 border-red-200 text-red-700 hover:bg-red-50 hover:text-red-800"
                onClick={downloadFailedRows}
              >
                <Download size={14} /> Download failed rows
              </Button>
            )}
            <Button variant="outline" onClick={() => { setImportResult(null); setImportCsvText(""); }}>Close</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}
