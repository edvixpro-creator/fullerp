import React, { useState } from "react";
import { useGetMe, getGetMeQueryKey } from "@workspace/api-client-react";
import { School, Phone, MapPin, Mail, AlertTriangle, Building2, User, Globe } from "lucide-react";

const TABS = ["School Profile", "Campus Information", "Contact Directory", "Emergency Contacts"] as const;
type Tab = typeof TABS[number];

function InfoRow({ icon: Icon, label, value }: any) {
  return (
    <div className="flex items-start gap-3 py-3 border-b dark:border-gray-700 border-slate-50 last:border-0">
      <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center shrink-0 mt-0.5">
        <Icon size={14} className="text-slate-500"/>
      </div>
      <div>
        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{label}</p>
        <p className="text-sm text-slate-700 mt-0.5 font-medium">{value || "—"}</p>
      </div>
    </div>
  );
}

export default function ParentSchoolInfoPage() {
  const [tab, setTab] = useState<Tab>("School Profile");

  const { data: me } = useGetMe({ query: { queryKey: getGetMeQueryKey() } });

  const schoolName    = me?.activeSchoolName ?? "School";
  const schoolAddress = me?.activeSchoolAddress ?? null;
  const schoolPhone   = me?.activeSchoolPhone ?? null;
  const logoUrl       = me?.activeSchoolLogoUrl ?? null;

  return (
    <div>
      <div className="flex items-center gap-3 mb-6">
        <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center">
          <School size={20} className="text-blue-600"/>
        </div>
        <div>
          <h1 className="text-xl font-black text-slate-800">School Information</h1>
          <p className="text-sm text-slate-500">School profile, contacts, and emergency info</p>
        </div>
      </div>

      {/* School name banner */}
      <div className="bg-gradient-to-r from-blue-600 to-indigo-700 rounded-2xl p-5 mb-5 flex items-center gap-4">
        <div className="w-14 h-14 rounded-xl bg-white/20 flex items-center justify-center border border-white/30 shrink-0">
          {logoUrl ? (
            <img src={logoUrl} alt={schoolName} className="w-full h-full object-contain rounded-xl"/>
          ) : (
            <School size={26} className="text-white"/>
          )}
        </div>
        <div>
          <p className="text-white font-black text-lg leading-tight">{schoolName}</p>
          {schoolAddress && <p className="text-blue-200 text-xs mt-0.5">{schoolAddress}</p>}
        </div>
      </div>

      <div className="flex gap-1 mb-5 border-b dark:border-gray-700 border-slate-100 overflow-x-auto">
        {TABS.map(t=>(
          <button key={t} onClick={()=>setTab(t)}
            className={`px-4 py-2 text-sm font-medium whitespace-nowrap transition-colors border-b-2 -mb-px ${tab===t?"border-blue-500 text-blue-700":"border-transparent text-slate-500 hover:text-slate-700"}`}>
            {t}
          </button>
        ))}
      </div>

      {tab === "School Profile" && (
        <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
          <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-2">Institution Details</p>
          <InfoRow icon={School} label="School Name" value={schoolName}/>
          <InfoRow icon={MapPin} label="Address" value={schoolAddress}/>
          <InfoRow icon={Phone} label="Phone" value={schoolPhone}/>
          <InfoRow icon={Globe} label="Type" value="Private Educational Institution"/>
          <InfoRow icon={Building2} label="Category" value="K-12 School"/>
        </div>
      )}

      {tab === "Campus Information" && (
        <div className="space-y-4">
          <div className="bg-white dark:bg-gray-800 rounded-2xl border border-slate-100 shadow-sm p-5">
            <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wider mb-3">Main Campus</p>
            <InfoRow icon={Building2} label="Campus Name" value={schoolName}/>
            <InfoRow icon={MapPin} label="Location" value={schoolAddress}/>
            <InfoRow icon={Phone} label="Reception" value={schoolPhone}/>
          </div>
          <div className="bg-blue-50 border border-blue-100 rounded-xl p-4 text-sm text-blue-700">
            <p className="font-semibold mb-1">School Timings</p>
            <div className="space-y-1 text-xs">
              <p>Monday – Friday: 8:00 AM – 2:30 PM</p>
              <p>Saturday: 8:00 AM – 12:30 PM</p>
              <p>Sunday: Closed</p>
            </div>
          </div>
        </div>
      )}

      {tab === "Contact Directory" && (
        <div className="space-y-3">
          {[
            { role:"Principal",       name:"Contact School Admin",      icon:User,  phone:schoolPhone },
            { role:"Vice Principal",  name:"Contact School Admin",      icon:User,  phone:null },
            { role:"Admin Office",    name:"School Administration",     icon:Phone, phone:schoolPhone },
            { role:"Fee Department",  name:"Finance Office",            icon:Phone, phone:null },
          ].map((c,i)=>(
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-blue-100 flex items-center justify-center shrink-0">
                <c.icon size={16} className="text-blue-600"/>
              </div>
              <div className="flex-1">
                <p className="font-semibold text-slate-800 text-sm">{c.name}</p>
                <p className="text-[10px] text-slate-400">{c.role}</p>
              </div>
              {c.phone && (
                <a href={`tel:${c.phone}`} className="text-xs font-semibold text-blue-600 hover:underline shrink-0">{c.phone}</a>
              )}
            </div>
          ))}
        </div>
      )}

      {tab === "Emergency Contacts" && (
        <div className="space-y-4">
          <div className="bg-red-50 border border-red-100 rounded-xl p-4 flex items-start gap-3">
            <AlertTriangle size={18} className="text-red-500 shrink-0 mt-0.5"/>
            <div>
              <p className="font-semibold text-red-700 text-sm">Emergency Contacts</p>
              <p className="text-xs text-red-600 mt-0.5">For urgent school-related emergencies. Regular queries should go through the admin office.</p>
            </div>
          </div>
          {[
            { label:"Emergency Helpline", value:schoolPhone??"+92-XXX-XXXXXXX", icon:Phone, color:"text-red-600" },
            { label:"School Email",       value:"admin@school.edu.pk",           icon:Mail,  color:"text-blue-600" },
            { label:"Administration",     value:schoolPhone??"+92-XXX-XXXXXXX",  icon:Phone, color:"text-slate-600" },
          ].map((c,i)=>(
            <div key={i} className="bg-white dark:bg-gray-800 rounded-xl border border-slate-100 p-4 shadow-sm flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-50 flex items-center justify-center shrink-0">
                <c.icon size={16} className="text-red-500"/>
              </div>
              <div className="flex-1">
                <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">{c.label}</p>
                <p className={`font-semibold text-sm mt-0.5 ${c.color}`}>{c.value}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
