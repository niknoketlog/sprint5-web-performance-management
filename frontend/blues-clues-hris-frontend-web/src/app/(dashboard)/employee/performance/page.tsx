"use client";

import { useState } from "react";
import {
  Target, CheckCircle2, Clock, Medal,
  Plus, Star, Download, FileText, Check, Upload,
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

// ─── Types ─────────────────────────────────────────────────────────────────

type BSCCategory = "FINANCIAL" | "CUSTOMER" | "INTERNAL" | "LEARNING";

interface Goal {
  id: string;
  category: BSCCategory;
  title: string;
  desc: string;
  progress: number;
  status: string;
  statusColor: string;
  isPending?: boolean;
}

// ─── Mock Data ──────────────────────────────────────────────────────────────

const INITIAL_GOALS: Goal[] = [
  {
    id: "1", category: "FINANCIAL",
    title: "Reduce operational cost by 15%",
    desc: "Baseline: ₱100M → Target: ₱85M by year-end",
    progress: 82, status: "In Progress", statusColor: "#3b82f6",
  },
  {
    id: "2", category: "CUSTOMER",
    title: "Achieve 8 client SLAs by Q4",
    desc: "Maintain 99.5% uptime across production clients",
    progress: 100, status: "Achieved", statusColor: "#10b981",
  },
  {
    id: "3", category: "INTERNAL",
    title: "Automate 3 quarterly reports",
    desc: "Replace manual Excel reporting with Supabase dashboards",
    progress: 45, status: "In Progress", statusColor: "#3b82f6",
  },
  {
    id: "4", category: "LEARNING",
    title: "Complete AWS Solutions Architect cert",
    desc: "Self-paced learning + practice exams by Q3",
    progress: 30, status: "At Risk", statusColor: "#ef4444",
  },
];

const INITIAL_PENDING_GOAL: Goal = {
  id: "temp", category: "INTERNAL",
  title: "Lead onboarding for 5 new hires",
  desc: "Self-proposed goal — awaiting manager countersignature",
  progress: 5, status: "Pending Approval", statusColor: "#8b5cf6",
  isPending: true,
};

const HISTORY = [
  { year: "2025", score: "4.2", label: "Above Average", color: "#3b82f6" },
  { year: "2024", score: "3.5", label: "Meets Expectations", color: "#f59e0b" },
  { year: "2023", score: "5.0", label: "Excellent", color: "#10b981" },
];

const REVIEW_GOALS = [
  { label: "Reduce operational cost by 15%", checked: true },
  { label: "Achieve 8 client SLAs by Q4", checked: true },
  { label: "Automate 3 quarterly reports", checked: true },
  { label: "Complete AWS Solutions Architect cert", checked: false },
  { label: "Lead onboarding for 5 new hires", checked: false },
];

const BSC_CATEGORIES: BSCCategory[] = ["FINANCIAL", "CUSTOMER", "INTERNAL", "LEARNING"];

const CATEGORY_COLORS: Record<BSCCategory, { bg: string; text: string }> = {
  FINANCIAL: { bg: "bg-emerald-50 border border-emerald-200", text: "text-emerald-700" },
  CUSTOMER:  { bg: "bg-blue-50 border border-blue-200",      text: "text-blue-700"    },
  INTERNAL:  { bg: "bg-violet-50 border border-violet-200",  text: "text-violet-700"  },
  LEARNING:  { bg: "bg-amber-50 border border-amber-200",    text: "text-amber-700"   },
};

// ─── Sub-components ─────────────────────────────────────────────────────────

function StepNode({ label, num, active, completed }: {
  label: string; num: number; active?: boolean; completed?: boolean;
}) {
  return (
    <div className="flex flex-col items-center w-1/4">
      <div className={`w-7 h-7 rounded-full flex items-center justify-center border-2 z-10 text-xs font-bold transition-colors
        ${completed ? "bg-primary border-primary text-white"
        : active    ? "bg-white border-primary text-primary"
        :             "bg-white border-border text-muted-foreground"}`}
      >
        {completed ? <Check className="h-3.5 w-3.5" /> : num}
      </div>
      <span className={`text-[9px] font-bold uppercase tracking-wider text-center mt-2 leading-tight
        ${active ? "text-primary" : "text-muted-foreground"}`}>
        {label}
      </span>
    </div>
  );
}

function GoalCard({ goal }: { goal: Goal }) {
  const cat = CATEGORY_COLORS[goal.category];
  return (
    <div className="p-4 bg-muted/20 rounded-xl border border-border hover:border-primary/30 transition-colors">
      <div className="flex items-center justify-between mb-2">
        <span className={`px-2 py-0.5 rounded-md text-[9px] font-bold uppercase tracking-wide ${cat.bg} ${cat.text}`}>
          {goal.category}
        </span>
        <div className="flex items-center gap-1.5">
          <div className="w-1.5 h-1.5 rounded-full" style={{ backgroundColor: goal.statusColor }} />
          <span className="text-[10px] font-bold" style={{ color: goal.statusColor }}>{goal.status}</span>
        </div>
      </div>
      <p className="text-sm font-bold text-foreground mb-1">{goal.title}</p>
      <p className="text-xs text-muted-foreground mb-3 leading-relaxed">{goal.desc}</p>
      {goal.isPending ? (
        <div className="flex items-center justify-between">
          <span className="text-[10px] font-semibold italic text-violet-600">Pending Manager Approval</span>
          <span className="text-[10px] text-muted-foreground">Submitted Just Now</span>
        </div>
      ) : (
        <div className="flex items-center gap-3">
          <div className="flex-1 h-1.5 bg-border rounded-full overflow-hidden">
            <div
              className="h-full rounded-full transition-all"
              style={{ width: `${goal.progress}%`, backgroundColor: goal.statusColor }}
            />
          </div>
          <span className="text-xs font-bold text-foreground min-w-[36px] text-right">{goal.progress}%</span>
        </div>
      )}
    </div>
  );
}

// ─── Page ───────────────────────────────────────────────────────────────────

export default function EmployeePerformancePage() {
  const [goals, setGoals] = useState<Goal[]>(INITIAL_GOALS);
  const [pendingGoal] = useState<Goal | null>(INITIAL_PENDING_GOAL);
  const [hasAcknowledged, setHasAcknowledged] = useState(false);

  const [proposeOpen, setProposeOpen] = useState(false);
  const [reviewOpen, setReviewOpen] = useState(false);

  const [newGoal, setNewGoal] = useState({
    title: "", category: "FINANCIAL" as BSCCategory,
    kpi: "", target: "", deadline: "", evidenceFile: null as string | null,
  });

  const handleProposeGoal = () => {
    if (!newGoal.title.trim()) return;
    const g: Goal = {
      id: Math.random().toString(),
      category: newGoal.category,
      title: newGoal.title,
      desc: newGoal.kpi,
      progress: 0,
      status: "Pending Approval",
      statusColor: "#8b5cf6",
      isPending: true,
    };
    setGoals(prev => [g, ...prev]);
    setProposeOpen(false);
    setNewGoal({ title: "", category: "FINANCIAL", kpi: "", target: "", deadline: "", evidenceFile: null });
  };

  const allGoals = pendingGoal ? [pendingGoal, ...goals] : goals;

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── Hero ─────────────────────────────────────────────── */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-primary via-primary/90 to-blue-600 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="flex-1">
            <p className="text-[10px] font-bold tracking-widest uppercase text-white/70 mb-1">
              MY PERFORMANCE — FY 2026
            </p>
            <h1 className="text-2xl font-bold mb-2">Welcome back 👋</h1>
            <p className="text-sm text-white/85 leading-relaxed max-w-lg">
              You're at the mid-year checkpoint. Keep the momentum — you're tracking above target on 3 of your 5 annual goals.
            </p>
          </div>
          <div className="bg-white/10 border border-white/20 rounded-xl px-6 py-4 text-center shrink-0">
            <p className="text-[9px] font-bold text-white/60 uppercase tracking-widest mb-1">OVERALL PROGRESS</p>
            <p className="text-4xl font-bold">68%</p>
            <p className="text-[10px] text-white/80 font-semibold mt-1">Mid-Year Checkpoint</p>
          </div>
        </div>
      </div>

      {/* ── Metrics Row ──────────────────────────────────────── */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        {[
          { icon: Target,       label: "Active Goals",     value: String(allGoals.length), sub: "2 BSC categories",  color: "bg-primary/10 text-primary"   },
          { icon: CheckCircle2, label: "Achieved",         value: "2",                      sub: "of 5 this cycle",   color: "bg-green-50 text-green-600"   },
          { icon: Clock,        label: "Days to Year-End", value: "186",                    sub: "Oct 20, 2026",      color: "bg-amber-50 text-amber-600"   },
          { icon: Medal,        label: "Mid-Year Rating",  value: "4.0 / 5",               sub: "Above Average",     color: "bg-violet-50 text-violet-600" },
        ].map(({ icon: Icon, label, value, sub, color }) => (
          <Card key={label} className="p-5 border-border">
            <div className="flex items-center gap-3 mb-3">
              <div className={`p-2 rounded-lg ${color}`}>
                <Icon className="h-4 w-4" />
              </div>
              <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest">{label}</p>
            </div>
            <p className="text-2xl font-bold">{value}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{sub}</p>
          </Card>
        ))}
      </div>

      {/* ── Performance Cycle Stepper ────────────────────────── */}
      <Card className="p-6 border-border">
        <p className="text-base font-bold mb-0.5">Performance Cycle — 2026</p>
        <p className="text-xs text-muted-foreground mb-6">Your journey through this year's review cycle</p>
        <div className="relative">
          <div className="absolute top-3.5 left-[12.5%] right-[12.5%] h-0.5 bg-border" />
          <div className="relative flex justify-between">
            <StepNode label="Goal Setting"    num={1} completed />
            <StepNode label="Mid-Year Review" num={2} active />
            <StepNode label="Year-End Review" num={3} />
            <StepNode label="Outcomes"        num={4} />
          </div>
        </div>
      </Card>

      {/* ── Main Content Grid ────────────────────────────────── */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">

        {/* Goals Dashboard — 2/3 width */}
        <div className="lg:col-span-2">
          <Card className="p-6 border-border">
            <div className="flex items-start justify-between mb-5">
              <div>
                <p className="text-base font-bold">My Goals Dashboard</p>
                <p className="text-xs text-muted-foreground mt-0.5">Balanced Scorecard — FY 2026</p>
              </div>
              <Button
                variant="outline" size="sm"
                className="gap-1.5 h-8 text-xs"
                onClick={() => setProposeOpen(true)}
              >
                <Plus className="h-3.5 w-3.5" />
                Propose Goal
              </Button>
            </div>
            <div className="space-y-3">
              {allGoals.map(g => <GoalCard key={g.id} goal={g} />)}
            </div>
          </Card>
        </div>

        {/* Right Column — 1/3 width */}
        <div className="space-y-4">

          {/* Mid-Year Rating Card */}
          <Card className="p-6 border-border">
            <p className="text-base font-bold">Mid-Year Rating</p>
            <p className="text-xs text-muted-foreground mt-0.5 mb-5">Reviewed by Maria Santos on Mar 12</p>
            <div className="flex flex-col items-center py-4 border-b border-border mb-4">
              <div className="text-5xl font-bold">
                4.0<span className="text-2xl text-muted-foreground font-semibold">/5</span>
              </div>
              <div className="flex gap-1 my-2">
                {[1,2,3,4].map(s => <Star key={s} className="h-4 w-4 fill-amber-400 text-amber-400" />)}
                <Star className="h-4 w-4 text-amber-400" />
              </div>
              <p className="text-sm font-bold">Above Average</p>
              {hasAcknowledged ? (
                <span className="mt-3 px-3 py-1 rounded-md bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wide">
                  ACKNOWLEDGED
                </span>
              ) : (
                <span className="mt-3 px-3 py-1 rounded-md bg-green-50 text-green-700 text-[10px] font-bold uppercase tracking-wide border border-green-200">
                  ON TRACK
                </span>
              )}
            </div>
            <Button
              variant="outline" size="sm"
              className="w-full gap-2 text-xs"
              onClick={() => setReviewOpen(true)}
            >
              <FileText className="h-3.5 w-3.5" />
              View Review Details
            </Button>
          </Card>

          {/* Performance History */}
          <Card className="p-6 border-border">
            <p className="text-base font-bold mb-0.5">Performance History</p>
            <p className="text-xs text-muted-foreground mb-5">Past cycles</p>
            <div className="space-y-4">
              {HISTORY.map(h => (
                <div key={h.year} className="flex items-center justify-between">
                  <div>
                    <p className="text-base font-bold">{h.year}</p>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wider">ANNUAL</p>
                  </div>
                  <div className="flex items-center gap-3 flex-1 mx-4">
                    <div
                      className="w-9 h-9 rounded-lg flex items-center justify-center shrink-0"
                      style={{ backgroundColor: h.color }}
                    >
                      <span className="text-white text-sm font-bold">{h.score}</span>
                    </div>
                    <div>
                      <p className="text-sm font-bold">{h.label}</p>
                      <p className="text-[9px] font-bold text-green-600 uppercase tracking-wide">PASS</p>
                    </div>
                  </div>
                  <button className="w-8 h-8 rounded-lg bg-muted flex items-center justify-center hover:bg-muted/80 transition-colors">
                    <Download className="h-3.5 w-3.5 text-muted-foreground" />
                  </button>
                </div>
              ))}
            </div>
          </Card>
        </div>
      </div>

      {/* ── Propose Goal Modal ───────────────────────────────── */}
      <Dialog open={proposeOpen} onOpenChange={setProposeOpen}>
        <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Propose New Goal</DialogTitle>
            <p className="text-xs text-muted-foreground">Submit for manager review and approval</p>
          </DialogHeader>
          <div className="space-y-4 pt-2">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
                Goal Title
              </label>
              <Input
                placeholder="e.g. Automate Customer Feedback"
                value={newGoal.title}
                onChange={e => setNewGoal({ ...newGoal, title: e.target.value })}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
                BSC Category
              </label>
              <div className="flex flex-wrap gap-2">
                {BSC_CATEGORIES.map(cat => (
                  <button
                    key={cat}
                    onClick={() => setNewGoal({ ...newGoal, category: cat })}
                    className={`px-3 py-1.5 rounded-lg text-xs font-bold border transition-colors
                      ${newGoal.category === cat
                        ? "bg-primary text-white border-primary"
                        : "bg-muted text-muted-foreground border-border hover:border-primary/50"}`}
                  >
                    {cat}
                  </button>
                ))}
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
                KPI Description
              </label>
              <Textarea
                placeholder="How will this be measured? Describe the target state."
                value={newGoal.kpi}
                onChange={e => setNewGoal({ ...newGoal, kpi: e.target.value })}
                className="resize-none h-20"
              />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
                  Target Value
                </label>
                <Input
                  placeholder="e.g. 95%"
                  value={newGoal.target}
                  onChange={e => setNewGoal({ ...newGoal, target: e.target.value })}
                />
              </div>
              <div>
                <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
                  Deadline
                </label>
                <Input
                  placeholder="YYYY-MM-DD"
                  value={newGoal.deadline}
                  onChange={e => setNewGoal({ ...newGoal, deadline: e.target.value })}
                />
              </div>
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
                Supporting Document (Optional)
              </label>
              <button
                type="button"
                onClick={() => setNewGoal({ ...newGoal, evidenceFile: newGoal.evidenceFile ? null : "document.pdf" })}
                className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl border-2 border-dashed transition-colors
                  ${newGoal.evidenceFile
                    ? "border-primary bg-primary/5 text-primary"
                    : "border-border bg-muted/20 text-muted-foreground hover:border-primary/50"}`}
              >
                <Upload className="h-4 w-4 shrink-0" />
                <span className="text-sm font-semibold">
                  {newGoal.evidenceFile ?? "Upload supporting document or evidence"}
                </span>
                {newGoal.evidenceFile && <Check className="h-4 w-4 ml-auto" />}
              </button>
            </div>
            <Button className="w-full" onClick={handleProposeGoal} disabled={!newGoal.title.trim()}>
              Submit for Approval
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* ── Review Details Modal ─────────────────────────────── */}
      <Dialog open={reviewOpen} onOpenChange={setReviewOpen}>
        <DialogContent className="max-w-lg max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Mid-Year Performance Review</DialogTitle>
            <p className="text-xs text-muted-foreground">FY 2026 • Cycle: Mid-Year</p>
          </DialogHeader>
          <div className="space-y-5 pt-2">
            <div className="bg-muted/20 rounded-xl p-4 border border-border space-y-4">
              <p className="text-xs font-bold uppercase tracking-wide">Goal Checklist</p>
              <div className="space-y-3">
                {REVIEW_GOALS.map(g => (
                  <div key={g.label} className="flex items-center gap-3">
                    <div className={`w-5 h-5 rounded-md border-2 flex items-center justify-center shrink-0
                      ${g.checked ? "bg-green-500 border-green-500" : "border-border bg-white"}`}>
                      {g.checked && <Check className="h-3 w-3 text-white" />}
                    </div>
                    <span className={`text-sm font-medium ${g.checked ? "text-foreground" : "text-muted-foreground"}`}>
                      {g.label}
                    </span>
                  </div>
                ))}
              </div>
              <div className="border-t border-border pt-4">
                <p className="text-xs font-bold uppercase tracking-wide mb-3">Overall Rating</p>
                <div className="flex gap-2">
                  {[1,2,3,4,5].map(v => (
                    <div
                      key={v}
                      className={`flex-1 h-11 rounded-xl flex items-center justify-center border text-base font-bold
                        ${v === 4 ? "bg-primary text-white border-primary" : "bg-muted text-muted-foreground border-border"}`}
                    >
                      {v}
                    </div>
                  ))}
                </div>
                <div className="flex justify-between mt-2">
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">POOR</span>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">MEETS</span>
                  <span className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide">EXCELLENT</span>
                </div>
              </div>
              <div className="border-t border-border pt-4">
                <div className="flex justify-between mb-4">
                  <div>
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1">REVIEWER</p>
                    <p className="text-sm font-bold">Maria Santos</p>
                  </div>
                  <div className="text-right">
                    <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-1">DATE SIGNED</p>
                    <p className="text-sm font-bold">Mar 12, 2026</p>
                  </div>
                </div>
                <div className="bg-white rounded-xl p-3 border border-border">
                  <p className="text-[9px] font-bold text-muted-foreground uppercase tracking-wide mb-2">MANAGER COMMENTS</p>
                  <p className="text-xs text-muted-foreground italic leading-relaxed">
                    "Excellent work on the cost reduction initiative. You've shown great ownership in the automation project. Keep up the momentum on AWS certification to reach Lead Dev requirements by year-end."
                  </p>
                </div>
              </div>
            </div>
            {!hasAcknowledged && (
              <Button
                className="w-full"
                onClick={() => { setHasAcknowledged(true); setReviewOpen(false); }}
              >
                Acknowledge Review
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

    </div>
  );
}