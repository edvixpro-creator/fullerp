import React, { useState } from "react";
import { useGetParentSummary, getGetParentSummaryQueryKey } from "@workspace/api-client-react";
import { Award, Download, ShieldCheck, GraduationCap, Star, FileText, Printer } from "lucide-react";

const TABS = ["Character Certificate", "Result Certificates", "Achievement Certificates", "Download Center"] as const;
type Tab = typeof TABS[number];

const CHILD_GRADIENTS = [
  "linear-gradient(135deg,#6d28d9,#7c3aed)",
  "linear-gradient(135deg,#0e7490,#0d9488)",
  "linear-gradient(135deg,#b45309,#d97706)",
  "linear-gradient(135deg,#1e3a8a,#2563eb)",
];

function CertCard({ icon: Icon, title, desc, color, onDownload }: any) {
  return (
    <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5 flex items-start gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${color}`}>
        <Icon size={22}/>
      </div>
      <div className="flex-1 min-w-0">
        <p className="font-bold text-slate-800">{title}</p>
        <p className="text-xs text-slate-500 mt-0.5">{desc}</p>
        <div className="flex gap-2 mt-3">
          <button onClick={onDownload}
            className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
            <Download size={11}/> Download PDF
          </button>
          <button className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors">
            <Printer size={11}/> Print
          </button>
        </div>
      </div>
    </div>
  );
}

export default function ParentCertificatesPage() {
  const [tab, setTab] = useState<Tab>("Character Certificate");
  const [activeChild, setActiveChild] = useState(0);

  const { data: summary } = useGetParentSummary({ query: { queryKey: getGetParentSummaryQueryKey() } });
  const children: any[] = summary?.children ?? [];
  const child = children[activeChild] ?? null;

  const handleDownload = (type: string) => {
    alert(`Download request for ${type} certificate sent to school admin. You will be notified when it is ready.`);
  };

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-amber-100 flex items-center justify-center">
          <Award size={20} className="text-amber-600"/>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">Certificates & Documents</h1>
          <p className="text-sm text-slate-500">Download official certificates and school documents</p>
        </div>
      </div>

      {children.length > 1 && (
        <div className="flex gap-2 mb-5 overflow-x-auto pb-1">
          {children.map((c:any,i:number)=>(
            <button key={c.studentId} onClick={()=>setActiveChild(i)}
              className={`px-3 py-1.5 rounded-lg text-xs font-semibold border whitespace-nowrap transition-all ${i===activeChild?"text-white border-transparent":"bg-white dark:bg-gray-800 text-slate-600 border-slate-200"}`}
              style={i===activeChild?{background:CHILD_GRADIENTS[i%CHILD_GRADIENTS.length]}:{}}>
              {c.name?.split(" ")[0]}
            </button>
          ))}
        </div>
      )}

      {child && (
        <div className="flex items-center gap-3 p-4 bg-gradient-to-r from-amber-50 to-yellow-50 rounded-xl border border-amber-100 mb-5">
          <div className="w-10 h-10 rounded-xl flex items-center justify-center text-white text-sm font-black"
            style={{ background:CHILD_GRADIENTS[activeChild%CHILD_GRADIENTS.length] }}>
            {child.name?.charAt(0)}
          </div>
          <div>
            <p className="font-bold text-slate-800">{child.name}</p>
            <p className="text-xs text-slate-500">{child.className ?? "No class"}</p>
          </div>
        </div>
      )}

      <div className="flex gap-1 mb-5 border-b dark:border-gray-700 border-slate-100 overflow-x-auto">
        {TABS.map(t=>(
          <button key={t} onClick={()=>setTab(t)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-amber-500 text-amber-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "Character Certificate" && (
        <div className="space-y-4">
          <div className="bg-amber-50 border border-amber-100 rounded-xl p-4 text-sm text-amber-700">
            Character certificates are issued by the school administration. Requests are processed within 2–3 working days.
          </div>
          <CertCard
            icon={ShieldCheck}
            title="Character Certificate"
            desc="Official character certificate confirming student's good conduct and discipline record."
            color="bg-blue-100 text-blue-600"
            onDownload={()=>handleDownload("Character")}
          />
        </div>
      )}

      {tab === "Result Certificates" && (
        <div className="space-y-4">
          <div className="bg-purple-50 border border-purple-100 rounded-xl p-4 text-sm text-purple-700">
            Result certificates are generated after final exams are published by the school.
          </div>
          <CertCard
            icon={GraduationCap}
            title="Annual Result Certificate"
            desc="Comprehensive result card showing grades across all subjects for the academic year."
            color="bg-purple-100 text-purple-600"
            onDownload={()=>handleDownload("Annual Result")}
          />
          <CertCard
            icon={FileText}
            title="Term Result Certificate"
            desc="Term-wise result breakdown with subject marks and overall percentage."
            color="bg-teal-100 text-teal-600"
            onDownload={()=>handleDownload("Term Result")}
          />
        </div>
      )}

      {tab === "Achievement Certificates" && (
        <div className="space-y-4">
          <CertCard
            icon={Star}
            title="Merit Certificate"
            desc="Certificate of merit for outstanding academic performance."
            color="bg-amber-100 text-amber-600"
            onDownload={()=>handleDownload("Merit")}
          />
          <CertCard
            icon={Award}
            title="Sports Achievement"
            desc="Certificate recognizing participation and achievement in sports activities."
            color="bg-emerald-100 text-emerald-600"
            onDownload={()=>handleDownload("Sports Achievement")}
          />
          <CertCard
            icon={Award}
            title="Attendance Certificate"
            desc="Certificate of consistent attendance above 90%."
            color="bg-rose-100 text-rose-600"
            onDownload={()=>handleDownload("Attendance")}
          />
        </div>
      )}

      {tab === "Download Center" && (
        <div className="space-y-3">
          <p className="text-[11px] font-bold text-slate-400 uppercase tracking-wider">All Available Documents</p>
          {[
            { title:"Character Certificate",  icon:ShieldCheck, color:"bg-blue-100 text-blue-600",   type:"Character" },
            { title:"Annual Result Card",      icon:GraduationCap, color:"bg-purple-100 text-purple-600", type:"Annual Result" },
            { title:"Term Report Card",        icon:FileText,    color:"bg-teal-100 text-teal-600",   type:"Term Report" },
            { title:"Merit Certificate",       icon:Star,        color:"bg-amber-100 text-amber-600", type:"Merit" },
            { title:"Attendance Certificate",  icon:Award,       color:"bg-emerald-100 text-emerald-600", type:"Attendance" },
            { title:"Sports Certificate",      icon:Award,       color:"bg-rose-100 text-rose-600",   type:"Sports" },
          ].map(doc=>(
            <div key={doc.title} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 flex items-center gap-3 shadow-sm hover:shadow-md transition-shadow">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${doc.color}`}>
                <doc.icon size={16}/>
              </div>
              <div className="flex-1">
                <p className="text-sm font-semibold text-slate-800">{doc.title}</p>
                <p className="text-[10px] text-slate-400">{child?.name ?? "Student"} · {child?.className ?? "—"}</p>
              </div>
              <button onClick={()=>handleDownload(doc.type)}
                className="flex items-center gap-1.5 text-xs font-semibold px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 transition-colors shrink-0">
                <Download size={11}/> Download
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
