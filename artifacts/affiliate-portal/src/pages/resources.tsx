import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { Download, ExternalLink, FileText, Image, Video, Mail, Layout, Search, RefreshCw, FolderOpen } from "lucide-react";

const CATEGORIES = [
  { value: "document",       label: "Document",       icon: FileText, iconBg: "bg-blue-50",   iconColor: "text-blue-500",   pill: "bg-blue-50 text-blue-700" },
  { value: "banner",         label: "Banner / Image", icon: Image,    iconBg: "bg-violet-50", iconColor: "text-violet-500", pill: "bg-violet-50 text-violet-700" },
  { value: "video",          label: "Video",          icon: Video,    iconBg: "bg-red-50",    iconColor: "text-red-500",    pill: "bg-red-50 text-red-700" },
  { value: "email_template", label: "Email Template", icon: Mail,     iconBg: "bg-emerald-50",iconColor: "text-emerald-500",pill: "bg-emerald-50 text-emerald-700" },
  { value: "template",       label: "Template",       icon: Layout,   iconBg: "bg-amber-50",  iconColor: "text-amber-500",  pill: "bg-amber-50 text-amber-700" },
];

function getCat(value: string) {
  return CATEGORIES.find(c => c.value === value) ?? { label: value, icon: FileText, iconBg: "bg-slate-50", iconColor: "text-slate-500", pill: "bg-slate-100 text-slate-600" };
}

async function downloadResource(resource: any) {
  if (!resource.fileUrl) return;
  try {
    const res = await fetch(resource.fileUrl);
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url; a.download = resource.fileName || resource.title; a.click();
    URL.revokeObjectURL(url);
  } catch { window.open(resource.fileUrl, "_blank"); }
}

export default function Resources() {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading]     = useState(true);
  const [search, setSearch]       = useState("");
  const [catFilter, setCatFilter] = useState("all");

  async function load() {
    setLoading(true);
    try { const r = await fetch("/api/affiliate/me/resources"); if (r.ok) setResources(await r.json()); }
    catch { /* ignore */ }
    finally { setLoading(false); }
  }
  useEffect(() => { load(); }, []);

  const filtered = resources.filter(r =>
    (catFilter === "all" || r.category === catFilter) &&
    (r.title.toLowerCase().includes(search.toLowerCase()) || (r.description ?? "").toLowerCase().includes(search.toLowerCase()))
  );

  const counts = CATEGORIES.map(c => ({ ...c, count: resources.filter(r => r.category === c.value).length }));

  return (
    <div className="space-y-6">
      {/* Hero */}
      <div className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-indigo-950 to-slate-900 px-8 py-8">
        <div className="pointer-events-none absolute -top-20 -right-20 h-80 w-80 rounded-full bg-indigo-600/20 blur-3xl" />
        <div className="relative flex items-start justify-between gap-4 flex-wrap">
          <div>
            <p className="text-indigo-300 text-sm font-medium mb-1">Marketing kit 📦</p>
            <h1 className="text-2xl font-bold text-white">Resources</h1>
            <p className="text-slate-400 text-sm mt-1">Banners, documents, and templates to promote EdvixPro.</p>
          </div>
          <Button variant="outline" size="sm" onClick={load}
            className="border-white/20 text-white hover:bg-white/10 rounded-xl gap-2 bg-transparent">
            <RefreshCw className="h-4 w-4" /> Refresh
          </Button>
        </div>
      </div>

      <div className="px-8 pb-8 space-y-5">
        {/* Filters */}
        <div className="flex flex-col sm:flex-row gap-3 items-start sm:items-center">
          <div className="relative">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <Input className="pl-9 rounded-xl border-slate-200 w-64 bg-white" placeholder="Search resources…" value={search} onChange={e => setSearch(e.target.value)} />
          </div>
          <div className="flex flex-wrap gap-2">
            <button onClick={() => setCatFilter("all")}
              className={`px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${catFilter === "all" ? "bg-indigo-600 text-white shadow-sm" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
              All ({resources.length})
            </button>
            {counts.filter(c => c.count > 0).map(c => {
              const Icon = c.icon;
              return (
                <button key={c.value} onClick={() => setCatFilter(c.value)}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all ${catFilter === c.value ? "bg-indigo-600 text-white shadow-sm" : "bg-white border border-slate-200 text-slate-600 hover:bg-slate-50"}`}>
                  <Icon size={11} />{c.label} ({c.count})
                </button>
              );
            })}
          </div>
        </div>

        {/* Grid */}
        {loading ? (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {[1,2,3,4,5,6].map(i => <Skeleton key={i} className="h-44 rounded-2xl" />)}
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center">
            <div className="h-16 w-16 rounded-2xl bg-slate-100 flex items-center justify-center mb-4">
              <FolderOpen className="h-8 w-8 text-slate-300" />
            </div>
            <p className="text-sm font-medium text-slate-500">
              {resources.length === 0 ? "No resources available yet" : "No resources match your search"}
            </p>
            <p className="text-xs text-slate-400 mt-1">Check back soon for new marketing materials</p>
          </div>
        ) : (
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
            {filtered.map(r => {
              const cat = getCat(r.category);
              const Icon = cat.icon;
              return (
                <Card key={r.id} className="border-0 shadow-sm shadow-slate-200/80 rounded-2xl hover:shadow-md hover:shadow-slate-200 transition-all flex flex-col overflow-hidden group">
                  <CardContent className="p-5 flex flex-col flex-1">
                    <div className="flex items-start gap-3 mb-3">
                      <div className={`flex h-10 w-10 items-center justify-center rounded-xl ${cat.iconBg} flex-shrink-0 group-hover:scale-105 transition-transform`}>
                        <Icon className={`h-5 w-5 ${cat.iconColor}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-slate-800 leading-snug">{r.title}</p>
                        <span className={`inline-block text-[10px] font-semibold px-2 py-0.5 rounded-full mt-1 ${cat.pill}`}>{cat.label}</span>
                      </div>
                    </div>
                    {r.description && (
                      <p className="text-xs text-slate-400 leading-relaxed mb-3 flex-1">{r.description}</p>
                    )}
                    {r.fileName && (
                      <p className="text-[10px] text-slate-400 mb-3 flex items-center gap-1">
                        <FileText size={10} className="flex-shrink-0" />{r.fileName}
                      </p>
                    )}
                    <div className="flex gap-2 mt-auto">
                      {r.fileUrl ? (
                        <>
                          <Button size="sm" onClick={() => downloadResource(r)}
                            className="flex-1 h-8 text-xs bg-indigo-600 hover:bg-indigo-700 rounded-xl gap-1.5">
                            <Download className="h-3.5 w-3.5" /> Download
                          </Button>
                          <Button size="sm" variant="outline" className="h-8 w-8 p-0 rounded-xl border-slate-200" asChild>
                            <a href={r.fileUrl} target="_blank" rel="noopener noreferrer">
                              <ExternalLink size={13} />
                            </a>
                          </Button>
                        </>
                      ) : (
                        <Button size="sm" variant="outline" className="flex-1 h-8 text-xs rounded-xl" disabled>
                          No file attached
                        </Button>
                      )}
                    </div>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
