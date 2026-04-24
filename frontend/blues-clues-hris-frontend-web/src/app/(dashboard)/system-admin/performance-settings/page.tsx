"use client";

import { useState } from "react";
import {
  Settings, Plus, Trash2, Calendar, Star,
  AlertTriangle, Shield, ToggleLeft, ToggleRight,
} from "lucide-react";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

// ─── Types ───────────────────────────────────────────────────────────────────

interface ViolationRule {
  id: string;
  condition: string;
  action: string;
  affectedBenefits: string;
}

interface RatingLabel {
  value: number;
  label: string;
}

// ─── Mock Data ───────────────────────────────────────────────────────────────

const DEFAULT_RATING_LABELS: RatingLabel[] = [
  { value: 1, label: "Below Expectations" },
  { value: 2, label: "Below Expectations" },
  { value: 3, label: "Meets Expectations"  },
  { value: 4, label: "Above Average"       },
  { value: 5, label: "Excellent"           },
];

const DEFAULT_RULES: ViolationRule[] = [
  { id: "1", condition: "3 HIGH violations",    action: "Auto-Suspension",        affectedBenefits: "Bonus, Merit Increase"       },
  { id: "2", condition: "1 CRITICAL violation", action: "Escalation to HR",       affectedBenefits: "All perks suspended"         },
  { id: "3", condition: "5 LOW violations",     action: "Formal Warning",         affectedBenefits: "Performance bonus reduced"   },
  { id: "4", condition: "2 failed PIPs",        action: "Escalation to Offboard", affectedBenefits: "All C&B benefits terminated" },
];

const FORMULA_ROWS = [
  { rating: "1–2", bonus: "0%",  merit: "0%",  promo: false },
  { rating: "3",   bonus: "5%",  merit: "3%",  promo: false },
  { rating: "4",   bonus: "10%", merit: "6%",  promo: true  },
  { rating: "5",   bonus: "15%", merit: "10%", promo: true  },
];

// ─── Page ────────────────────────────────────────────────────────────────────

export default function SystemAdminPerformancePage() {
  // Cycle toggles
  const [cycleEnabled,    setCycleEnabled]    = useState(true);
  const [selfProposed,    setSelfProposed]    = useState(true);
  const [autoBonuses,     setAutoBonuses]     = useState(true);
  const [industryKPIs,    setIndustryKPIs]    = useState(false);

  // Cycle dates
  const [cycleDates, setCycleDates] = useState({
    goalSettingStart: "2026-01-01",
    goalSettingEnd:   "2026-02-28",
    midYearReview:    "2026-06-15",
    yearEndReview:    "2026-11-01",
  });

  // PIP
  const [pipLimit,    setPipLimit]    = useState(2);
  const [pipDuration, setPipDuration] = useState("60");
  const [pipAction,   setPipAction]   = useState("Escalate to Termination (connects to Offboarding)");

  // Rating labels
  const [ratingLabels, setRatingLabels] = useState<RatingLabel[]>(DEFAULT_RATING_LABELS);

  // Violation rules
  const [rules, setRules] = useState<ViolationRule[]>(DEFAULT_RULES);
  const [newRule, setNewRule] = useState<Omit<ViolationRule, "id">>({
    condition: "", action: "", affectedBenefits: "",
  });

  const updateRatingLabel = (value: number, label: string) => {
    setRatingLabels(prev => prev.map(r => r.value === value ? { ...r, label } : r));
  };

  const handleAddRule = () => {
    if (!newRule.condition.trim() || !newRule.action.trim()) return;
    setRules(prev => [...prev, { id: Date.now().toString(), ...newRule }]);
    setNewRule({ condition: "", action: "", affectedBenefits: "" });
  };

  const handleDeleteRule = (id: string) => {
    setRules(prev => prev.filter(r => r.id !== id));
  };

  // Toggle row helper
  function ToggleRow({
    label, sub, value, onChange,
  }: { label: string; sub: string; value: boolean; onChange: () => void }) {
    return (
      <div className="flex items-center justify-between py-4 border-b border-border last:border-0">
        <div className="flex-1 pr-6">
          <p className="text-sm font-bold text-foreground">{label}</p>
          <p className="text-xs text-muted-foreground mt-0.5 leading-relaxed">{sub}</p>
        </div>
        <button
          onClick={onChange}
          className={`flex items-center gap-2 px-3 py-1.5 rounded-xl border font-bold text-xs transition-colors shrink-0
            ${value
              ? "bg-primary/10 border-primary text-primary"
              : "bg-muted border-border text-muted-foreground"}`}
        >
          {value
            ? <><ToggleRight className="h-4 w-4" /> On</>
            : <><ToggleLeft  className="h-4 w-4" /> Off</>}
        </button>
      </div>
    );
  }

  return (
    <div className="space-y-6 animate-in fade-in duration-500">

      {/* ── Hero ─────────────────────────────────────────────── */}
      <div className="rounded-2xl p-6 bg-gradient-to-r from-primary via-primary/90 to-blue-600 text-white">
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-4 flex-1">
            <div className="p-3 bg-white/10 rounded-xl border border-white/20 shrink-0">
              <Settings className="h-6 w-6" />
            </div>
            <div>
              <p className="text-[10px] font-bold tracking-widest uppercase text-white/70 mb-1">
                SYSTEM ADMINISTRATION
              </p>
              <h1 className="text-2xl font-bold mb-1">Performance Settings Panel</h1>
              <p className="text-sm text-white/85 leading-relaxed">
                Configure cycles, rating scales, PIP limits, and rule-based disciplinary logic.
                Changes apply to all employees in the next cycle.
              </p>
            </div>
          </div>
          <div className="bg-white/10 border border-white/20 rounded-xl px-5 py-4 text-center shrink-0">
            <p className="text-[9px] font-bold text-white/60 uppercase tracking-widest mb-1">MODULE STATUS</p>
            <div className="flex items-center justify-center gap-1.5 my-1">
              <span className="w-2 h-2 rounded-full bg-green-400" />
              <span className="text-green-400 text-sm font-bold tracking-widest">ACTIVE</span>
            </div>
            <p className="text-[9px] text-white/70 font-semibold">FY2026 Cycle Running</p>
          </div>
        </div>
      </div>

      {/* ── Performance Cycle Card ────────────────────────────── */}
      <Card className="p-6 border-border">
        <p className="text-base font-bold">Performance Cycle</p>
        <p className="text-xs text-muted-foreground mt-0.5 mb-4">Enable/disable the module and define key cycle dates</p>

        <div className="border-t border-border">
          <ToggleRow
            label="Performance Management Module"
            sub="Turn the entire performance cycle on or off system-wide"
            value={cycleEnabled}
            onChange={() => setCycleEnabled(v => !v)}
          />
          <ToggleRow
            label="Self-Proposed Goals"
            sub="Allow employees to draft goals for manager review"
            value={selfProposed}
            onChange={() => setSelfProposed(v => !v)}
          />
          <ToggleRow
            label="Auto-computed Bonuses"
            sub="Use rule engine to calculate performance bonuses automatically"
            value={autoBonuses}
            onChange={() => setAutoBonuses(v => !v)}
          />
          <ToggleRow
            label="Industry KPI Suggestions"
            sub="(Optional) Enable KPI search integration — mid-low priority"
            value={industryKPIs}
            onChange={() => setIndustryKPIs(v => !v)}
          />
        </div>

        {cycleEnabled && (
          <>
            <p className="text-[10px] font-bold text-muted-foreground uppercase tracking-widest mt-6 mb-3">
              CYCLE DATES — FY 2026
            </p>
            <div className="grid grid-cols-2 gap-3">
              {[
                { key: "goalSettingStart", label: "Goal Setting Start"  },
                { key: "goalSettingEnd",   label: "Goal Setting End"    },
                { key: "midYearReview",    label: "Mid-Year Review Date" },
                { key: "yearEndReview",    label: "Year-End Review Date" },
              ].map(({ key, label }) => (
                <div key={key}>
                  <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 flex items-center gap-1.5">
                    <Calendar className="h-3 w-3" />
                    {label}
                  </label>
                  <Input
                    type="date"
                    value={cycleDates[key as keyof typeof cycleDates]}
                    onChange={e => setCycleDates(prev => ({ ...prev, [key]: e.target.value }))}
                  />
                </div>
              ))}
            </div>
          </>
        )}
      </Card>

      {/* ── Rating Scale Config ───────────────────────────────── */}
      <Card className="p-6 border-border">
        <p className="text-base font-bold">Rating Scale</p>
        <p className="text-xs text-muted-foreground mt-0.5 mb-5">Likert 1–5 (fixed) — labels configurable</p>

        <div className="space-y-3">
          {ratingLabels.map(r => (
            <div key={r.value} className="flex items-center gap-4">
              <div className={`w-10 h-10 rounded-xl flex items-center justify-center font-bold text-base shrink-0 border-2
                ${r.value === 5 ? "bg-green-50 border-green-300 text-green-700"
                : r.value === 4 ? "bg-blue-50 border-blue-300 text-blue-700"
                : r.value === 3 ? "bg-amber-50 border-amber-300 text-amber-700"
                :                  "bg-red-50 border-red-300 text-red-700"}`}>
                {r.value}
              </div>
              <div className="flex items-center gap-1.5 flex-1">
                {[...Array(r.value)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 fill-amber-400 text-amber-400" />
                ))}
                {[...Array(5 - r.value)].map((_, i) => (
                  <Star key={i} className="h-3.5 w-3.5 text-border" />
                ))}
              </div>
              <Input
                className="flex-1"
                value={r.label}
                onChange={e => updateRatingLabel(r.value, e.target.value)}
                placeholder="Label description..."
              />
            </div>
          ))}
        </div>
      </Card>

      {/* ── PIP Configuration ────────────────────────────────── */}
      <Card className="p-6 border-border space-y-5">
        <div>
          <p className="text-base font-bold">PIP Configuration</p>
          <p className="text-xs text-muted-foreground mt-0.5">Performance Improvement Plan limits</p>
        </div>

        <div className="grid grid-cols-2 gap-4">
          {/* Max PIPs stepper */}
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-3 block">
              Max PIPs Per Employee / Year
            </label>
            <div className="flex items-center gap-3">
              <button
                onClick={() => setPipLimit(v => Math.max(1, v - 1))}
                className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-lg font-bold hover:bg-muted/80 transition-colors"
              >
                −
              </button>
              <div className="w-16 h-12 rounded-xl bg-primary/10 border-2 border-primary flex items-center justify-center">
                <span className="text-2xl font-bold text-primary">{pipLimit}</span>
              </div>
              <button
                onClick={() => setPipLimit(v => Math.min(5, v + 1))}
                className="w-9 h-9 rounded-xl bg-muted border border-border flex items-center justify-center text-lg font-bold hover:bg-muted/80 transition-colors"
              >
                +
              </button>
            </div>
          </div>

          {/* Duration */}
          <div>
            <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
              Default PIP Duration (Days)
            </label>
            <Input
              type="number"
              value={pipDuration}
              onChange={e => setPipDuration(e.target.value)}
              placeholder="e.g. 60"
            />
          </div>
        </div>

        {/* After failed PIPs action */}
        <div>
          <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-2 block">
            After {pipLimit} Failed PIP{pipLimit > 1 ? "s" : ""} — Action
          </label>
          <Input
            value={pipAction}
            onChange={e => setPipAction(e.target.value)}
            placeholder="e.g. Escalate to Termination"
          />
        </div>

        <div className="p-3 bg-amber-50 border border-amber-200 rounded-xl">
          <p className="text-xs text-amber-800 leading-relaxed">
            <span className="font-bold">Current rule:</span> After {pipLimit} failed PIP{pipLimit > 1 ? "s" : ""} — {pipAction}
          </p>
        </div>
      </Card>

      {/* ── Violation Rule Builder ────────────────────────────── */}
      <Card className="border-border overflow-hidden">
        <div className="p-6 border-b border-border flex items-start justify-between">
          <div>
            <p className="text-base font-bold">Violation Rule Builder</p>
            <p className="text-xs text-muted-foreground mt-0.5">
              Define disciplinary thresholds — executed by the rule engine
            </p>
          </div>
          <div className="p-2 bg-red-50 rounded-lg border border-red-200">
            <Shield className="h-4 w-4 text-red-600" />
          </div>
        </div>

        <div className="divide-y divide-border">
          {rules.map(rule => (
            <div key={rule.id} className="p-5 flex items-start gap-4 hover:bg-muted/20 transition-colors">
              <div className="p-2 bg-red-50 rounded-lg border border-red-200 shrink-0 mt-0.5">
                <AlertTriangle className="h-3.5 w-3.5 text-red-600" />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2 flex-wrap mb-1">
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">IF</span>
                  <span className="px-2 py-0.5 rounded-md bg-red-50 text-red-700 border border-red-200 text-xs font-bold">{rule.condition}</span>
                  <span className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide">→ THEN</span>
                  <span className="px-2 py-0.5 rounded-md bg-primary/10 text-primary border border-primary/20 text-xs font-bold">{rule.action}</span>
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="font-semibold">Affected benefits:</span> {rule.affectedBenefits}
                </p>
              </div>
              <button
                onClick={() => handleDeleteRule(rule.id)}
                className="p-1.5 rounded-lg hover:bg-red-50 text-muted-foreground hover:text-red-600 transition-colors shrink-0"
              >
                <Trash2 className="h-3.5 w-3.5" />
              </button>
            </div>
          ))}
        </div>

        <div className="p-6 bg-muted/20 border-t border-border">
          <p className="text-xs font-bold uppercase tracking-wide text-muted-foreground mb-3">Add New Rule</p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3 mb-3">
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5 block">Condition</label>
              <Input
                placeholder="e.g. 3 HIGH violations"
                value={newRule.condition}
                onChange={e => setNewRule(prev => ({ ...prev, condition: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5 block">Action</label>
              <Input
                placeholder="e.g. Auto-Suspension"
                value={newRule.action}
                onChange={e => setNewRule(prev => ({ ...prev, action: e.target.value }))}
              />
            </div>
            <div>
              <label className="text-[10px] font-bold text-muted-foreground uppercase tracking-wide mb-1.5 block">Affected Benefits</label>
              <Input
                placeholder="e.g. Bonus, Merit Increase"
                value={newRule.affectedBenefits}
                onChange={e => setNewRule(prev => ({ ...prev, affectedBenefits: e.target.value }))}
              />
            </div>
          </div>
          <Button
            size="sm"
            className="gap-1.5"
            onClick={handleAddRule}
            disabled={!newRule.condition.trim() || !newRule.action.trim()}
          >
            <Plus className="h-3.5 w-3.5" />
            Add Rule
          </Button>
        </div>
      </Card>

      {/* ── Bonus & Merit Formulas ────────────────────────────── */}
      <Card className="p-6 border-border">
        <p className="text-base font-bold">Bonus & Merit Formulas</p>
        <p className="text-xs text-muted-foreground mt-0.5 mb-5">Parameter-based computation tied to rating</p>

        <div className="rounded-xl border border-border overflow-hidden">
          {/* Header */}
          <div className="grid grid-cols-4 px-4 py-2.5 bg-muted/40 border-b border-border">
            {["RATING", "BONUS %", "MERIT %", "PROMO ELIGIBLE"].map(h => (
              <p key={h} className="text-[9px] font-bold text-muted-foreground uppercase tracking-widest">{h}</p>
            ))}
          </div>
          {/* Rows */}
          {FORMULA_ROWS.map(row => (
            <div key={row.rating} className="grid grid-cols-4 px-4 py-3 border-b border-border last:border-0 hover:bg-muted/20 transition-colors">
              <p className="text-sm font-bold">{row.rating}</p>
              <p className="text-sm font-semibold">{row.bonus}</p>
              <p className="text-sm font-semibold">{row.merit}</p>
              <div>
                {row.promo ? (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-green-50 text-green-700 border border-green-200 text-[10px] font-bold">
                    ✓ Eligible
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-red-50 text-red-600 border border-red-200 text-[10px] font-bold">
                    ✗ Not eligible
                  </span>
                )}
              </div>
            </div>
          ))}
        </div>

        <div className="mt-4 p-4 bg-primary/5 border border-primary/20 rounded-xl border-dashed">
          <p className="text-xs text-indigo-900 leading-relaxed">
            <span className="font-bold">INTEGRATION:</span> Approved outcomes auto-propagate to the{" "}
            <span className="text-primary font-bold">Compensation & Benefits</span> module.
            Bonuses reflect on the next payslip; merit increases update the salary baseline.
          </p>
        </div>
      </Card>

      {/* ── Save Settings ─────────────────────────────────────── */}
      <div className="flex justify-end gap-3 pb-6">
        <Button variant="outline">Discard Changes</Button>
        <Button>Save All Settings</Button>
      </div>

    </div>
  );
}
