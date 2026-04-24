"use client";

import { useState } from "react";
import {
  Users, CheckCircle2, AlertTriangle, Clock,
  Plus, ChevronRight, X, Check,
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

// ─── Types ──────────────────────────────────────────────────────────────────

type TeamStatus = "On Track" | "Exceeding" | "At Risk" | "PIP" | "Pending Review";
type BSCCategory = "FINANCIAL" | "CUSTOMER" | "INTERNAL" | "LEARNING";
type Priority = "High" | "Medium" | "Low";

interface DirectReport {
  id: string;
  name: string;
  role: string;
  stage: string;
  goals: number;
  achieved: number;
  rating: string;
  status: TeamStatus;
  avatar: string;
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const MOCK_TEAM: DirectReport[] = [
  { id: "1", name: "Andrei Montaniel", role: "Senior Developer",  stage: "Mid-Year Review", goals: 5, achieved: 2, rating: "4.0", status: "On Track",  avatar: "AM" },
  { id: "2", name: "Karl Siquian",     role: "Scrum BA",          stage: "Mid-Year Review", goals: 4, achieved: 3, rating: "4.5", status: "Exceeding", avatar: "KS" },
  { id: "3", name: "Yuan Kelvin",      role: "DB Architect",      stage: "Mid-Year Review", goals: 5, achieved: 2, rating: "4.2", status: "On Track",  avatar: "YK" },
  { id: "4", name: "Rica Gomez",       role: "QA Engineer",       stage: "Mid-Year Review", goals: 4, achieved: 1, rating: "3.0", status: "At Risk",   avatar: "RG" },
  { id: "5", name: "James Cruz",       role: "Frontend Dev",      stage: "PIP Active",      goals: 3, achieved: 1, rating: "2.4", status: "PIP",       avatar: "JC" },
  { id: "6", name: "Liza Tan",         role: "Product Designer",  stage: "Mid-Year Review", goals: 4, achieved: 2, rating: "4.3", status: "On Track",  avatar: "LT" },
];

const BSC_CATEGORIES: BSCCategory[] = ["FINANCIAL", "CUSTOMER", "INTERNAL", "LEARNING"];
const PRIORITIES: Priority[] = ["High", "Medium", "Low"];

const STATUS_CONFIG: Record<TeamStatus, { color: string; bg: string; border: string }> = {
  "On Track":      { color: "text-primary",     bg: "bg-primary/10",   border: "border-primary/30"   },
  "Exceeding":     { color: "text-green-700",   bg: "bg-green-50",     border: "border-green-200"    },
  "At Risk":       { color: "text-amber-700",   bg: "bg-amber-50",     border: "border-amber-200"    },
  "PIP":           { color: "text-red-700",     bg: "bg-red-50",       border: "border-red-200"      },
  "Pending Review":{ color: "text-gray-600",    bg: "bg-gray-50",      border: "border-gray-200"     },
};

const PRIORITY_COLORS: Record<Priority, string> = {
  High:   "bg-red-500",
  Medium: "bg-amber-500",
  Low:    "bg-primary",
};

// ─── Sub-components ──────────────────────────────────────────────────────────

function StatusBadge({ status }: { status: TeamStatus }) {
  const cfg = STATUS_CONFIG[status];
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-bold border ${cfg.color} ${cfg.bg} ${cfg.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${cfg.bg.replace("bg-", "bg-").replace("/10","").replace("50","500")}`}
        style={{ backgroundColor: "currentColor" }} />
      {status}
    </span>
  );
}

// ─── Page ────────────────────────────────────────────────────────────────────

export default function ManagerPerformancePage() {
  const [filter, setFilter] = useState("All");
  const [goalModalOpen, setGoalModalOpen] = useState(false);
  const [reviewModalOpen, setReviewModalOpen] = useState(false);
  const [selectedMember, setSelectedMember] = useState<DirectReport | null>(null);

  // Goal form
  const [selectedEmp, setSelectedEmp] = useState(MOCK_TEAM[0].id);
  const [goalForm, setGoalForm] = useState({
    title: "", category: "FINANCIAL" as BSCCategory,
    kpi: "", target: "", deadline: "", priority: "Medium" as Priority,
  });

  // Review form
  const [reviewGoals, setReviewGoals] = useState([
    { id: "1", title: "Reduce operational cost by 15%", category: "FINANCIAL", completed: true,  desc: "Saved ₱15.2M — exceeded ₱15M target" },
    { id: "2", title: "Achieve 8 client SLAs by Q4",    category: "CUSTOMER",  completed: true,  desc: "All 8 SLAs met, 99.8% uptime" },
    { id: "3", title: "Automate 3 quarterly reports",   category: "INTERNAL",  completed: true,  desc: "All 3 dashboards shipped to production" },
    { id: "4", title: "Complete AWS cert",              category: "LEARNING",  completed: false, desc: "Not completed — carry over to next cycle" },
  ]);
  const [rating, setRating] = useState(4);
  const [comments, setComments] = useState("Excellent execution this cycle. Exceeded financial targets and delivered all client SLAs. Recommend continuing AWS cert as a rollover goal.");
  const [recommendations, setRecommendations] = useState({ promotion: true, bonus: true, merit: false });

  // New Goal (inside review modal)
  const [reviewGoalForm, setReviewGoalForm] = useState({
    title: "", category: "INTERNAL" as BSCCategory,
    kpi: "", target: "", deadline: "", priority: "High" as Priority,
  });

  const RATING_LABELS = ["Below Exp.", "Below Exp.", "Meets Exp.", "Above Avg.", "Excellent"];

  const filteredTeam = MOCK_TEAM.filter(m => {
    if (filter === "All")      return true;
    if (filter === "On Track") return m.status === "On Track";
    if (filter === "At Risk")  return m.status === "At Risk";
    if (filter === "In PIP")   return m.status === "PIP";
    if (filter === "Pending")  return m.status === "Pending Review";
    return true;
  });

  const openReview = (member: DirectReport) => {
    setSelectedMember(member);
    setReviewModalOpen(true);
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── Hero ─────────────────────────────────────────────── */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-primary via-primary/90 to-blue-600 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-[10px] font-bold tracking-widest uppercase text-white/70 mb-1">
              TEAM PERFORMANCE DASHBOARD
            </p>
            <h1 className="text-2xl font-bold mb-2">Engineering Team — 6 Direct Reports</h1>
            <p className="text-sm text-white/85 leading-relaxed max-w-lg">
              4 on track for year-end. 1 at risk and flagged for coaching. 1 active PIP that needs your weekly check-in.
            </p>
          </div>
          <div className="bg-white/10 border border-white/20 rounded-xl px-6 py-4 text-center shrink-0">
            <p className="text-[9px] font-bold text-white/60 uppercase tracking-widest mb-1">TEAM AVG RATING</p>
            <p className="text-4xl font-bold">3.9</p>
            <p className="text-[10px] text-white/80 font-semibold mt-1">Mid-Year Checkpoint</p>
          </div>
        </div>
      </div>

      {/* ── Metrics ──────────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Users,         label: "Direct Reports", value: "6", sub: "all assigned goals",  color: "bg-primary/10 text-primary"   },
          { icon: CheckCircle2,  label: "On Track",       value: "4", sub: "67% of team",         color: "bg-green-50 text-green-600"   },
          { icon: AlertTriangle, label: "At Risk",        value: "1", sub: "coaching needed",     color: "bg-amber-50 text-amber-600"   },
          { icon: Clock,         label: "Active PIPs",    value: "1", sub: "1 of 2 used",         color: "bg-red-50 text-red-600"       },
        ].map(({ icon: Icon, label, value, sub, color }) => (
          <Card key={label} className="p-5 border-border">
            <div className="flex items-center gap-3 mb-3">
              <div className={`p-2 rounded-lg ${color}`}><Icon className="h-4 w-4" /></div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
          </Card>
        ))}
      </div>

      {/* ── Team Overview Table ───────────────────────────────── */}
      <Card className="border-border overflow-hidden">
        <div className="p-6 border-b border-border">
          <div className="flex items-start justify-between gap-4 mb-4">
            <div>
              <p className="text-base font-bold">Team Overview</p>
              <p className="text-xs text-muted-foreground mt-0.5">Click Review to conduct evaluation or add comments</p>
            </div>
            <Button size="sm" className="gap-1.5 shrink-0" onClick={() => setGoalModalOpen(true)}>
              <Plus className="h-3.5 w-3.5" />
              Set New Goal
            </Button>
          </div>
          {/* Filters */}
          <div className="flex gap-2 flex-wrap">
            {["All", "On Track", "At Risk", "In PIP", "Pending"].map(f => (
              <button
                key={f}
                onClick={() => setFilter(f)}
                className={`px-3 py-1 rounded-full text-[10px] font-bold border transition-colors
                  ${filter === f
                    ? "bg-primary text-white border-primary"
                    : "bg-background text-muted-foreground border-border hover:border-primary/50"}`}
              >
                {f}
              </button>
            ))}
          </div>
        </div>

        <div className="divide-y divide-border">
          {filteredTeam.map(member => (
            <div key={member.id} className="p-5 hover:bg-muted/20 transition-colors">
              <div className="flex items-center gap-4 flex-wrap">
                {/* Avatar + Name */}
                <div className="flex items-center gap-3 min-w-48">
                  <div className="w-10 h-10 rounded-full bg-primary flex items-center justify-center text-white font-bold text-sm shrink-0">
                    {member.avatar}
                  </div>
                  <div>
                    <p className="text-sm font-bold">{member.name}</p>
                    <p className="text-xs text-muted-foreground">{member.role}</p>
                  </div>
                </div>

                {/* Stats */}
                <div className="flex items-center gap-6 flex-1 flex-wrap">
                  <div>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-0.5">STAGE</p>
                    <p className="text-xs font-semibold">{member.stage}</p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-0.5">GOALS</p>
                    <p className="text-xs font-semibold">
                      {member.goals} goals{" "}
                      <span className="text-green-600">({member.achieved} achieved)</span>
                    </p>
                  </div>
                  <div>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-0.5">RATING</p>
                    <p className="text-xs font-bold">{member.rating} <span className="text-muted-foreground font-normal">/ 5</span></p>
                  </div>
                  <StatusBadge status={member.status} />
                </div>

                {/* Action */}
                <Button
                  variant="outline" size="sm"
                  className="gap-1 text-xs shrink-0"
                  onClick={() => openReview(member)}
                >
                  {member.status === "PIP" ? "Check-in" : "Review"}
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          ))}
        </div>
      </Card>

      {/* ── Set New Goal Modal ────────────────────────────────── */}
      <Dialog open={goalModalOpen} onOpenChange={setGoalModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Set New Goal</DialogTitle>
            <p className="text-xs text-muted-foreground">Assign a performance objective to a direct report</p>
          </DialogHeader>

          <div className="space-y-4 pt-2">
            {/* Employee selector */}
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
                Select Employee
              </label>
              <div className="flex gap-3 overflow-x-auto pb-1">
                {MOCK_TEAM.map(emp => (
                  <button
                    key={emp.id}
                    onClick={() => setSelectedEmp(emp.id)}
                    className="flex flex-col items-center gap-1.5 shrink-0"
                  >
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center text-sm font-bold border-2 transition-colors
                      ${selectedEmp === emp.id ? "bg-primary text-white border-primary" : "bg-muted text-muted-foreground border-border"}`}>
                      {emp.avatar}
                    </div>
                    <span className={`text-[10px] font-bold ${selectedEmp === emp.id ? "text-primary" : "text-muted-foreground"}`}>
                      {emp.name.split(" ")[0]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Goal Title</label>
              <Input placeholder="e.g. Optimize Database Performance"
                value={goalForm.title} onChange={e => setGoalForm({ ...goalForm, title: e.target.value })} />
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">BSC Category</label>
              <div className="flex flex-wrap gap-2">
                {BSC_CATEGORIES.map(cat => (
                  <button key={cat} onClick={() => setGoalForm({ ...goalForm, category: cat })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors
                      ${goalForm.category === cat ? "bg-primary text-white border-primary" : "bg-muted text-muted-foreground border-border hover:border-primary/50"}`}>
                    {cat}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">KPI Description</label>
              <Textarea placeholder="Describe how success will be measured..."
                value={goalForm.kpi} onChange={e => setGoalForm({ ...goalForm, kpi: e.target.value })}
                className="resize-none h-20" />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Target Value</label>
                <Input placeholder="e.g. 20% improvement"
                  value={goalForm.target} onChange={e => setGoalForm({ ...goalForm, target: e.target.value })} />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Deadline</label>
                <Input placeholder="YYYY-MM-DD"
                  value={goalForm.deadline} onChange={e => setGoalForm({ ...goalForm, deadline: e.target.value })} />
              </div>
            </div>

            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Priority</label>
              <div className="flex gap-2">
                {PRIORITIES.map(p => (
                  <button key={p} onClick={() => setGoalForm({ ...goalForm, priority: p })}
                    className={`px-4 py-2 rounded-lg text-xs font-bold border transition-colors
                      ${goalForm.priority === p ? `${PRIORITY_COLORS[p]} text-white border-transparent` : "bg-muted text-muted-foreground border-border"}`}>
                    {p}
                  </button>
                ))}
              </div>
            </div>

            <Button className="w-full" onClick={() => setGoalModalOpen(false)} disabled={!goalForm.title.trim()}>
              Create & Assign Goal → Pending HR Approval
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Review Modal ──────────────────────────────────────── */}
      <Dialog open={reviewModalOpen} onOpenChange={setReviewModalOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>
              Year-End Review — {selectedMember?.name}
            </DialogTitle>
            <p className="text-xs text-muted-foreground">{selectedMember?.role} • Checklist-style evaluation</p>
          </DialogHeader>

          <div className="space-y-5 pt-2">
            {/* Goal Checklist */}
            <div className="bg-muted/20 rounded-xl p-4 border border-border">
              <div className="flex items-center justify-between mb-3">
                <p className="text-xs font-bold uppercase tracking-wide">Goal Checklist</p>
                <span className="px-2 py-0.5 rounded-md bg-violet-50 text-violet-700 text-[9px] font-bold border border-violet-200">DRAFT</span>
              </div>
              <div className="space-y-3">
                {reviewGoals.map(g => (
                  <button key={g.id} onClick={() => setReviewGoals(prev => prev.map(x => x.id === g.id ? { ...x, completed: !x.completed } : x))}
                    className="w-full flex items-start gap-3 text-left">
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 mt-0.5 transition-colors
                      ${g.completed ? "bg-primary border-primary" : "border-border bg-white"}`}>
                      {g.completed && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <div className="flex-1">
                      <p className={`text-sm font-semibold ${g.completed ? "line-through text-muted-foreground" : "text-foreground"}`}>
                        {g.title}
                      </p>
                      <p className="text-xs text-muted-foreground mt-0.5">{g.desc}</p>
                    </div>
                    <span className="text-[9px] font-bold text-muted-foreground bg-muted px-1.5 py-0.5 rounded shrink-0">
                      {g.category}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Overall Rating */}
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-3 block">Overall Rating</label>
              <div className="flex gap-2">
                {[1,2,3,4,5].map(v => (
                  <button key={v} onClick={() => setRating(v)}
                    className={`flex-1 flex flex-col items-center gap-1 py-2.5 rounded-xl border-2 transition-colors
                      ${rating === v ? "bg-primary/10 border-primary" : "bg-muted border-border hover:border-primary/50"}`}>
                    <span className={`text-base font-bold ${rating === v ? "text-primary" : "text-muted-foreground"}`}>{v}</span>
                    <span className={`text-[8px] font-bold text-center leading-tight ${rating === v ? "text-primary" : "text-muted-foreground"}`}>
                      {RATING_LABELS[v - 1]}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            {/* Comments */}
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Manager Comments</label>
              <Textarea value={comments} onChange={e => setComments(e.target.value)}
                placeholder="Enter your feedback here..." className="resize-none h-24" />
            </div>

            <Button className="w-full gap-2" onClick={() => setReviewModalOpen(false)}>
              Submit for HR Approval
            </Button>

            {/* New Goal Form */}
            <div className="bg-muted/20 rounded-xl p-4 border border-border space-y-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide">New Goal — {selectedMember?.name?.split(" ")[0]}</p>
                <p className="text-[10px] text-muted-foreground mt-0.5">Goal Setting Form</p>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Goal Title</label>
                <Input
                  placeholder="e.g. Migrate HR microservices"
                  value={reviewGoalForm.title}
                  onChange={e => setReviewGoalForm(prev => ({ ...prev, title: e.target.value }))}
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">BSC Category</label>
                  <div className="flex flex-wrap gap-1.5">
                    {BSC_CATEGORIES.map(cat => (
                      <button key={cat}
                        onClick={() => setReviewGoalForm(prev => ({ ...prev, category: cat }))}
                        className={`px-2 py-1 rounded-lg text-[10px] font-bold border transition-colors
                          ${reviewGoalForm.category === cat ? "bg-primary text-white border-primary" : "bg-muted text-muted-foreground border-border"}`}>
                        {cat}
                      </button>
                    ))}
                  </div>
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Deadline</label>
                  <Input
                    placeholder="YYYY-MM-DD"
                    value={reviewGoalForm.deadline}
                    onChange={e => setReviewGoalForm(prev => ({ ...prev, deadline: e.target.value }))}
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">KPI Description</label>
                <Textarea
                  placeholder="Describe success metrics..."
                  value={reviewGoalForm.kpi}
                  onChange={e => setReviewGoalForm(prev => ({ ...prev, kpi: e.target.value }))}
                  className="resize-none h-16"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Target Value</label>
                  <Input
                    placeholder="e.g. 3 instances"
                    value={reviewGoalForm.target}
                    onChange={e => setReviewGoalForm(prev => ({ ...prev, target: e.target.value }))}
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">Priority</label>
                  <div className="flex gap-1.5">
                    {PRIORITIES.map(p => (
                      <button key={p}
                        onClick={() => setReviewGoalForm(prev => ({ ...prev, priority: p }))}
                        className={`flex-1 py-2 rounded-lg text-[10px] font-bold border transition-colors
                          ${reviewGoalForm.priority === p
                            ? `${PRIORITY_COLORS[p]} text-white border-transparent`
                            : "bg-muted text-muted-foreground border-border"}`}>
                        {p}
                      </button>
                    ))}
                  </div>
                </div>
              </div>

              <Button
                className="w-full"
                variant="outline"
                disabled={!reviewGoalForm.title.trim()}
                onClick={() => setReviewGoalForm({ title: "", category: "INTERNAL", kpi: "", target: "", deadline: "", priority: "High" })}
              >
                Submit → Pending HR Approval
              </Button>
            </div>

            {/* Outcome Recommendations */}
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-3 block">
                Outcome Recommendations — Based on rating {rating}.0
              </label>
              <div className="space-y-2">
                {[
                  { key: "promotion", label: "Recommend for Promotion",        sub: "Senior Dev → Lead Developer"                        },
                  { key: "bonus",     label: "Recommend for Performance Bonus", sub: "System computed: ₱85,000 (override if needed)"      },
                  { key: "merit",     label: "Recommend for Merit Increase",    sub: "Suggested: 8% of base salary"                       },
                ].map(rec => (
                  <button key={rec.key}
                    onClick={() => setRecommendations(prev => ({ ...prev, [rec.key]: !prev[rec.key as keyof typeof prev] }))}
                    className={`w-full flex items-center gap-3 p-3 rounded-xl border transition-colors text-left
                      ${recommendations[rec.key as keyof typeof recommendations]
                        ? "bg-primary/5 border-primary/30"
                        : "bg-white border-border hover:border-primary/30"}`}>
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0 transition-colors
                      ${recommendations[rec.key as keyof typeof recommendations] ? "bg-primary border-primary" : "border-border"}`}>
                      {recommendations[rec.key as keyof typeof recommendations] && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <div>
                      <p className="text-sm font-bold">{rec.label}</p>
                      <p className="text-xs text-muted-foreground">{rec.sub}</p>
                    </div>
                  </button>
                ))}
              </div>
            </div>

            <Button variant="outline" className="w-full" onClick={() => setReviewModalOpen(false)}>
              Save Draft
            </Button>
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}