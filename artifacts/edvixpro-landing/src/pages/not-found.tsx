import { Link } from "wouter";
import { School, ArrowLeft, Search } from "lucide-react";

const PURPLE = "#5b21b6";
const CYAN = "#06b6d4";

export default function NotFound() {
  return (
    <div className="min-h-screen flex flex-col" style={{ background: "#0f0720" }}>
      {/* Nav */}
      <nav className="border-b px-6 py-4 flex items-center justify-between"
        style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        <Link href="/" className="flex items-center gap-2">
          <div className="w-8 h-8 rounded-xl flex items-center justify-center" style={{ background: `${PURPLE}55` }}>
            <School size={15} className="text-white" />
          </div>
          <span className="font-black text-base tracking-wider text-white uppercase">EdvixPro</span>
        </Link>
      </nav>

      {/* Main */}
      <div className="flex-1 flex flex-col items-center justify-center px-6 text-center">
        <div className="w-20 h-20 rounded-3xl flex items-center justify-center mb-8"
          style={{ background: "rgba(91,33,182,0.15)", border: "1px solid rgba(91,33,182,0.3)" }}>
          <Search size={36} className="text-purple-400" />
        </div>

        <p className="text-7xl font-black mb-4" style={{ color: PURPLE }}>404</p>
        <h1 className="text-2xl font-black text-white mb-3">Page Not Found</h1>
        <p className="text-white/50 text-sm max-w-sm mb-10">
          The page you're looking for doesn't exist or may have been moved.
        </p>

        <div className="flex flex-col sm:flex-row gap-3">
          <Link href="/"
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-black text-white transition-all hover:-translate-y-0.5"
            style={{ background: PURPLE }}>
            <ArrowLeft size={15} /> Back to Home
          </Link>
          <Link href="/contact"
            className="flex items-center gap-2 px-6 py-3 rounded-xl text-sm font-semibold transition-all hover:-translate-y-0.5"
            style={{ background: "rgba(255,255,255,0.05)", color: "rgba(255,255,255,0.7)", border: "1px solid rgba(255,255,255,0.1)" }}>
            Contact Support
          </Link>
        </div>
      </div>

      {/* Footer */}
      <footer className="border-t py-6 text-center" style={{ borderColor: "rgba(255,255,255,0.06)" }}>
        <p className="text-xs text-white/25">&copy; {new Date().getFullYear()} EdvixPro. All rights reserved.</p>
      </footer>
    </div>
  );
}
