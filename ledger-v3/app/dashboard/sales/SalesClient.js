"use client";
import { useState, useMemo } from "react";
import Link from "next/link";
import { ArrowLeft, Plus, X, Trash2, Search, Users, BarChart2, Clock, Loader2, Download, AlertCircle } from "lucide-react";
import { createClient } from "@/lib/supabase-browser";

function fmtINR(n) { return "₹" + Number(n||0).toLocaleString("en-IN",{maximumFractionDigits:0}); }
function today() { return new Date().toISOString().slice(0,10); }

const STATUS_COLORS = { Prospect:"#5C7A8A", Qualified:"#D9A441", Proposal:"#9B7BE8", Negotiation:"#E07A30", Won:"#5FAF8A", Lost:"#E0593E", "On Hold":"#6B6457" };
const STAGES = ["Prospect","Qualified","Proposal","Negotiation","Won","Lost","On Hold"];
const INDUSTRIES = ["Manufacturing","Pharma","Food & Beverage","Oil & Gas","Power & Energy","Water Treatment","Automotive","Chemical","Mining","Construction","IT/Software","Healthcare","Education","Retail","Other"];
const SIZES = ["Micro (1-10)","Small (11-50)","Medium (51-200)","Large (201-1000)","Enterprise (1000+)"];
const SOURCES = ["Cold Call","Referral","Exhibition/Trade Show","LinkedIn","Inbound Enquiry","Tender/Bid","Existing Customer","Email Campaign","Website","Other"];
const COMM_STYLES = ["Formal/Professional","Friendly/Casual","Technical/Detail-oriented","Executive/High-level","Cost-focused","Relationship-first"];
const MOTIVATORS = ["Lowest price","Best quality","Fast delivery","Brand reputation","After-sales support","Technical expertise","Local presence","Proven track record"];
const EMPTY = { company_name:"",contact_name:"",designation:"",industry:"",company_size:"",location:"",phone:"",email:"",lead_source:"",first_contact_date:today(),pain_points:"",current_solution:"",budget_range:"",decision_timeline:"",decision_maker:"",influencers:"",competitors_considered:"",primary_requirement:"",secondary_requirements:"",technical_specs:"",quantity_required:"",delivery_expectation:"",after_sales_need:"",communication_style:"",key_motivators:"",concerns_objections:"",personal_notes:"",products_proposed:"",proposal_sent_date:"",proposal_value:"",proposal_status:"Draft",last_contact_date:"",next_follow_up_date:"",follow_up_notes:"",sale_status:"Prospect",sale_value:"",loss_reason:"",won_date:"" };

const inp = "w-full px-3 py-2.5 rounded-xl text-[13px] outline-none bg-bg border border-panelBorder text-ink focus:border-amber/50 transition-colors";
const ta = inp + " resize-none";

function Sec({title,children}){return(<div className="mb-6"><div className="text-[10.5px] font-semibold uppercase tracking-[0.12em] text-amber mb-3 pb-1.5 border-b border-panelBorder">{title}</div><div className="grid grid-cols-1 gap-3">{children}</div></div>);}
function Fld({label,children,hint}){return(<div><label className="block text-[11.5px] mb-1 font-medium text-inkDim">{label}</label>{children}{hint&&<p className="text-[10.5px] mt-0.5 text-inkFaint">{hint}</p>}</div>);}

export default function SalesClient({initialCustomers,userId}){
  const supabase = createClient();
  const [customers,setCustomers]=useState(initialCustomers);
  const [view,setView]=useState("pipeline");
  const [selected,setSelected]=useState(null);
  const [form,setForm]=useState(EMPTY);
  const [search,setSearch]=useState("");
  const [filterStatus,setFilterStatus]=useState("All");
  const [saving,setSaving]=useState(false);
  const [analysing,setAnalysing]=useState(false);
  const [report,setReport]=useState("");
  const [reportError,setReportError]=useState("");

  const f=key=>e=>setForm(p=>({...p,[key]:e.target.value}));

  async function saveCustomer(){
    if(!form.company_name.trim()||!form.contact_name.trim())return;
    setSaving(true);
    const payload={...form,user_id:userId,proposal_value:Number(form.proposal_value)||0,sale_value:Number(form.sale_value)||0,updated_at:new Date().toISOString()};
    ["proposal_sent_date","last_contact_date","next_follow_up_date","won_date"].forEach(k=>{if(!payload[k])payload[k]=null;});
    if(selected){
      const{data}=await supabase.from("sales_customers").update(payload).eq("id",selected.id).select().single();
      if(data)setCustomers(p=>p.map(c=>c.id===data.id?data:c));
    }else{
      const{data}=await supabase.from("sales_customers").insert(payload).select().single();
      if(data)setCustomers(p=>[data,...p]);
    }
    setSaving(false);setView("pipeline");setSelected(null);setForm(EMPTY);
  }

  async function deleteCustomer(id){
    setCustomers(p=>p.filter(c=>c.id!==id));
    await supabase.from("sales_customers").delete().eq("id",id);
    setView("pipeline");setSelected(null);
  }

  async function runAnalysis(customer){
    setAnalysing(true);setReport("");setReportError("");setSelected(customer);setView("analysis");
    try{
      const res=await fetch("/api/analyse",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({customerId:customer.id})});
      const data=await res.json();
      if(data.error)setReportError(data.error);else setReport(data.report);
    }catch{setReportError("Analysis failed. Check your connection.");}
    setAnalysing(false);
  }

  function openEdit(c){
    setSelected(c);
    setForm({...EMPTY,...c,proposal_value:c.proposal_value||"",sale_value:c.sale_value||"",proposal_sent_date:c.proposal_sent_date||"",last_contact_date:c.last_contact_date||"",next_follow_up_date:c.next_follow_up_date||"",won_date:c.won_date||""});
    setView("form");
  }

  function downloadReport(){
    const blob=new Blob([`SALES ANALYSIS REPORT\n${selected?.company_name||""}\nGenerated: ${new Date().toLocaleString()}\n\n${report}`],{type:"text/plain"});
    const url=URL.createObjectURL(blob);const a=document.createElement("a");a.href=url;a.download=`analysis-${selected?.company_name||"report"}.txt`;document.body.appendChild(a);a.click();document.body.removeChild(a);
  }

  const stats=useMemo(()=>({
    total:customers.length,
    pipeline:customers.filter(c=>!["Won","Lost"].includes(c.sale_status)).length,
    pipelineValue:customers.filter(c=>!["Won","Lost"].includes(c.sale_status)).reduce((a,c)=>a+Number(c.proposal_value||0),0),
    wonValue:customers.filter(c=>c.sale_status==="Won").reduce((a,c)=>a+Number(c.sale_value||0),0),
  }),[customers]);

  const filtered=useMemo(()=>customers.filter(c=>{
    const ms=filterStatus==="All"||c.sale_status===filterStatus;
    const mq=!search.trim()||c.company_name.toLowerCase().includes(search.toLowerCase())||c.contact_name.toLowerCase().includes(search.toLowerCase());
    return ms&&mq;
  }),[customers,search,filterStatus]);

  if(view==="analysis"){return(
    <main className="max-w-3xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <button onClick={()=>setView("pipeline")} className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink"><ArrowLeft size={14}/>Back to pipeline</button>
        {report&&<button onClick={downloadReport} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-[12px] bg-line text-inkDim hover:bg-panelBorder"><Download size={13}/>Download</button>}
      </div>
      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">AI Sales Intelligence</div>
      <h1 className="text-[24px] font-semibold mb-2 font-display text-ink">Business Analysis Report</h1>
      {selected&&<p className="text-[13px] text-inkFaint mb-6">{selected.company_name} · {selected.contact_name}</p>}
      {analysing&&<div className="flex flex-col items-center py-16 gap-4"><Loader2 size={32} className="text-amber animate-spin"/><p className="text-[13px] text-inkDim">Analysing customer profile and generating sales strategy…</p><p className="text-[11.5px] text-inkFaint">This takes 15-20 seconds</p></div>}
      {reportError&&<div className="flex items-start gap-2.5 px-4 py-3 rounded-xl bg-rust/10 border border-rust/20 text-rust text-[13px]"><AlertCircle size={15} className="shrink-0 mt-0.5"/>{reportError}</div>}
      {report&&<div className="rounded-xl p-6 bg-panel border border-panelBorder">{report.split("\n").map((line,i)=>{
        if(line.startsWith("## "))return<h2 key={i} className="text-[15px] font-semibold text-amber mt-5 mb-2 first:mt-0">{line.replace("## ","")}</h2>;
        if(line.startsWith("# "))return<h1 key={i} className="text-[17px] font-semibold text-ink mt-4 mb-2">{line.replace("# ","")}</h1>;
        if(line.startsWith("- ")||line.startsWith("• "))return<div key={i} className="flex items-start gap-2 text-[13px] text-inkDim mb-1"><span className="text-amber mt-1 shrink-0">•</span><span>{line.replace(/^[-•]\s/,"")}</span></div>;
        if(line.trim()==="")return<div key={i} className="h-2"/>;
        return<p key={i} className="text-[13px] text-inkDim leading-relaxed mb-1">{line}</p>;
      })}</div>}
    </main>
  );}

  if(view==="form"){return(
    <main className="max-w-2xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <button onClick={()=>{setView("pipeline");setSelected(null);setForm(EMPTY);}} className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink"><ArrowLeft size={14}/>Cancel</button>
        <button onClick={saveCustomer} disabled={saving} className="px-4 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg disabled:opacity-60 flex items-center gap-2 shadow-sm shadow-amber/20">
          {saving?<><Loader2 size={13} className="animate-spin"/>Saving…</>:selected?"Update customer":"Save customer"}
        </button>
      </div>
      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">{selected?"Edit customer":"New customer profile"}</div>
      <h1 className="text-[24px] font-semibold mb-6 font-display text-ink">{selected?selected.company_name:"Customer Intelligence Form"}</h1>
      <div className="rounded-2xl p-6 bg-panel border border-panelBorder">
        <Sec title="Basic Information">
          <Fld label="Company name *"><input value={form.company_name} onChange={f("company_name")} className={inp} placeholder="e.g. ABC Industries Pvt Ltd"/></Fld>
          <Fld label="Contact person name *"><input value={form.contact_name} onChange={f("contact_name")} className={inp} placeholder="Full name"/></Fld>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Designation"><input value={form.designation} onChange={f("designation")} className={inp} placeholder="e.g. Plant Manager"/></Fld>
            <Fld label="Industry"><select value={form.industry} onChange={f("industry")} className={inp}><option value="">Select</option>{INDUSTRIES.map(i=><option key={i}>{i}</option>)}</select></Fld>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Company size"><select value={form.company_size} onChange={f("company_size")} className={inp}><option value="">Select</option>{SIZES.map(s=><option key={s}>{s}</option>)}</select></Fld>
            <Fld label="Location"><input value={form.location} onChange={f("location")} className={inp} placeholder="City, State"/></Fld>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Phone"><input value={form.phone} onChange={f("phone")} className={inp} placeholder="+91 XXXXX XXXXX"/></Fld>
            <Fld label="Email"><input type="email" value={form.email} onChange={f("email")} className={inp} placeholder="contact@company.com"/></Fld>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Lead source"><select value={form.lead_source} onChange={f("lead_source")} className={inp}><option value="">How did you meet?</option>{SOURCES.map(s=><option key={s}>{s}</option>)}</select></Fld>
            <Fld label="First contact date"><input type="date" value={form.first_contact_date} onChange={f("first_contact_date")} className={inp}/></Fld>
          </div>
        </Sec>
        <Sec title="Needs Analysis — What They Want">
          <Fld label="Primary requirement" hint="The main thing they need from you"><textarea value={form.primary_requirement} onChange={f("primary_requirement")} className={ta} rows={2} placeholder="e.g. PLC-based automation for packaging line"/></Fld>
          <Fld label="Secondary requirements"><textarea value={form.secondary_requirements} onChange={f("secondary_requirements")} className={ta} rows={2} placeholder="Additional things they mentioned"/></Fld>
          <Fld label="Technical specifications" hint="Specific technical details"><textarea value={form.technical_specs} onChange={f("technical_specs")} className={ta} rows={2} placeholder="Voltage, capacity, brand preference, certifications, etc."/></Fld>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Quantity required"><input value={form.quantity_required} onChange={f("quantity_required")} className={inp} placeholder="e.g. 3 units"/></Fld>
            <Fld label="Delivery expectation"><input value={form.delivery_expectation} onChange={f("delivery_expectation")} className={inp} placeholder="e.g. Within 45 days"/></Fld>
          </div>
          <Fld label="After-sales / AMC requirement"><textarea value={form.after_sales_need} onChange={f("after_sales_need")} className={ta} rows={2} placeholder="Warranty, training, maintenance contract, spares, etc."/></Fld>
        </Sec>
        <Sec title="Pain Points — Their Problems">
          <Fld label="Current pain points" hint="What is frustrating them right now?"><textarea value={form.pain_points} onChange={f("pain_points")} className={ta} rows={3} placeholder="Describe their current problems in their own words if possible"/></Fld>
          <Fld label="Current solution they use" hint="Why are they looking for something different?"><textarea value={form.current_solution} onChange={f("current_solution")} className={ta} rows={2} placeholder="Competitor product, manual process, older system, nothing, etc."/></Fld>
        </Sec>
        <Sec title="Buying Signals">
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Budget range"><input value={form.budget_range} onChange={f("budget_range")} className={inp} placeholder="e.g. ₹5-10 lakhs"/></Fld>
            <Fld label="Decision timeline"><input value={form.decision_timeline} onChange={f("decision_timeline")} className={inp} placeholder="e.g. Next quarter, ASAP"/></Fld>
          </div>
          <Fld label="Decision maker" hint="Who actually approves the purchase?"><input value={form.decision_maker} onChange={f("decision_maker")} className={inp} placeholder="Name and designation of final approver"/></Fld>
          <Fld label="Influencers / stakeholders"><input value={form.influencers} onChange={f("influencers")} className={inp} placeholder="Others who influence the decision"/></Fld>
          <Fld label="Competitors being considered"><textarea value={form.competitors_considered} onChange={f("competitors_considered")} className={ta} rows={2} placeholder="Which other vendors are they comparing you against?"/></Fld>
        </Sec>
        <Sec title="Emotional & Relationship Profile">
          <Fld label="Communication style"><select value={form.communication_style} onChange={f("communication_style")} className={inp}><option value="">How do they prefer to communicate?</option>{COMM_STYLES.map(s=><option key={s}>{s}</option>)}</select></Fld>
          <Fld label="Key motivators" hint="What matters most to them?"><select value={form.key_motivators} onChange={f("key_motivators")} className={inp}><option value="">Their primary buying motivation</option>{MOTIVATORS.map(m=><option key={m}>{m}</option>)}</select></Fld>
          <Fld label="Concerns & objections" hint="What are they worried about?"><textarea value={form.concerns_objections} onChange={f("concerns_objections")} className={ta} rows={2} placeholder="Price too high, delivery timeline, quality doubts, etc."/></Fld>
          <Fld label="Personal / rapport notes" hint="Things you know about them personally"><textarea value={form.personal_notes} onChange={f("personal_notes")} className={ta} rows={2} placeholder="Hobbies, family, how they like to be treated, local context, etc."/></Fld>
        </Sec>
        <Sec title="Proposal & Sales Status">
          <Fld label="Products / services proposed"><textarea value={form.products_proposed} onChange={f("products_proposed")} className={ta} rows={2} placeholder="What have you offered them so far?"/></Fld>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Proposal value (₹)"><input type="number" value={form.proposal_value} onChange={f("proposal_value")} className={inp} placeholder="0"/></Fld>
            <Fld label="Proposal status"><select value={form.proposal_status} onChange={f("proposal_status")} className={inp}>{["Draft","Sent","Negotiating","Won","Lost"].map(s=><option key={s}>{s}</option>)}</select></Fld>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Proposal sent date"><input type="date" value={form.proposal_sent_date} onChange={f("proposal_sent_date")} className={inp}/></Fld>
            <Fld label="Sale status"><select value={form.sale_status} onChange={f("sale_status")} className={inp}>{STAGES.map(s=><option key={s}>{s}</option>)}</select></Fld>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Final sale value (₹)"><input type="number" value={form.sale_value} onChange={f("sale_value")} className={inp} placeholder="0"/></Fld>
            <Fld label="Won date"><input type="date" value={form.won_date} onChange={f("won_date")} className={inp}/></Fld>
          </div>
        </Sec>
        <Sec title="Follow-up Tracking">
          <div className="grid grid-cols-2 gap-3">
            <Fld label="Last contact date"><input type="date" value={form.last_contact_date} onChange={f("last_contact_date")} className={inp}/></Fld>
            <Fld label="Next follow-up date"><input type="date" value={form.next_follow_up_date} onChange={f("next_follow_up_date")} className={inp}/></Fld>
          </div>
          <Fld label="Follow-up notes"><textarea value={form.follow_up_notes} onChange={f("follow_up_notes")} className={ta} rows={3} placeholder="What happened last time? What's the plan for next contact?"/></Fld>
          {form.sale_status==="Lost"&&<Fld label="Loss reason" hint="Why did you lose this deal?"><textarea value={form.loss_reason} onChange={f("loss_reason")} className={ta} rows={2} placeholder="Price, competition, budget cut, no decision, other?"/></Fld>}
        </Sec>
      </div>
    </main>
  );}

  return(
    <main className="max-w-4xl mx-auto px-6 py-8">
      <div className="flex items-center justify-between mb-6">
        <Link href="/dashboard" className="flex items-center gap-1.5 text-[12.5px] text-inkDim hover:text-ink transition-colors"><ArrowLeft size={14}/>Dashboard</Link>
        <button onClick={()=>{setSelected(null);setForm(EMPTY);setView("form");}} className="px-3.5 py-2 rounded-lg text-[13px] font-medium bg-amber text-bg flex items-center gap-1 shadow-sm shadow-amber/20"><Plus size={14}/>Add customer</button>
      </div>
      <div className="text-[11px] tracking-[0.14em] uppercase mb-1.5 text-amber">Sales intelligence</div>
      <h1 className="text-[26px] font-semibold mb-6 font-display text-ink">Sales Pipeline</h1>
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 mb-6">
        <div className="rounded-xl p-4 bg-panel border border-panelBorder"><div className="text-[11px] uppercase text-inkFaint mb-1">Total leads</div><div className="text-[24px] font-semibold font-display text-ink">{stats.total}</div></div>
        <div className="rounded-xl p-4 bg-panel border border-panelBorder"><div className="text-[11px] uppercase text-inkFaint mb-1">Active pipeline</div><div className="text-[24px] font-semibold font-display text-amber">{stats.pipeline}</div></div>
        <div className="rounded-xl p-4 bg-panel border border-panelBorder"><div className="text-[11px] uppercase text-inkFaint mb-1">Pipeline value</div><div className="text-[18px] font-semibold font-display text-ink">{fmtINR(stats.pipelineValue)}</div></div>
        <div className="rounded-xl p-4 bg-panel border border-panelBorder"><div className="text-[11px] uppercase text-inkFaint mb-1">Won revenue</div><div className="text-[18px] font-semibold font-display text-sage">{fmtINR(stats.wonValue)}</div></div>
      </div>
      <div className="flex flex-wrap items-center gap-2 mb-5">
        <div className="relative flex-1 min-w-48"><Search size={13} className="absolute left-3 top-1/2 -translate-y-1/2 text-inkFaint"/><input value={search} onChange={e=>setSearch(e.target.value)} className="w-full pl-8 pr-3 py-2 rounded-lg text-[13px] outline-none bg-panel border border-panelBorder text-ink focus:border-amber/50" placeholder="Search company or contact…"/></div>
        <div className="flex flex-wrap gap-1.5">{["All",...STAGES].map(s=><button key={s} onClick={()=>setFilterStatus(s)} className="px-2.5 py-1 rounded-lg text-[11.5px] font-medium transition-colors" style={{background:filterStatus===s?(STATUS_COLORS[s]||"#D9A441")+"20":"#26241F",color:filterStatus===s?(STATUS_COLORS[s]||"#D9A441"):"#9AA5AD",border:`1px solid ${filterStatus===s?(STATUS_COLORS[s]||"#D9A441")+"40":"transparent"}`}}>{s}</button>)}</div>
      </div>
      <div className="flex flex-col gap-3">
        {filtered.map(c=>(
          <div key={c.id} className="rounded-xl p-4 bg-panel border border-panelBorder hover:border-amber/20 transition-colors group">
            <div className="flex items-start justify-between gap-3">
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2.5 mb-1 flex-wrap">
                  <span className="text-[15px] font-semibold text-ink">{c.company_name}</span>
                  <span className="text-[10.5px] font-medium px-2 py-0.5 rounded-full" style={{color:STATUS_COLORS[c.sale_status],background:`${STATUS_COLORS[c.sale_status]}18`}}>{c.sale_status}</span>
                  {c.next_follow_up_date&&new Date(c.next_follow_up_date)<=new Date()&&<span className="text-[10.5px] text-rust flex items-center gap-1"><Clock size={10}/>Follow-up overdue</span>}
                </div>
                <div className="text-[12.5px] text-inkDim">{c.contact_name}{c.designation&&` · ${c.designation}`}</div>
                <div className="flex items-center gap-3 mt-2 flex-wrap text-[11.5px] text-inkFaint">
                  {c.industry&&<span>{c.industry}</span>}
                  {c.location&&<span>{c.location}</span>}
                  {c.proposal_value>0&&<span className="text-amber">Proposal: {fmtINR(c.proposal_value)}</span>}
                  {c.next_follow_up_date&&<span>Next follow-up: {c.next_follow_up_date}</span>}
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button onClick={()=>runAnalysis(c)} className="px-2.5 py-1.5 rounded-lg text-[11.5px] font-medium bg-amber/10 text-amber hover:bg-amber/20 transition-colors flex items-center gap-1"><BarChart2 size={12}/>Analyse</button>
                <button onClick={()=>openEdit(c)} className="px-2.5 py-1.5 rounded-lg text-[11.5px] bg-line text-inkDim hover:bg-panelBorder transition-colors">Edit</button>
                <button onClick={()=>deleteCustomer(c.id)} className="opacity-0 group-hover:opacity-100 transition-opacity p-1.5"><Trash2 size={13} className="text-inkFaint"/></button>
              </div>
            </div>
          </div>
        ))}
        {filtered.length===0&&<div className="text-center py-14 text-inkFaint"><Users size={36} className="mx-auto mb-3 opacity-20"/><p className="text-[13px]">{customers.length===0?"No customers yet. Add your first lead above.":"No customers match your filter."}</p></div>}
      </div>
    </main>
  );
}
