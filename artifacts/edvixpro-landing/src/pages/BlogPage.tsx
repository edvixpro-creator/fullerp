import { useState, useEffect, useRef } from "react";
import { Link } from "wouter";
import { motion, useInView } from "framer-motion";
import {
  Calendar, User, Eye, Tag, ArrowRight, Search, BookOpen,
  School, Sparkles, Clock, TrendingUp, ChevronRight,
} from "lucide-react";
import { listPublishedContent, type CmsItem } from "@/lib/cms";

const PURPLE      = "#5b21b6";
const PURPLE_MID  = "#7c3aed";
const PURPLE_DARK = "#3b0764";
const CYAN        = "#06b6d4";

function FadeUp({ children, delay = 0, className = "" }: { children: React.ReactNode; delay?: number; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const inView = useInView(ref, { once: true, margin: "-50px" });
  return (
    <motion.div ref={ref} className={className}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.55, delay, ease: [0.22, 1, 0.36, 1] }}>
      {children}
    </motion.div>
  );
}

function FloatBlob({ size, color, style, delay = 0 }: { size: number; color: string; style?: React.CSSProperties; delay?: number }) {
  return (
    <motion.div className="absolute pointer-events-none rounded-full"
      style={{ width: size, height: size, background: color, filter: "blur(80px)", opacity: 0.35, ...style }}
      animate={{ y: [0, -20, 0], scale: [1, 1.05, 1] }}
      transition={{ duration: 9 + delay, repeat: Infinity, ease: "easeInOut", delay }} />
  );
}

function formatDate(iso: string | null) {
  if (!iso) return "";
  return new Date(iso).toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

function readingTime(excerpt: string) {
  const words = (excerpt || "").split(/\s+/).length;
  return Math.max(1, Math.ceil(words / 200));
}

/* ── Navbar ── */
function Navbar() {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const fn = () => setScrolled(window.scrollY > 20);
    window.addEventListener("scroll", fn);
    return () => window.removeEventListener("scroll", fn);
  }, []);
  return (
    <nav className="fixed top-0 left-0 right-0 z-50 transition-all"
      style={{
        background: scrolled ? "rgba(10,4,24,0.95)" : "transparent",
        backdropFilter: scrolled ? "blur(18px)" : "none",
        borderBottom: scrolled ? "1px solid rgba(255,255,255,0.07)" : "none",
      }}>
      <div className="max-w-7xl mx-auto px-6 h-16 flex items-center justify-between">
        <Link href="/" className="flex items-center gap-2.5 group">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center shrink-0" style={{ background: `${PURPLE}55` }}>
            <School size={15} className="text-white" />
          </div>
          <span className="font-black text-base tracking-wider text-white uppercase">EdvixPro</span>
        </Link>
        <div className="flex items-center gap-5">
          <Link href="/" className="text-sm text-white/60 hover:text-white transition-colors hidden sm:flex items-center gap-1.5">
            <ChevronRight size={13} className="rotate-180" /> Home
          </Link>
          <a href="/#pricing"
            className="text-sm font-black text-white px-5 py-2 rounded-xl transition-all hover:brightness-110 hover:shadow-lg"
            style={{ background: `linear-gradient(135deg, ${PURPLE_MID}, ${CYAN})` }}>
            Get Started Free
          </a>
        </div>
      </div>
    </nav>
  );
}

/* ── Featured Card ── */
function FeaturedCard({ post }: { post: CmsItem }) {
  const mins = readingTime(post.excerpt);
  return (
    <Link href={`/blog/${post.id}`}>
      <motion.div
        initial={{ opacity: 0, y: 32 }} animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}
        className="group relative rounded-3xl overflow-hidden cursor-pointer"
        style={{ border: "1px solid rgba(255,255,255,0.1)" }}
        whileHover={{ scale: 1.005 }}>
        <div className="md:flex min-h-[400px]">
          {/* Left: image / placeholder */}
          <div className="md:w-[52%] relative overflow-hidden min-h-[260px] md:min-h-0"
            style={{ background: `linear-gradient(135deg, ${PURPLE_DARK}, ${PURPLE_MID})` }}>
            {post.coverImageUrl ? (
              <img src={post.coverImageUrl} alt={post.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-700 absolute inset-0" />
            ) : (
              <div className="absolute inset-0 flex items-center justify-center">
                <FloatBlob size={300} color="#a855f7" style={{ top: -50, left: -50 }} delay={0} />
                <FloatBlob size={200} color={CYAN} style={{ bottom: -30, right: -30 }} delay={2} />
                <BookOpen size={60} className="relative z-10 text-white/20" />
              </div>
            )}
            {/* gradient overlay */}
            <div className="absolute inset-0 bg-gradient-to-r from-transparent to-black/40 hidden md:block" />
          </div>

          {/* Right: content */}
          <div className="md:w-[48%] p-8 md:p-10 flex flex-col justify-center"
            style={{ background: "rgba(255,255,255,0.03)" }}>
            <div className="flex items-center gap-2 mb-4">
              <span className="flex items-center gap-1.5 text-xs font-black uppercase tracking-widest px-3 py-1 rounded-full"
                style={{ background: `${CYAN}20`, color: CYAN }}>
                <Sparkles size={10} /> Featured
              </span>
              {post.tags && post.tags.split(",").slice(0, 1).map(t => t.trim()).filter(Boolean).map(tag => (
                <span key={tag} className="text-xs font-semibold px-2.5 py-1 rounded-full"
                  style={{ background: "rgba(255,255,255,0.07)", color: "rgba(255,255,255,0.5)" }}>
                  {tag}
                </span>
              ))}
            </div>
            <h2 className="text-2xl md:text-3xl font-black text-white leading-tight mb-3 group-hover:text-cyan-300 transition-colors">
              {post.title}
            </h2>
            {post.excerpt && (
              <p className="text-sm leading-relaxed mb-6 line-clamp-3" style={{ color: "rgba(255,255,255,0.5)" }}>
                {post.excerpt}
              </p>
            )}
            <div className="flex items-center gap-4 mb-6" style={{ color: "rgba(255,255,255,0.35)" }}>
              {post.author && (
                <span className="flex items-center gap-1.5 text-xs">
                  <User size={12} /> {post.author}
                </span>
              )}
              {post.publishedAt && (
                <span className="flex items-center gap-1.5 text-xs">
                  <Calendar size={12} /> {formatDate(post.publishedAt)}
                </span>
              )}
              <span className="flex items-center gap-1.5 text-xs">
                <Clock size={12} /> {mins} min read
              </span>
            </div>
            <span className="inline-flex items-center gap-2 text-sm font-black group-hover:gap-3 transition-all" style={{ color: CYAN }}>
              Read Article <ArrowRight size={15} />
            </span>
          </div>
        </div>
      </motion.div>
    </Link>
  );
}

/* ── Blog Card ── */
const CARD_ACCENTS = [PURPLE_MID, CYAN, "#10b981", "#f59e0b", "#ec4899", "#6366f1"];

function BlogCard({ item, index }: { item: CmsItem; index: number }) {
  const accent = CARD_ACCENTS[index % CARD_ACCENTS.length];
  const mins = readingTime(item.excerpt);
  return (
    <FadeUp delay={index * 0.07}>
      <Link href={`/blog/${item.id}`}>
        <motion.div className="group h-full rounded-2xl overflow-hidden cursor-pointer"
          style={{ background: "rgba(255,255,255,0.035)", border: "1px solid rgba(255,255,255,0.08)" }}
          whileHover={{ y: -4, boxShadow: `0 20px 50px ${accent}22` }}
          transition={{ duration: 0.25 }}>
          {/* Cover */}
          <div className="relative overflow-hidden" style={{ aspectRatio: "16/9" }}>
            {item.coverImageUrl ? (
              <img src={item.coverImageUrl} alt={item.title}
                className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
            ) : (
              <div className="w-full h-full flex items-center justify-center"
                style={{ background: `linear-gradient(135deg, ${accent}18, ${accent}08)` }}>
                <BookOpen size={36} style={{ color: `${accent}40` }} />
              </div>
            )}
            {/* accent bar at top */}
            <div className="absolute top-0 left-0 right-0 h-0.5" style={{ background: accent }} />
          </div>

          {/* Body */}
          <div className="p-5">
            {item.tags && (
              <div className="flex flex-wrap gap-1.5 mb-3">
                {item.tags.split(",").slice(0, 2).map(t => t.trim()).filter(Boolean).map(tag => (
                  <span key={tag} className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wide px-2 py-0.5 rounded-full"
                    style={{ background: `${accent}18`, color: accent }}>
                    <Tag size={8} /> {tag}
                  </span>
                ))}
              </div>
            )}
            <h3 className="font-black text-white text-base leading-snug mb-2.5 line-clamp-2 group-hover:text-cyan-300 transition-colors">
              {item.title}
            </h3>
            {item.excerpt && (
              <p className="text-xs leading-relaxed line-clamp-3 mb-4" style={{ color: "rgba(255,255,255,0.4)" }}>
                {item.excerpt}
              </p>
            )}
            <div className="flex items-center justify-between pt-3.5" style={{ borderTop: "1px solid rgba(255,255,255,0.06)" }}>
              <div className="flex items-center gap-3" style={{ color: "rgba(255,255,255,0.3)" }}>
                {item.author && (
                  <span className="flex items-center gap-1 text-[10px]"><User size={10} /> {item.author}</span>
                )}
                {item.publishedAt && (
                  <span className="flex items-center gap-1 text-[10px]"><Calendar size={10} /> {formatDate(item.publishedAt)}</span>
                )}
              </div>
              <div className="flex items-center gap-2" style={{ color: "rgba(255,255,255,0.25)" }}>
                <span className="flex items-center gap-1 text-[10px]"><Clock size={10} /> {mins}m</span>
                <span className="flex items-center gap-1 text-[10px]"><Eye size={10} /> {item.viewCount}</span>
              </div>
            </div>
          </div>
        </motion.div>
      </Link>
    </FadeUp>
  );
}

/* ── Skeleton ── */
function BlogSkeleton({ i }: { i: number }) {
  return (
    <div className="rounded-2xl overflow-hidden animate-pulse" style={{ background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.06)" }}>
      <div style={{ aspectRatio: "16/9", background: "rgba(255,255,255,0.06)" }} />
      <div className="p-5 space-y-3">
        <div className="h-3 rounded-full w-1/4" style={{ background: `rgba(255,255,255,0.07)` }} />
        <div className="h-4 rounded-full w-5/6" style={{ background: `rgba(255,255,255,0.07)` }} />
        <div className="h-4 rounded-full w-3/5" style={{ background: `rgba(255,255,255,0.07)` }} />
        <div className="h-3 rounded-full w-full" style={{ background: `rgba(255,255,255,0.04)` }} />
        <div className="h-3 rounded-full w-4/5" style={{ background: `rgba(255,255,255,0.04)` }} />
        <div className="flex justify-between pt-2">
          <div className="h-2.5 rounded-full w-1/3" style={{ background: `rgba(255,255,255,0.05)` }} />
          <div className="h-2.5 rounded-full w-1/5" style={{ background: `rgba(255,255,255,0.05)` }} />
        </div>
      </div>
    </div>
  );
}

/* ── Page ── */
export default function BlogPage() {
  const [posts, setPosts] = useState<CmsItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");

  useEffect(() => {
    const prev = document.title;
    document.title = "Blog & Insights | EdvixPro";
    return () => { document.title = prev; };
  }, []);

  useEffect(() => {
    listPublishedContent("post").then(data => {
      setPosts(data);
      setLoading(false);
    });
  }, []);

  const filtered = search.trim()
    ? posts.filter(p =>
        p.title.toLowerCase().includes(search.toLowerCase()) ||
        p.excerpt.toLowerCase().includes(search.toLowerCase()) ||
        p.tags.toLowerCase().includes(search.toLowerCase())
      )
    : posts;

  const featured = !search ? (filtered.find(p => p.isFeatured) ?? filtered[0]) : null;
  const grid = featured ? filtered.filter(p => p.id !== featured.id) : filtered;

  return (
    <div className="min-h-screen" style={{ background: "#0a0418" }}>
      <Navbar />

      {/* ── Hero ── */}
      <div className="relative overflow-hidden pt-32 pb-24 text-center">
        <FloatBlob size={500} color="#7c3aed" style={{ top: -100, left: "20%", opacity: 0.25 }} delay={0} />
        <FloatBlob size={350} color={CYAN} style={{ top: 50, right: "10%", opacity: 0.18 }} delay={3} />
        <div className="relative z-10 max-w-3xl mx-auto px-6">
          <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7 }}>
            <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-widest mb-6"
              style={{ background: "rgba(124,58,237,0.2)", color: "#c084fc", border: "1px solid rgba(124,58,237,0.3)" }}>
              <TrendingUp size={12} /> EdvixPro Blog
            </div>
            <h1 className="text-4xl sm:text-6xl font-black text-white leading-tight mb-5">
              Insights &<br />
              <span style={{ background: `linear-gradient(135deg, ${PURPLE_MID}, ${CYAN})`, WebkitBackgroundClip: "text", WebkitTextFillColor: "transparent" }}>
                Updates
              </span>
            </h1>
            <p className="text-lg mb-10" style={{ color: "rgba(255,255,255,0.45)" }}>
              Expert guides, product news, and school management tips from the EdvixPro team.
            </p>

            {/* Search */}
            <div className="relative max-w-md mx-auto">
              <Search size={16} className="absolute left-4 top-1/2 -translate-y-1/2" style={{ color: "rgba(255,255,255,0.3)" }} />
              <input
                type="text"
                placeholder="Search articles…"
                value={search}
                onChange={e => setSearch(e.target.value)}
                className="w-full pl-11 pr-4 py-3.5 rounded-2xl text-sm text-white placeholder-white/30 outline-none transition-all"
                style={{
                  background: "rgba(255,255,255,0.07)",
                  border: "1px solid rgba(255,255,255,0.12)",
                }}
              />
            </div>
          </motion.div>
        </div>
      </div>

      {/* ── Content ── */}
      <div className="max-w-7xl mx-auto px-6 pb-24">
        {loading ? (
          <>
            {/* Featured skeleton */}
            <div className="rounded-3xl overflow-hidden mb-14 animate-pulse" style={{ minHeight: 360, background: "rgba(255,255,255,0.04)", border: "1px solid rgba(255,255,255,0.07)" }} />
            <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
              {Array(6).fill(0).map((_, i) => <BlogSkeleton key={i} i={i} />)}
            </div>
          </>
        ) : filtered.length === 0 ? (
          <div className="text-center py-32">
            <div className="w-20 h-20 rounded-3xl mx-auto flex items-center justify-center mb-6" style={{ background: "rgba(255,255,255,0.05)" }}>
              <BookOpen size={32} style={{ color: "rgba(255,255,255,0.2)" }} />
            </div>
            <p className="font-bold text-white text-xl mb-2">
              {search ? "No results found" : "Coming soon"}
            </p>
            <p className="text-sm" style={{ color: "rgba(255,255,255,0.35)" }}>
              {search ? "Try a different search term." : "We're working on some great content. Check back soon!"}
            </p>
          </div>
        ) : (
          <>
            {/* Featured */}
            {featured && (
              <div className="mb-14">
                <FeaturedCard post={featured} />
              </div>
            )}

            {/* Grid */}
            {grid.length > 0 && (
              <>
                {featured && (
                  <div className="flex items-center gap-3 mb-8">
                    <h2 className="text-sm font-black uppercase tracking-widest" style={{ color: "rgba(255,255,255,0.35)" }}>
                      All Articles
                    </h2>
                    <div className="flex-1 h-px" style={{ background: "rgba(255,255,255,0.07)" }} />
                    <span className="text-xs font-semibold px-3 py-1 rounded-full" style={{ background: "rgba(255,255,255,0.06)", color: "rgba(255,255,255,0.3)" }}>
                      {grid.length} article{grid.length !== 1 ? "s" : ""}
                    </span>
                  </div>
                )}
                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6">
                  {grid.map((item, i) => (
                    <BlogCard key={item.id} item={item} index={i} />
                  ))}
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* ── Footer ── */}
      <footer className="border-t py-10" style={{ borderColor: "rgba(255,255,255,0.07)", background: "rgba(0,0,0,0.3)" }}>
        <div className="max-w-7xl mx-auto px-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg flex items-center justify-center" style={{ background: `${PURPLE}55` }}>
              <School size={13} className="text-white" />
            </div>
            <span className="font-black uppercase tracking-wider text-sm text-white">EdvixPro</span>
          </Link>
          <p className="text-xs" style={{ color: "rgba(255,255,255,0.25)" }}>&copy; {new Date().getFullYear()} EdvixPro. All rights reserved.</p>
          <Link href="/" className="flex items-center gap-1.5 text-xs transition-colors hover:text-white" style={{ color: "rgba(255,255,255,0.35)" }}>
            <ChevronRight size={12} className="rotate-180" /> Back to home
          </Link>
        </div>
      </footer>
    </div>
  );
}
