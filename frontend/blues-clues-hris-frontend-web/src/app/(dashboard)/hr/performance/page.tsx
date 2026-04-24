"use client";

import { useState } from "react";
import {
  Users, Clock, AlertTriangle, DollarSign,
  Plus, Check, Upload, ChevronDown, ChevronUp, X,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

// ─── Types ───────────────────────────────────────────────────────────────────

type TabType = "All" | "Goals" | "Reviews" | "PIPs" | "Bonuses";

interface ApprovalItem {
  id: string;
  type: "Goal" | "Review" | "PIP" | "Bonus" | "Promotion";
  title: string;
  employee: string;
  metadata: string;
  status: "Pending" | "Approved";
  icon: string;
}

interface Violation {
  id: string;
  employee: string;
  type: string;
  severity: "LOW" | "MEDIUM" | "HIGH" | "CRITICAL";
  date: string;
  avatar: string;
}

interface CBOutcome {
  id: string;
  employee: string;
  type: string;
  current: string;
  amount: string;
  status: "Approved" | "Pushed" | "Pending";
  avatar: string;
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const MOCK_APPROVALS: ApprovalItem[] = [
  { id: "1", type: "Goal",      title: "Goal Approval",         employee: "Yuan Kelvin",      metadata: "Submitted by Maria Santos • 3 hours ago • Internal BSC",              status: "Pending", icon: "🎯" },
  { id: "2", type: "Review",    title: "Year-End Review",       employee: "Andrei Montaniel", metadata: "Submitted by Maria Santos • 1 day ago • Rating 4.0 • Pass",           status: "Pending", icon: "📋" },
  { id: "3", type: "PIP",       title: "PIP Initiation",        employee: "James Cruz",       metadata: "Submitted by Maria Santos • 2 days ago • 1st PIP of 2",               status: "Pending", icon: "⚠️" },
  { id: "4", type: "Bonus",     title: "Bonus Recommendation",  employee: "Karl Siquian",     metadata: "Submitted by Maria Santos • 2 days ago • ₱95,000 (system-computed)",  status: "Pending", icon: "💰" },
  { id: "5", type: "Promotion", title: "Promotion Nomination",  employee: "Andrei Montaniel", metadata: "Senior Dev → Lead Developer • submitted 3 days ago",                  status: "Pending", icon: "📈" },
];

const MOCK_VIOLATIONS: Violation[] = [
  { id: "1", employee: "James Cruz",  type: "Attendance",  severity: "HIGH",     date: "Apr 15", avatar: "JC" },
  { id: "2", employee: "Rica Gomez",  type: "Policy",      severity: "MEDIUM",   date: "Apr 12", avatar: "RG" },
  { id: "3", employee: "James Cruz",  type: "Misconduct",  severity: "CRITICAL", date: "Apr 10", avatar: "JC" },
  { id: "4", employee: "Ben Reyes",   type: "Performance", severity: "LOW",      date: "Apr 8",  avatar: "BR" },
];

const MOCK_CB: CBOutcome[] = [
  { id: "1", employee: "Andrei Montaniel", type: "Performance Bonus",   current: "₱65,000/mo", amount: "+₱85,000",    status: "Approved", avatar: "AM" },
  { id: "2", employee: "Karl Siquian",     type: "Merit Increase (8%)", current: "₱72,000/mo", amount: "+₱5,760/mo",  status: "Approved", avatar: "KS" },
  { id: "3", employee: "Yuan Kelvin",      type: "Performance Bonus",   current: "₱68,000/mo", amount: "+₱75,000",    status: "Pending",  avatar: "YK" },
];

const SEVERITY_CONFIG: Record<Violation["severity"], { bg: string; text: string }> = {
  LOW:      { bg: "bg-gray-100",   text: "text-gray-600"   },
  MEDIUM:   { bg: "bg-amber-100",  text: "text-amber-700"  },
  HIGH:     { bg: "bg-red-100",    text: "text-red-700"    },
  CRITICAL: { bg: "bg-red-100",    text: "text-red-700"    },
};

const PICKER_OPTIONS = {
  employee: ["James Cruz", "Andrei Montaniel", "Yuan Kelvin", "Maria Santos", "Karl Siquian", "Rica Gomez", "Ben Reyes"],
  type:     ["Attendance", "Policy", "Misconduct", "Performance", "Security"],
  severity: ["Low", "Medium", "High", "Critical"],
};

// ─── Page ────────────────────────────────────────────────────────────────────

export default function HROfficerPerformancePage() {
  const [activeTab, setActiveTab] = useState<TabType>("All");
  const [approvals, setApprovals] = useState<ApprovalItem[]>(MOCK_APPROVALS);
  const [violations, setViolations] = useState<Violation[]>(MOCK_VIOLATIONS);
  const [cbOutcomes, setCbOutcomes] = useState<CBOutcome[]>(MOCK_CB);

  // Modals
  const [violationModalOpen, setViolationModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedApproval, setSelectedApproval] = useState<ApprovalItem | null>(null);
  const [reviewComment, setReviewComment] = useState("");

  // Violation form
  const [expandedPicker, setExpandedPicker] = useState<"employee" | "type" | "severity" | null>(null);
  const [violationForm, setViolationForm] = useState({
    employee: "James Cruz",
    type: "Attendance",
    severity: "Critical",
    description: "Missed 3 consecutive sprint check-ins without notice.",
    evidenceFile: null as string | null,
  });

  const pendingCount = approvals.filter(a => a.status === "Pending").length;

  const filteredApprovals = approvals.filter(a => {
    if (activeTab === "All")     return true;
    if (activeTab === "Goals")   return a.type === "Goal";
    if (activeTab === "Reviews") return a.type === "Review";
    if (activeTab === "PIPs")    return a.type === "PIP";
    if (activeTab === "Bonuses") return a.type === "Bonus";
    return true;
  });

  const handleApprove = (id: string) => {
    setApprovals(prev => prev.map(a => a.id === id ? { ...a, status: "Approved" } : a));
  };

  const handleOpenReview = (item: ApprovalItem) => {
    setSelectedApproval(item);
    setReviewComment("");
    setReviewModalOpen(true);
  };

  const handleSubmitReview = (action: "Confirm" | "Reject") => {
    if (action === "Confirm" && selectedApproval) {
      setApprovals(prev => prev.map(a => a.id === selectedApproval.id ? { ...a, status: "Approved" } : a));
    }
    setReviewModalOpen(false);
  };

  const handleLogViolation = () => {
    if (!violationForm.description.trim()) return;
    const v: Violation = {
      id: Date.now().toString(),
      employee: violationForm.employee,
      type: violationForm.type,
      severity: violationForm.severity.toUpperCase() as Violation["severity"],
      date: new Date().toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      avatar: violationForm.employee.split(" ").map(n => n[0]).join("").toUpperCase(),
    };
    setViolations(prev => [v, ...prev]);
    setViolationModalOpen(false);
    setViolationForm({ employee: "James Cruz", type: "Attendance", severity: "Critical", description: "", evidenceFile: null });
  };

  const handlePushToPayslip = (id: string) => {
    setCbOutcomes(prev => prev.map(o => o.id === id ? { ...o, status: "Pushed" } : o));
  };

  const handleApplyAll = () => {
    setCbOutcomes(prev => prev.map(o => ({ ...o, status: "Pushed" as const })));
  };

  const selectPickerOption = (field: "employee" | "type" | "severity", val: string) => {
    setViolationForm(prev => ({ ...prev, [field]: val }));
    setExpandedPicker(null);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── Hero ─────────────────────────────────────────────── */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-primary via-primary/90 to-blue-600 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-[10px] font-bold tracking-widest uppercase text-white/70 mb-1">
              PERFORMANCE MANAGEMENT
            </p>
            <h1 className="text-2xl font-bold mb-2">Performance Overview — Q2 2026</h1>
            <p className="text-sm text-white/85 leading-relaxed max-w-lg">
              System-wide performance across 142 employees. {pendingCount} items need your countersignature. {violations.length} total violations logged.
            </p>
          </div>
          <div className="bg-white/10 border border-white/20 rounded-xl px-6 py-4 text-center shrink-0">
            <p className="text-[9px] font-bold text-white/60 uppercase tracking-widest mb-1">PASS RATE</p>
            <p className="text-4xl font-bold text-green-400">87%</p>
            <p className="text-[10px] text-white/80 font-semibold mt-1">Last cycle</p>
          </div>
        </div>
      </div>

      {/* ── Metrics ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Users,         label: "Total Employees",   value: "142",                                        sub: "across 8 departments",  color: "bg-primary/10 text-primary",   alert: false },
          { icon: Clock,         label: "Pending Approval",  value: String(pendingCount),                         sub: "needs your sign-off",   color: "bg-amber-50 text-amber-600",   alert: true  },
          { icon: AlertTriangle, label: "Active Violations", value: String(violations.length),                    sub: "recorded system-wide",  color: "bg-red-50 text-red-600",       alert: true  },
          { icon: DollarSign,    label: "Bonuses Pending",   value: "₱2.4M",                                      sub: "18 employees",          color: "bg-green-50 text-green-600",   alert: false },
        ].map(({ icon: Icon, label, value, sub, color, alert }) => (
          <Card key={label} className={`p-5 border-border ${alert ? "border-l-2 border-l-amber-400" : ""}`}>
            <div className="flex items-center gap-3 mb-3">
              <div className={`p-2 rounded-lg ${color}`}><Icon className="h-4 w-4" /></div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
          </Card>
        ))}
      </div>

      {/* ── Approval Inbox ────────────────────────────────────── */}
      <Card className="border-border overflow-hidden">
        <div className="p-6 border-b border-border">
          <p className="text-base font-bold">Approval Inbox — Performance</p>
          <p className="text-xs text-muted-foreground mt-0.5">Extends Sprint 4's unified Approval Inbox</p>
          <div className="flex gap-2 flex-wrap mt-4">
            {(["All", "Goals", "Reviews", "PIPs", "Bonuses"] as TabType[]).map(tab => (
              <button key={tab} onClick={() => setActiveTab(tab)}
                className={`px-3 py-1.5 rounded-full text-[10px] font-bold border transition-colors
                  ${activeTab === tab
                    ? "bg-foreground text-background border-foreground"
                    : "bg-background text-muted-foreground border-border hover:border-primary/50"}`}>
                {tab}{tab === "All" ? ` (${pendingCount})` : ""}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-border">
          {filteredApprovals.map(item => (
            <div key={item.id} className="p-5 flex items-start gap-4 hover:bg-muted/20 transition-colors">
              <div className="w-10 h-10 rounded-xl bg-primary/10 flex items-center justify-center text-lg shrink-0">
                {item.icon}
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-bold">
                  {item.title} — <span className="text-primary">{item.employee}</span>
                </p>
                <p className="text-xs text-muted-foreground mt-1 leading-relaxed">{item.metadata}</p>
                <div className="flex gap-2 mt-3">
                  {item.status === "Approved" ? (
                    <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-green-50 text-green-700 border border-green-200 text-xs font-bold">
                      <Check className="h-3 w-3" /> Approved
                    </span>
                  ) : (
                    <>
                      <Button size="sm" className="h-7 text-xs px-3 bg-green-600 hover:bg-green-700"
                        onClick={() => handleApprove(item.id)}>
                        Approve
                      </Button>
                      <Button size="sm" variant="outline" className="h-7 text-xs px-3"
                        onClick={() => handleOpenReview(item)}>
                        Review
                      </Button>
                    </>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Violation Log ─────────────────────────────────────── */}
      <Card className="border-border overflow-hidden">
        <div className="p-6 border-b border-border flex items-start justify-between">
          <div>
            <p className="text-base font-bold">Violation Log</p>
            <p className="text-xs text-muted-foreground mt-0.5">Recent entries — violations affect performance ratings</p>
          </div>
          <Button size="sm" className="gap-1.5 shrink-0" onClick={() => setViolationModalOpen(true)}>
            <Plus className="h-3.5 w-3.5" />
            Log Violation
          </Button>
        </div>

        <div className="divide-y divide-border">
          {violations.map(v => {
            const sev = SEVERITY_CONFIG[v.severity];
            return (
              <div key={v.id} className="px-6 py-4 flex items-center gap-4 hover:bg-muted/20 transition-colors">
                <div className="w-9 h-9 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                  {v.avatar}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold">{v.employee}</p>
                  <p className="text-xs text-muted-foreground">{v.type}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-md text-[9px] font-bold uppercase tracking-wide ${sev.bg} ${sev.text}`}>
                  {v.severity}
                </span>
                <span className="text-xs text-muted-foreground w-12 text-right">{v.date}</span>
              </div>
            );
          })}
        </div>
      </Card>

      {/* ── C&B Outcome Processing ────────────────────────────── */}
      <Card className="border-border overflow-hidden">
        <div className="p-6 border-b border-border">
          <p className="text-base font-bold">C&B Outcome Processing</p>
          <p className="text-xs text-muted-foreground mt-0.5">Approved bonuses and merit increases ready to push to payroll</p>
        </div>

        <div className="divide-y divide-border">
          {cbOutcomes.map(o => (
            <div key={o.id} className="p-5">
              <div className="flex items-center gap-3 mb-3">
                <div className="w-9 h-9 rounded-full bg-muted flex items-center justify-center font-bold text-sm shrink-0">
                  {o.avatar}
                </div>
                <div className="flex-1">
                  <p className="text-sm font-bold">{o.employee}</p>
                  <p className="text-xs text-muted-foreground">{o.type}</p>
                </div>
                <span className={`px-2.5 py-1 rounded-md text-[10px] font-bold border
                  ${o.status === "Approved" ? "bg-green-50 text-green-700 border-green-200"
                  : o.status === "Pushed"   ? "bg-primary/10 text-primary border-primary/20"
                  :                           "bg-amber-50 text-amber-700 border-amber-200"}`}>
                  {o.status}
                </span>
              </div>
              <div className="flex gap-8 mb-3 px-1">
                <div>
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1">CURRENT SALARY</p>
                  <p className="text-sm font-bold">{o.current}</p>
                </div>
                <div>
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1">AMOUNT</p>
                  <p className="text-sm font-bold text-green-600">{o.amount}</p>
                </div>
              </div>
              <Button
                size="sm"
                variant={o.status === "Approved" ? "default" : "outline"}
                className="w-full text-xs"
                disabled={o.status === "Pushed"}
                onClick={() => handlePushToPayslip(o.id)}
              >
                {o.status === "Approved" ? "Push to Payslip"
                : o.status === "Pushed"  ? "In Payroll Record"
                :                          "Review Outcome"}
              </Button>
            </div>
          ))}
        </div>

        <div className="p-5 border-t border-border">
          <Button className="w-full gap-2" onClick={handleApplyAll}>
            <Upload className="h-4 w-4" />
            Apply All to Salary Records
          </Button>
        </div>
      </Card>

      {/* ── Log Violation Modal ───────────────────────────────── */}
      <Dialog open={violationModalOpen} onOpenChange={setViolationModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Log New Violation</DialogTitle>
            <p className="text-xs text-muted-foreground">Record policy or behavioral breaches</p>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Employee picker */}
            <div className="relative">
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Select Employee</label>
              <button
                onClick={() => setExpandedPicker(expandedPicker === "employee" ? null : "employee")}
                className="w-full flex items-center justify-between px-3 h-10 bg-muted/30 border border-border rounded-lg text-sm font-semibold">
                {violationForm.employee}
                {expandedPicker === "employee" ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
              </button>
              {expandedPicker === "employee" && (
                <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-border rounded-xl shadow-lg overflow-hidden">
                  {PICKER_OPTIONS.employee.map(opt => (
                    <button key={opt} onClick={() => selectPickerOption("employee", opt)}
                      className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 text-sm border-b border-border last:border-0">
                      <span className={violationForm.employee === opt ? "text-primary font-bold" : "text-foreground"}>{opt}</span>
                      {violationForm.employee === opt && <Check className="h-4 w-4 text-primary" />}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {/* Type + Severity row */}
            <div className="grid grid-cols-2 gap-3">
              <div className="relative">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Violation Type</label>
                <button
                  onClick={() => setExpandedPicker(expandedPicker === "type" ? null : "type")}
                  className="w-full flex items-center justify-between px-3 h-10 bg-muted/30 border border-border rounded-lg text-sm font-semibold">
                  {violationForm.type}
                  {expandedPicker === "type" ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                </button>
                {expandedPicker === "type" && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-border rounded-xl shadow-lg overflow-hidden">
                    {PICKER_OPTIONS.type.map(opt => (
                      <button key={opt} onClick={() => selectPickerOption("type", opt)}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 text-sm border-b border-border last:border-0">
                        <span className={violationForm.type === opt ? "text-primary font-bold" : "text-foreground"}>{opt}</span>
                        {violationForm.type === opt && <Check className="h-4 w-4 text-primary" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <div className="relative">
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Severity</label>
                <button
                  onClick={() => setExpandedPicker(expandedPicker === "severity" ? null : "severity")}
                  className="w-full flex items-center justify-between px-3 h-10 bg-muted/30 border border-border rounded-lg text-sm font-semibold">
                  {violationForm.severity}
                  {expandedPicker === "severity" ? <ChevronUp className="h-4 w-4 text-muted-foreground" /> : <ChevronDown className="h-4 w-4 text-muted-foreground" />}
                </button>
                {expandedPicker === "severity" && (
                  <div className="absolute top-full left-0 right-0 z-50 mt-1 bg-white border border-border rounded-xl shadow-lg overflow-hidden">
                    {PICKER_OPTIONS.severity.map(opt => (
                      <button key={opt} onClick={() => selectPickerOption("severity", opt)}
                        className="w-full flex items-center justify-between px-4 py-3 hover:bg-muted/50 text-sm border-b border-border last:border-0">
                        <span className={violationForm.severity === opt ? "text-primary font-bold" : "text-foreground"}>{opt}</span>
                        {violationForm.severity === opt && <Check className="h-4 w-4 text-primary" />}
                      </button>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Description */}
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Description</label>
              <Textarea
                value={violationForm.description}
                onChange={e => setViolationForm({ ...violationForm, description: e.target.value })}
                placeholder="Enter violation details..."
                className="resize-none h-24"
              />
            </div>

            {/* Evidence upload */}
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Supporting Evidence</label>
              <button
                onClick={() => {
                  // In real app, trigger file input
                  setViolationForm(prev => ({ ...prev, evidenceFile: "evidence_document.pdf" }));
                }}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-dashed transition-colors
                  ${violationForm.evidenceFile
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-muted/20 text-muted-foreground hover:border-primary/50"}`}
              >
                <Upload className="h-4 w-4 shrink-0" />
                <span className="text-sm font-semibold">
                  {violationForm.evidenceFile || "Upload Image, PDF or Document"}
                </span>
                {violationForm.evidenceFile && <Check className="h-4 w-4 ml-auto" />}
              </button>
            </div>

            {/* System suggestion */}
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-3">
              <p className="text-xs text-amber-800 leading-relaxed">
                <span className="font-bold">System Suggestion:</span> Issue formal warning based on past 2 incidents.
              </p>
            </div>

            <Button
              className="w-full"
              onClick={handleLogViolation}
              disabled={!violationForm.description.trim()}
            >
              Submit Violation Record
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Review Item Modal ─────────────────────────────────── */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Item Review</DialogTitle>
            <p className="text-xs text-muted-foreground">Perform countersignature or request corrections</p>
          </DialogHeader>

          {selectedApproval && (
            <div className="space-y-4 pt-2">
              <div className="bg-muted/20 rounded-xl p-4 border border-border">
                <div className="flex items-center gap-4 mb-4">
                  <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center text-2xl shrink-0">
                    {selectedApproval.icon}
                  </div>
                  <div>
                    <p className="text-[10px] font-bold text-primary uppercase tracking-widest">{selectedApproval.type}</p>
                    <p className="text-base font-bold">{selectedApproval.title}</p>
                  </div>
                </div>
                <div className="space-y-3">
                  <div className="border-b border-border pb-3">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1">EMPLOYEE</p>
                    <p className="text-sm font-bold">{selectedApproval.employee}</p>
                  </div>
                  <div className="border-b border-border pb-3">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1">SUBMISSION INFO</p>
                    <p className="text-xs text-muted-foreground leading-relaxed">{selectedApproval.metadata}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1">STATUS</p>
                    <span className="px-2.5 py-1 rounded-md bg-amber-50 text-amber-700 border border-amber-200 text-[10px] font-bold">
                      {selectedApproval.status}
                    </span>
                  </div>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Reviewer Comments</label>
                <Textarea
                  placeholder="Add your notes or feedback here..."
                  value={reviewComment}
                  onChange={e => setReviewComment(e.target.value)}
                  className="resize-none h-24"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <Button variant="outline" onClick={() => handleSubmitReview("Reject")}>
                  Request Changes
                </Button>
                <Button onClick={() => handleSubmitReview("Confirm")}>
                  Confirm & Sign-off
                </Button>
              </div>
            </div>
          )}
        </DialogContent>
      </Dialog>

    </div>
  );
}