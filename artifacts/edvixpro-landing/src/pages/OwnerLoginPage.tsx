import { Link } from "wouter";
import { Shield, ArrowRight, Lock, School } from "lucide-react";

const APP_ORIGIN = window.location.origin;

export default function OwnerLoginPage() {
  function handleLogin() {
    window.location.href = `${APP_ORIGIN}/app/sign-in`;
  }

  return (
    <div className="min-h-screen flex flex-col md:flex-row">
      {/* Left dark panel */}
      <div className="hidden md:flex md:w-[55%] relative overflow-hidden flex-col items-center justify-center select-none"
        style={{ background: "linear-gradient(145deg, #0a1628 0%, #0f2044 40%, #1a3060 80%, #0d1b38 100%)" }}>
        <style>{`
          @keyframes orb-pulse-b { 0%,100%{opacity:0.5;transform:scale(1)}50%{opacity:0.85;transform:scale(1.15)} }
          @keyframes orb-drift-b { 0%{transform:translate(0,0)}50%{transform:translate(25px,-18px)}100%{transform:translate(0,0)} }
          @keyframes grid-scroll-b { 0%{transform:translateY(0)}100%{transform:translateY(40px)} }
          @keyframes shield-pulse { 0%,100%{box-shadow:0 0 0 0 rgba(59,130,246,0.4)}50%{box-shadow:0 0 0 20px rgba(59,130,246,0)} }
        `}</style>
        <div style={{ position:"absolute",inset:0,opacity:0.08,backgroundImage:"radial-gradient(circle,rgba(255,255,255,0.6) 1px,transparent 1px)",backgroundSize:"32px 32px",animation:"grid-scroll-b 8s linear infinite" }} />
        <div style={{ position:"absolute",top:"-10%",left:"-5%",width:400,height:400,borderRadius:"50%",background:"radial-gradient(circle,#1d4ed855,transparent 70%)",animation:"orb-pulse-b 6s ease-in-out infinite,orb-drift-b 16s ease-in-out infinite" }} />
        <div style={{ position:"absolute",bottom:"-8%",right:"-4%",width:340,height:340,borderRadius:"50%",background:"radial-gradient(circle,#0369a144,transparent 70%)",animation:"orb-pulse-b 8s ease-in-out infinite 2s" }} />

        <div className="relative z-10 text-center px-12">
          <div className="flex justify-center mb-8">
            <div style={{ width:88,height:88,borderRadius:24,background:"rgba(59,130,246,0.15)",border:"2px solid rgba(59,130,246,0.35)",display:"flex",alignItems:"center",justifyContent:"center",animation:"shield-pulse 3s ease-in-out infinite" }}>
              <Shield size={40} color="#60a5fa" />
            </div>
          </div>
          <div style={{ display:"inline-flex",alignItems:"center",gap:6,background:"rgba(59,130,246,0.15)",border:"1.5px solid rgba(59,130,246,0.35)",borderRadius:999,padding:"6px 16px",marginBottom:20 }}>
            <Lock size={11} color="#93c5fd" />
            <span style={{ fontSize:11,fontWeight:700,color:"#93c5fd",letterSpacing:"0.08em" }}>SECURE ADMIN ACCESS</span>
          </div>
          <h2 style={{ fontSize:34,fontWeight:900,color:"white",lineHeight:1.2,marginBottom:12 }}>Platform Owner<br />Control Center</h2>
          <p style={{ fontSize:15,color:"rgba(255,255,255,0.45)",lineHeight:1.7,maxWidth:340,margin:"0 auto 32px" }}>
            Full access to all schools, subscriptions, affiliate management, and platform settings.
          </p>
          <div style={{ display:"flex",flexWrap:"wrap",gap:8,justifyContent:"center" }}>
            {["All Schools","Subscriptions","Affiliates","Platform Settings","Analytics"].map(f => (
              <span key={f} style={{ fontSize:11,fontWeight:600,color:"rgba(255,255,255,0.6)",background:"rgba(255,255,255,0.06)",border:"1px solid rgba(255,255,255,0.1)",borderRadius:999,padding:"4px 12px" }}>{f}</span>
            ))}
          </div>
        </div>

        <div style={{ position:"absolute",bottom:24,left:0,right:0,textAlign:"center" }}>
          <div style={{ display:"flex",alignItems:"center",justifyContent:"center",gap:6 }}>
            <School size={13} color="rgba(147,197,253,0.5)" />
            <span style={{ fontSize:12,color:"rgba(255,255,255,0.3)",fontWeight:500 }}>EdvixPro — Platform Administration</span>
          </div>
        </div>
      </div>

      {/* Right panel */}
      <div className="flex-1 flex flex-col items-center justify-center bg-white px-8 py-12">
        <div className="w-full max-w-sm">
          <div className="flex justify-end mb-10">
            <Link to="/" className="text-xs text-gray-400 hover:text-gray-600 transition-colors">← Home</Link>
          </div>

          <div className="space-y-6">
            <div>
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background:"#1e3a5f" }}>
                  <Shield size={18} color="white" />
                </div>
                <span className="text-xs font-bold text-blue-700 uppercase tracking-widest">Owner Portal</span>
              </div>
              <h1 className="text-2xl font-extrabold text-gray-900 mb-1">Platform Owner Login</h1>
              <p className="text-sm text-gray-500">Sign in with your owner credentials to access the admin dashboard.</p>
            </div>

            <div className="rounded-xl border border-blue-100 bg-blue-50/60 px-4 py-3 text-sm text-blue-700">
              <span className="font-semibold">Secure access</span>
              <span className="text-blue-500 ml-2">— You will be redirected to the secure sign-in page</span>
            </div>

            <button
              onClick={handleLogin}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-black text-white transition-all hover:brightness-110 hover:-translate-y-0.5"
              style={{ background:"linear-gradient(135deg,#1e3a5f,#2563eb)", boxShadow:"0 8px 20px rgba(30,58,95,0.35)" }}>
              Continue to Sign In <ArrowRight size={15} />
            </button>

            <div className="relative">
              <div className="absolute inset-0 flex items-center"><div className="w-full border-t border-gray-100" /></div>
              <div className="relative text-center"><span className="bg-white px-3 text-xs text-gray-400">not an owner?</span></div>
            </div>

            <Link to="/login"
              className="w-full flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-semibold border border-gray-200 text-gray-600 hover:border-blue-300 hover:text-blue-700 transition-all">
              Back to Portal Login <ArrowRight size={14} />
            </Link>

            <p className="text-center text-xs text-gray-400">
              By signing in, you agree to EdvixPro's{" "}
              <a href="/terms" className="text-blue-600 hover:underline">Terms</a> &{" "}
              <a href="/privacy" className="text-blue-600 hover:underline">Privacy Policy</a>
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
