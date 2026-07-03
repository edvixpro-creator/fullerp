import { useState, useEffect } from "react";
import { Link } from "wouter";
import { School, ArrowLeft } from "lucide-react";

const PURPLE = "#5b21b6";

function simpleMarkdown(md: string): string {
  return md
    .replace(/^### (.+)$/gm, '<h3 class="text-lg font-bold text-white mt-8 mb-2">$1</h3>')
    .replace(/^## (.+)$/gm, '<h2 class="text-2xl font-black text-white mt-10 mb-3">$1</h2>')
    .replace(/^# (.+)$/gm, '<h1 class="text-3xl font-black text-white mt-10 mb-4">$1</h1>')
    .replace(/\*\*(.+?)\*\*/g, '<strong class="text-white font-semibold">$1</strong>')
    .replace(/\*(.+?)\*/g, '<em class="text-white/70">$1</em>')
    .replace(/^- (.+)$/gm, '<li class="ml-4 list-disc text-white/60 text-sm leading-relaxed">$1</li>')
    .replace(/^(?!<[h|l])(.+)$/gm, (line) => line.trim() ? `<p class="text-white/60 text-sm leading-relaxed">${line}</p>` : "");
}

interface PageData {
  title: string;
  body: string;
  metaTitle?: string;
  metaDescription?: string;
}

export default function CmsContentPage({ pageKey }: { pageKey: string }) {
  const [page, setPage] = useState<PageData | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch("/api/public/cms/page-settings")
      .then(r => r.ok ? r.json() : {})
      .then(d => {
        const data = d?.[pageKey];
        setPage(data ?? null);
      })
      .catch(() => setPage(null))
      .finally(() => setLoading(false));
  }, [pageKey]);

  return (
    <div className="min-h-screen" style={{ background: "#0f0720" }}>
      {/* Nav */}
      <nav className="sticky top-0 z-50 border-b px-6 py-4 flex items-center justify-between"
        style={{ background: "rgba(15,7,32,0.95)", borderColor: "rgba(255,255,255,0.06)", backdropFilter: "blur(12px)" }}>
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${PURPLE}55` }}>
            <School size={15} className="text-white" />
          </div>
          <span className="font-black text-base tracking-wider text-white uppercase">EdvixPro</span>
        </Link>
        <Link href="/" className="flex items-center gap-1.5 text-sm text-white/50 hover:text-white transition-colors">
          <ArrowLeft size={14} /> Back to Home
        </Link>
      </nav>

      {/* Content */}
      <div className="max-w-3xl mx-auto px-6 py-16">
        {loading ? (
          <div className="space-y-4">
            {[1, 2, 3, 4, 5].map(i => (
              <div key={i} className="h-4 rounded animate-pulse" style={{ background: "rgba(255,255,255,0.06)", width: `${60 + i * 8}%` }} />
            ))}
          </div>
        ) : !page ? (
          <div className="text-center py-20">
            <p className="text-white/40 text-lg">Page not found.</p>
            <Link href="/" className="mt-4 inline-block text-sm text-purple-400 hover:text-purple-300">← Back to home</Link>
          </div>
        ) : (
          <>
            <h1 className="text-4xl font-black text-white mb-2">{page.title}</h1>
            <div className="w-12 h-1 rounded-full mb-10" style={{ background: PURPLE }} />
            <div
              className="space-y-2 prose-sm"
              dangerouslySetInnerHTML={{ __html: simpleMarkdown(page.body ?? "") }}
            />
          </>
        )}
      </div>

      {/* Footer */}
      <footer className="border-t py-8 text-center" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        <p className="text-xs text-white/25">&copy; {new Date().getFullYear()} EdvixPro. All rights reserved.</p>
        <div className="flex justify-center gap-5 mt-2">
          <Link href="/privacy" className="text-xs text-white/25 hover:text-white transition-colors">Privacy Policy</Link>
          <Link href="/terms" className="text-xs text-white/25 hover:text-white transition-colors">Terms of Service</Link>
        </div>
      </footer>
    </div>
  );
}
