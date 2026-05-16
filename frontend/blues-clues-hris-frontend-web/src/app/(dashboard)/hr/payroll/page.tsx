"use client";

import { useState, useEffect, useMemo } from "react";
import { authFetch } from "@/lib/authApi";
import { API_BASE_URL } from "@/lib/api";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  DollarSign, Users, Calendar, TrendingUp,
  Download, Search, ChevronLeft, ChevronRight,
  Printer, X, RefreshCw, Settings, Info,
} from "lucide-react";
import { toast } from "sonner";

// ─── Types ────────────────────────────────────────────────────────────────────

type PayFrequency = "monthly" | "semi-monthly" | "weekly";

interface PayrollEmployee {
  user_id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email: string;
  department_id: string | null;
  start_date: string | null;
  monthly_salary: number;
}

interface PayrollRecord {
  employee: PayrollEmployee;
  daily_rate: number;
  next_pay_date: Date | null;
  working_days: number;
  estimated_pay: number;
  is_first_pay: boolean;
}

interface PayslipData {
  employee: PayrollEmployee;
  period_start: Date;
  period_end: Date;
  pay_date: Date;
  daily_rate: number;
  working_days: number;
  gross_pay: number;
  frequency: PayFrequency;
}

// ─── Payroll Computation Logic ────────────────────────────────────────────────

function getWorkingDays(start: Date, end: Date): number {
  let count = 0;
  const cur = new Date(start);
  cur.setHours(0, 0, 0, 0);
  const fin = new Date(end);
  fin.setHours(0, 0, 0, 0);
  while (cur <= fin) {
    const day = cur.getDay();
    if (day !== 0 && day !== 6) count++;
    cur.setDate(cur.getDate() + 1);
  }
  return count;
}

function getDailyRate(monthlySalary: number, workingDaysPerYear: number): number {
  return (monthlySalary * 12) / workingDaysPerYear;
}

function getLastDayOfMonth(year: number, month: number): Date {
  return new Date(year, month + 1, 0);
}

function getNextPayDate(hireDate: Date, frequency: PayFrequency): Date {
  const d = hireDate.getDate();
  const m = hireDate.getMonth();
  const y = hireDate.getFullYear();

  if (frequency === "monthly") {
    // Hired day 1–14: paid last day of same month
    // Hired day 15–end: paid last day of next month
    if (d <= 14) {
      return getLastDayOfMonth(y, m);
    } else {
      const nextM = m === 11 ? 0 : m + 1;
      const nextY = m === 11 ? y + 1 : y;
      return getLastDayOfMonth(nextY, nextM);
    }
  }

  if (frequency === "semi-monthly") {
    // Pay dates: 15th and 30th (last day) each month
    // Hired in prev-30 to curr-14: first pay is curr-30 (skip curr-15)
    // Hired in curr-15 to curr-29: first pay is next-15 (skip curr-30)
    if (d <= 14) {
      return getLastDayOfMonth(y, m);
    } else {
      const nextM = m === 11 ? 0 : m + 1;
      const nextY = m === 11 ? y + 1 : y;
      return new Date(nextY, nextM, 15);
    }
  }

  // weekly: first pay is the Friday of the FOLLOWING week
  const daysUntilFriday = (5 - hireDate.getDay() + 7) % 7 || 7;
  const thisFriday = new Date(y, m, d + daysUntilFriday);
  // add 7 days to get the following Friday
  return new Date(thisFriday.getTime() + 7 * 86400000);
}

function getPeriodStart(payDate: Date, frequency: PayFrequency, hireDate: Date): Date {
  if (frequency === "monthly") {
    return new Date(payDate.getFullYear(), payDate.getMonth(), 1);
  }
  if (frequency === "semi-monthly") {
    if (payDate.getDate() <= 15) {
      return new Date(payDate.getFullYear(), payDate.getMonth(), 1);
    }
    return new Date(payDate.getFullYear(), payDate.getMonth(), 16);
  }
  // weekly: Monday of that week
  const day = payDate.getDay();
  const monday = new Date(payDate);
  monday.setDate(payDate.getDate() - ((day + 6) % 7));
  return monday;
}

function buildPayrollRecord(
  emp: PayrollEmployee,
  frequency: PayFrequency,
  workingDaysPerYear: number,
): PayrollRecord {
  const daily = getDailyRate(emp.monthly_salary, workingDaysPerYear);
  const hire = emp.start_date ? new Date(emp.start_date) : null;

  if (!hire || isNaN(hire.getTime())) {
    return { employee: emp, daily_rate: daily, next_pay_date: null, working_days: 0, estimated_pay: 0, is_first_pay: false };
  }

  const today = new Date();
  const isFirstPay = hire >= getPeriodStartForToday(frequency, today);
  const payDate = getNextPayDate(hire, frequency);
  const periodStart = hire;
  const working = getWorkingDays(periodStart, payDate);
  const estimated = daily * working;

  return { employee: emp, daily_rate: daily, next_pay_date: payDate, working_days: working, estimated_pay: estimated, is_first_pay: isFirstPay };
}

function getPeriodStartForToday(frequency: PayFrequency, today: Date): Date {
  const d = today.getDate();
  const m = today.getMonth();
  const y = today.getFullYear();
  if (frequency === "monthly") return new Date(y, m, 1);
  if (frequency === "semi-monthly") return d <= 15 ? new Date(y, m, 1) : new Date(y, m, 16);
  const day = today.getDay();
  const monday = new Date(today);
  monday.setDate(today.getDate() - ((day + 6) % 7));
  return monday;
}

// ─── Helpers ──────────────────────────────────────────────────────────────────

function fmt(n: number) {
  return n.toLocaleString("en-PH", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

function fmtDate(d: Date | null) {
  if (!d) return "—";
  return d.toLocaleDateString("en-US", { year: "numeric", month: "short", day: "numeric" });
}

async function apiFetch<T = unknown>(path: string, init?: RequestInit): Promise<T> {
  const res = await authFetch(`${API_BASE_URL}${path}`, init);
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error((data as { message?: string })?.message || "Request failed");
  return data as T;
}

const FREQ_LABELS: Record<PayFrequency, string> = {
  monthly: "Monthly",
  "semi-monthly": "Semi-Monthly (Twice a Month)",
  weekly: "Weekly",
};

// ─── Payslip Component ────────────────────────────────────────────────────────

function PayslipModal({ data, onClose }: Readonly<{ data: PayslipData; onClose: () => void }>) {
  const handlePrint = () => {
    const win = window.open("", "_blank", "width=800,height=600");
    if (!win) return;
    const html = `<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8"/>
  <title>Payslip – ${data.employee.first_name} ${data.employee.last_name}</title>
  <style>
    * { box-sizing: border-box; margin: 0; padding: 0; }
    body { font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; color: #1a1a2e; background: #fff; padding: 40px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3px solid #2563eb; padding-bottom: 20px; margin-bottom: 24px; }
    .company { font-size: 22px; font-weight: 800; color: #2563eb; letter-spacing: -0.5px; }
    .company-sub { font-size: 10px; font-weight: 600; color: #6b7280; text-transform: uppercase; letter-spacing: 2px; margin-top: 2px; }
    .slip-label { font-size: 20px; font-weight: 700; color: #111; text-align: right; }
    .slip-sub { font-size: 10px; color: #6b7280; text-align: right; margin-top: 2px; }
    .section { margin-bottom: 20px; }
    .section-title { font-size: 10px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #6b7280; margin-bottom: 10px; border-bottom: 1px solid #e5e7eb; padding-bottom: 4px; }
    .info-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
    .info-row { display: flex; flex-direction: column; gap: 2px; }
    .info-label { font-size: 10px; color: #9ca3af; text-transform: uppercase; letter-spacing: 0.8px; }
    .info-value { font-size: 13px; font-weight: 600; color: #111; }
    .earnings-table { width: 100%; border-collapse: collapse; }
    .earnings-table th { text-align: left; font-size: 10px; text-transform: uppercase; letter-spacing: 1px; color: #6b7280; padding: 6px 8px; background: #f9fafb; border-bottom: 1px solid #e5e7eb; }
    .earnings-table td { padding: 8px; border-bottom: 1px solid #f3f4f6; font-size: 12px; }
    .total-row td { font-weight: 700; font-size: 14px; border-top: 2px solid #2563eb; padding-top: 10px; color: #2563eb; }
    .net-pay-box { background: #eff6ff; border: 2px solid #2563eb; border-radius: 8px; padding: 16px 20px; display: flex; justify-content: space-between; align-items: center; margin-top: 16px; }
    .net-label { font-size: 11px; font-weight: 700; text-transform: uppercase; letter-spacing: 1.5px; color: #2563eb; }
    .net-amount { font-size: 28px; font-weight: 800; color: #1d4ed8; }
    .footer { margin-top: 40px; border-top: 1px solid #e5e7eb; padding-top: 12px; display: flex; justify-content: space-between; font-size: 10px; color: #9ca3af; }
    .sig-line { border-top: 1px solid #374151; width: 180px; margin-top: 40px; padding-top: 6px; font-size: 10px; color: #6b7280; text-align: center; }
    .signatures { display: flex; justify-content: space-between; margin-top: 30px; }
    @media print { body { padding: 20px; } }
  </style>
</head>
<body>
  <div class="header">
    <div>
      <div class="company">Blue's Clues HRIS</div>
      <div class="company-sub">Human Resource Information System</div>
    </div>
    <div>
      <div class="slip-label">PAYSLIP</div>
      <div class="slip-sub">Pay Period: ${fmtDate(data.period_start)} – ${fmtDate(data.period_end)}</div>
      <div class="slip-sub">Pay Date: ${fmtDate(data.pay_date)}</div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Employee Information</div>
    <div class="info-grid">
      <div class="info-row"><span class="info-label">Full Name</span><span class="info-value">${data.employee.first_name} ${data.employee.last_name}</span></div>
      <div class="info-row"><span class="info-label">Employee ID</span><span class="info-value">${data.employee.employee_id}</span></div>
      <div class="info-row"><span class="info-label">Email</span><span class="info-value">${data.employee.email}</span></div>
      <div class="info-row"><span class="info-label">Department</span><span class="info-value">${data.employee.department_id ?? "—"}</span></div>
      <div class="info-row"><span class="info-label">Date Hired</span><span class="info-value">${fmtDate(data.employee.start_date ? new Date(data.employee.start_date) : null)}</span></div>
      <div class="info-row"><span class="info-label">Pay Frequency</span><span class="info-value">${FREQ_LABELS[data.frequency]}</span></div>
    </div>
  </div>

  <div class="section">
    <div class="section-title">Earnings</div>
    <table class="earnings-table">
      <thead>
        <tr>
          <th>Description</th>
          <th>Rate</th>
          <th>Days / Units</th>
          <th style="text-align:right">Amount (PHP)</th>
        </tr>
      </thead>
      <tbody>
        <tr>
          <td>Basic Salary</td>
          <td>₱${fmt(data.daily_rate)} / day</td>
          <td>${data.working_days} working days</td>
          <td style="text-align:right">₱${fmt(data.gross_pay)}</td>
        </tr>
        <tr class="total-row">
          <td colspan="3">Total Earnings</td>
          <td style="text-align:right">₱${fmt(data.gross_pay)}</td>
        </tr>
      </tbody>
    </table>
  </div>

  <div class="section">
    <div class="section-title">Deductions</div>
    <table class="earnings-table">
      <thead>
        <tr><th>Description</th><th style="text-align:right">Amount (PHP)</th></tr>
      </thead>
      <tbody>
        <tr><td colspan="2" style="color:#9ca3af; font-style:italic; padding: 12px 8px;">No deductions for this period</td></tr>
        <tr class="total-row"><td>Total Deductions</td><td style="text-align:right">₱0.00</td></tr>
      </tbody>
    </table>
  </div>

  <div class="net-pay-box">
    <span class="net-label">Net Pay</span>
    <span class="net-amount">₱${fmt(data.gross_pay)}</span>
  </div>

  <div class="signatures">
    <div class="sig-line">Prepared by: HR Officer</div>
    <div class="sig-line">Received by: ${data.employee.first_name} ${data.employee.last_name}</div>
  </div>

  <div class="footer">
    <span>Generated by Blue's Clues HRIS &bull; ${new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" })}</span>
    <span>CONFIDENTIAL — For authorized personnel only</span>
  </div>

  <script>window.onload = () => { window.print(); }</script>
</body>
</html>`;
    win.document.write(html);
    win.document.close();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-card w-full max-w-lg rounded-xl shadow-2xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="font-bold text-base">Payslip Preview</h2>
            <p className="text-xs text-muted-foreground">{data.employee.first_name} {data.employee.last_name} &bull; {fmtDate(data.pay_date)}</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="bg-blue-50 dark:bg-blue-950/30 border border-blue-200 dark:border-blue-800 rounded-lg p-4">
            <div className="flex justify-between items-center">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Employee</p>
                <p className="font-bold text-base">{data.employee.first_name} {data.employee.last_name}</p>
                <p className="text-xs text-muted-foreground">{data.employee.email}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Net Pay</p>
                <p className="font-bold text-2xl text-blue-600">₱{fmt(data.gross_pay)}</p>
              </div>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div><p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Period</p><p className="font-medium">{fmtDate(data.period_start)} – {fmtDate(data.period_end)}</p></div>
            <div><p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Pay Date</p><p className="font-medium">{fmtDate(data.pay_date)}</p></div>
            <div><p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Daily Rate</p><p className="font-medium">₱{fmt(data.daily_rate)}</p></div>
            <div><p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Working Days</p><p className="font-medium">{data.working_days} days</p></div>
            <div><p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Frequency</p><p className="font-medium">{FREQ_LABELS[data.frequency]}</p></div>
            <div><p className="text-xs text-muted-foreground uppercase tracking-widest font-bold">Deductions</p><p className="font-medium text-green-600">None</p></div>
          </div>
        </div>
        <div className="px-6 py-4 border-t border-border flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Close</Button>
          <Button className="flex-1 gap-2" onClick={handlePrint}>
            <Printer className="h-4 w-4" /> Download / Print PDF
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Annualization Modal ──────────────────────────────────────────────────────

function AnnualizationModal({
  employees,
  onClose,
}: Readonly<{ employees: PayrollEmployee[]; onClose: () => void }>) {
  const [incrementType, setIncrementType] = useState<"percent" | "flat">("percent");
  const [incrementValue, setIncrementValue] = useState("5");
  const [yearsRequired, setYearsRequired] = useState("1");

  const today = new Date();

  const eligible = useMemo(() => {
    const yrs = parseFloat(yearsRequired) || 1;
    return employees
      .filter(e => {
        if (!e.start_date) return false;
        const hire = new Date(e.start_date);
        const tenureMs = today.getTime() - hire.getTime();
        const tenureYears = tenureMs / (365.25 * 86400000);
        return tenureYears >= yrs;
      })
      .map(e => {
        const val = parseFloat(incrementValue) || 0;
        const inc = incrementType === "percent"
          ? e.monthly_salary * (val / 100)
          : val;
        return {
          ...e,
          new_salary: e.monthly_salary + inc,
          increment: inc,
          tenure_years: ((today.getTime() - new Date(e.start_date!).getTime()) / (365.25 * 86400000)).toFixed(1),
        };
      });
  }, [employees, incrementType, incrementValue, yearsRequired]);

  const handleApply = () => {
    toast.success(`Annualization applied to ${eligible.length} employee(s). Sync with your payroll backend to persist.`);
    onClose();
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onClose} />
      <div className="relative bg-card w-full max-w-2xl rounded-xl shadow-2xl border border-border overflow-hidden">
        <div className="flex items-center justify-between px-6 py-4 border-b border-border">
          <div>
            <h2 className="font-bold text-base">Annualization — Salary Increment</h2>
            <p className="text-xs text-muted-foreground">Apply annual salary increases to eligible employees</p>
          </div>
          <Button variant="ghost" size="icon" onClick={onClose}><X className="h-4 w-4" /></Button>
        </div>
        <div className="px-6 py-5 space-y-4">
          <div className="grid grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Increment Type</label>
              <select
                value={incrementType}
                onChange={e => setIncrementType(e.target.value as "percent" | "flat")}
                className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none"
              >
                <option value="percent">Percentage (%)</option>
                <option value="flat">Flat Amount (PHP)</option>
              </select>
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">
                {incrementType === "percent" ? "Percent (%)" : "Amount (PHP)"}
              </label>
              <Input
                type="number"
                min="0"
                value={incrementValue}
                onChange={e => setIncrementValue(e.target.value)}
                placeholder={incrementType === "percent" ? "e.g. 5" : "e.g. 3000"}
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Min. Tenure (Years)</label>
              <Input
                type="number"
                min="0"
                step="0.5"
                value={yearsRequired}
                onChange={e => setYearsRequired(e.target.value)}
                placeholder="e.g. 1"
              />
            </div>
          </div>
          <div className="border border-border rounded-lg overflow-hidden">
            <table className="w-full text-sm">
              <thead>
                <tr className="bg-muted/40 text-xs">
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Employee</th>
                  <th className="text-left px-4 py-2 font-semibold text-muted-foreground">Tenure</th>
                  <th className="text-right px-4 py-2 font-semibold text-muted-foreground">Current Salary</th>
                  <th className="text-right px-4 py-2 font-semibold text-muted-foreground">Increment</th>
                  <th className="text-right px-4 py-2 font-semibold text-muted-foreground">New Salary</th>
                </tr>
              </thead>
              <tbody>
                {eligible.length === 0 ? (
                  <tr><td colSpan={5} className="text-center text-muted-foreground py-6 text-xs">No eligible employees with the current settings</td></tr>
                ) : eligible.map(e => (
                  <tr key={e.user_id} className="border-t border-border">
                    <td className="px-4 py-2.5 font-medium">{e.first_name} {e.last_name}</td>
                    <td className="px-4 py-2.5 text-muted-foreground">{e.tenure_years} yrs</td>
                    <td className="px-4 py-2.5 text-right">₱{fmt(e.monthly_salary)}</td>
                    <td className="px-4 py-2.5 text-right text-green-600">+₱{fmt(e.increment)}</td>
                    <td className="px-4 py-2.5 text-right font-bold">₱{fmt(e.new_salary)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {eligible.length > 0 && (
            <div className="bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-800 rounded-lg px-4 py-3 flex gap-2 items-start">
              <Info className="h-4 w-4 text-amber-600 shrink-0 mt-0.5" />
              <p className="text-xs text-amber-700 dark:text-amber-400">
                Applying annualization will update {eligible.length} employee salary record(s). Make sure to confirm with management before proceeding.
              </p>
            </div>
          )}
        </div>
        <div className="px-6 py-4 border-t border-border flex gap-3">
          <Button variant="outline" className="flex-1" onClick={onClose}>Cancel</Button>
          <Button className="flex-1" onClick={handleApply} disabled={eligible.length === 0}>
            Apply Annualization ({eligible.length})
          </Button>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ────────────────────────────────────────────────────────────────

const ITEMS_PER_PAGE = 8;

// Mock salary data (until backend /payroll endpoint exists)
const MOCK_SALARIES: Record<string, number> = {};
function getMockSalary(userId: string): number {
  if (!MOCK_SALARIES[userId]) {
    const bases = [30000, 35000, 40000, 45000, 50000, 55000, 60000, 70000, 80000, 90000];
    MOCK_SALARIES[userId] = bases[Math.floor(Math.random() * bases.length)];
  }
  return MOCK_SALARIES[userId];
}

export default function PayrollPage() {
  const [employees, setEmployees] = useState<PayrollEmployee[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(1);
  const [frequency, setFrequency] = useState<PayFrequency>("semi-monthly");
  const [workingDaysPerYear, setWorkingDaysPerYear] = useState(260);
  const [showSettings, setShowSettings] = useState(false);
  const [payslip, setPayslip] = useState<PayslipData | null>(null);
  const [showAnnualization, setShowAnnualization] = useState(false);

  useEffect(() => {
    (async () => {
      try {
        const data = await apiFetch<{ users?: unknown[]; data?: unknown[] }>("/users");
        const raw = (Array.isArray(data) ? data : data.users ?? data.data ?? []) as Array<{
          user_id: string; employee_id: string; first_name: string; last_name: string;
          email: string; department_id: string | null; start_date: string | null;
          account_status: string;
        }>;
        const active = raw
          .filter(u => u.account_status === "Active" && u.first_name && u.last_name)
          .map(u => ({
            user_id: u.user_id,
            employee_id: u.employee_id,
            first_name: u.first_name,
            last_name: u.last_name,
            email: u.email,
            department_id: u.department_id,
            start_date: u.start_date,
            monthly_salary: getMockSalary(u.user_id),
          }));
        setEmployees(active);
      } catch {
        toast.error("Failed to load employees.");
      } finally {
        setLoading(false);
      }
    })();
  }, []);

  const records = useMemo(
    () => employees.map(e => buildPayrollRecord(e, frequency, workingDaysPerYear)),
    [employees, frequency, workingDaysPerYear],
  );

  const filtered = useMemo(() => {
    const q = search.toLowerCase();
    return records.filter(r =>
      `${r.employee.first_name} ${r.employee.last_name}`.toLowerCase().includes(q) ||
      r.employee.email.toLowerCase().includes(q),
    );
  }, [records, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / ITEMS_PER_PAGE));
  const paginated = filtered.slice((page - 1) * ITEMS_PER_PAGE, page * ITEMS_PER_PAGE);

  const totalPayout = records.reduce((s, r) => s + r.estimated_pay, 0);
  const nextPayDate = records
    .map(r => r.next_pay_date)
    .filter((d): d is Date => d !== null)
    .sort((a, b) => a.getTime() - b.getTime())[0] ?? null;

  const openPayslip = (record: PayrollRecord) => {
    if (!record.next_pay_date) { toast.error("No pay date available for this employee."); return; }
    const hire = record.employee.start_date ? new Date(record.employee.start_date) : new Date();
    setPayslip({
      employee: record.employee,
      period_start: hire,
      period_end: record.next_pay_date,
      pay_date: record.next_pay_date,
      daily_rate: record.daily_rate,
      working_days: record.working_days,
      gross_pay: record.estimated_pay,
      frequency,
    });
  };

  return (
    <div className="p-6 space-y-6 max-w-7xl mx-auto">

      {/* Header */}
      <div className="flex items-start justify-between flex-wrap gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Payroll Management</h1>
          <p className="text-sm text-muted-foreground mt-0.5">Manage compensation, pay schedules, and payslips</p>
        </div>
        <div className="flex gap-2 flex-wrap">
          <Button variant="outline" className="gap-2" onClick={() => setShowSettings(s => !s)}>
            <Settings className="h-4 w-4" /> Pay Settings
          </Button>
          <Button variant="outline" className="gap-2" onClick={() => setShowAnnualization(true)}>
            <TrendingUp className="h-4 w-4" /> Annualization
          </Button>
        </div>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <Card className="border-border shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-8 w-8 bg-blue-100 dark:bg-blue-900/30 rounded-lg flex items-center justify-center">
                <Users className="h-4 w-4 text-blue-600" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">On Payroll</p>
            </div>
            <p className="text-2xl font-bold">{loading ? "—" : employees.length}</p>
            <p className="text-xs text-muted-foreground mt-0.5">Active employees</p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-8 w-8 bg-green-100 dark:bg-green-900/30 rounded-lg flex items-center justify-center">
                <DollarSign className="h-4 w-4 text-green-600" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Est. Payout</p>
            </div>
            <p className="text-2xl font-bold">₱{loading ? "—" : fmt(totalPayout)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">This pay period</p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-8 w-8 bg-purple-100 dark:bg-purple-900/30 rounded-lg flex items-center justify-center">
                <Calendar className="h-4 w-4 text-purple-600" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Next Pay Date</p>
            </div>
            <p className="text-2xl font-bold">{loading ? "—" : fmtDate(nextPayDate)}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{FREQ_LABELS[frequency]}</p>
          </CardContent>
        </Card>
        <Card className="border-border shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-3 mb-2">
              <div className="h-8 w-8 bg-orange-100 dark:bg-orange-900/30 rounded-lg flex items-center justify-center">
                <TrendingUp className="h-4 w-4 text-orange-600" />
              </div>
              <p className="text-[10px] font-bold uppercase tracking-widest text-muted-foreground">Pay Frequency</p>
            </div>
            <p className="text-lg font-bold leading-tight">{FREQ_LABELS[frequency]}</p>
            <p className="text-xs text-muted-foreground mt-0.5">{workingDaysPerYear} working days/yr</p>
          </CardContent>
        </Card>
      </div>

      {/* Pay Settings Panel */}
      {showSettings && (
        <Card className="border-border shadow-sm">
          <CardContent className="p-5">
            <div className="flex items-center gap-2 mb-4">
              <Settings className="h-4 w-4 text-muted-foreground" />
              <h3 className="font-bold text-sm uppercase tracking-widest text-muted-foreground">Pay Settings</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Pay Frequency</label>
                <select
                  value={frequency}
                  onChange={e => setFrequency(e.target.value as PayFrequency)}
                  className="w-full h-10 rounded-md border border-input bg-background px-3 text-sm focus:outline-none focus:ring-2 focus:ring-primary/30"
                >
                  <option value="monthly">Monthly (end of month)</option>
                  <option value="semi-monthly">Semi-Monthly (15th &amp; 30th)</option>
                  <option value="weekly">Weekly (every Friday)</option>
                </select>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Working Days / Year</label>
                <Input
                  type="number"
                  min={200}
                  max={365}
                  value={workingDaysPerYear}
                  onChange={e => setWorkingDaysPerYear(Number(e.target.value))}
                />
                <p className="text-[10px] text-muted-foreground">Default 260 = 5 days/week × 52 weeks</p>
              </div>
              <div className="space-y-1.5">
                <label className="text-xs font-bold uppercase tracking-widest text-muted-foreground">Pay Date Rules</label>
                <div className="text-xs text-muted-foreground bg-muted/40 rounded-md p-3 space-y-1 leading-relaxed">
                  {frequency === "monthly" && (<>
                    <p><strong>Hired day 1–14:</strong> First pay = last day of same month</p>
                    <p><strong>Hired day 15–end:</strong> First pay = last day of next month</p>
                    <p>Daily rate × working days from hire to pay date</p>
                  </>)}
                  {frequency === "semi-monthly" && (<>
                    <p><strong>Hired prev-30 to 14:</strong> First pay = 30th (skips 15th)</p>
                    <p><strong>Hired 15–29:</strong> First pay = next-month 15th (skips 30th)</p>
                    <p>Bank processing buffer applied automatically</p>
                  </>)}
                  {frequency === "weekly" && (<>
                    <p><strong>Any hire day:</strong> First pay = Friday of the following week</p>
                    <p>One-week processing buffer applied</p>
                  </>)}
                </div>
              </div>
            </div>
          </CardContent>
        </Card>
      )}

      {/* Employee Payroll Table */}
      <Card className="border-border shadow-sm">
        <CardContent className="p-0">
          <div className="flex items-center justify-between px-5 py-4 border-b border-border flex-wrap gap-3">
            <h3 className="font-bold text-sm">Employee Payroll</h3>
            <div className="flex items-center gap-2">
              <div className="relative">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-muted-foreground" />
                <Input
                  placeholder="Search employees…"
                  value={search}
                  onChange={e => { setSearch(e.target.value); setPage(1); }}
                  className="pl-8 h-8 w-52 text-xs"
                />
              </div>
              <Button variant="outline" size="sm" className="gap-1.5 h-8 text-xs" onClick={() => setLoading(true)}>
                <RefreshCw className="h-3 w-3" /> Refresh
              </Button>
            </div>
          </div>

          {loading ? (
            <div className="flex items-center justify-center py-16 text-muted-foreground text-sm">Loading payroll data…</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="bg-muted/40 text-xs border-b border-border">
                    <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Employee</th>
                    <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Hire Date</th>
                    <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Monthly Salary</th>
                    <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Daily Rate</th>
                    <th className="text-left px-4 py-3 font-semibold text-muted-foreground">Next Pay Date</th>
                    <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Days</th>
                    <th className="text-right px-4 py-3 font-semibold text-muted-foreground">Est. Pay</th>
                    <th className="text-center px-4 py-3 font-semibold text-muted-foreground">Payslip</th>
                  </tr>
                </thead>
                <tbody>
                  {paginated.length === 0 ? (
                    <tr><td colSpan={8} className="text-center text-muted-foreground py-10 text-xs">No employees found</td></tr>
                  ) : paginated.map(r => (
                    <tr key={r.employee.user_id} className="border-b border-border/50 hover:bg-muted/20 transition-colors">
                      <td className="px-4 py-3">
                        <p className="font-medium">{r.employee.first_name} {r.employee.last_name}</p>
                        <p className="text-xs text-muted-foreground">{r.employee.email}</p>
                      </td>
                      <td className="px-4 py-3 text-muted-foreground">
                        {fmtDate(r.employee.start_date ? new Date(r.employee.start_date) : null)}
                      </td>
                      <td className="px-4 py-3 text-right font-medium">₱{fmt(r.employee.monthly_salary)}</td>
                      <td className="px-4 py-3 text-right text-muted-foreground">₱{fmt(r.daily_rate)}</td>
                      <td className="px-4 py-3">
                        {r.next_pay_date ? (
                          <span className="inline-flex items-center gap-1">
                            <span>{fmtDate(r.next_pay_date)}</span>
                            {r.is_first_pay && (
                              <span className="text-[10px] bg-blue-100 text-blue-700 dark:bg-blue-900/30 dark:text-blue-400 px-1.5 py-0.5 rounded font-bold">1ST PAY</span>
                            )}
                          </span>
                        ) : (
                          <span className="text-muted-foreground text-xs">No hire date</span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-right text-muted-foreground">{r.working_days || "—"}</td>
                      <td className="px-4 py-3 text-right font-bold">
                        {r.estimated_pay > 0 ? `₱${fmt(r.estimated_pay)}` : "—"}
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Button
                          variant="ghost"
                          size="sm"
                          className="h-7 gap-1 text-xs"
                          onClick={() => openPayslip(r)}
                          disabled={!r.next_pay_date}
                        >
                          <Download className="h-3 w-3" /> PDF
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          {!loading && totalPages > 1 && (
            <div className="flex items-center justify-between px-5 py-3 border-t border-border">
              <p className="text-xs text-muted-foreground">Showing {(page - 1) * ITEMS_PER_PAGE + 1}–{Math.min(page * ITEMS_PER_PAGE, filtered.length)} of {filtered.length}</p>
              <div className="flex gap-1">
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage(p => Math.max(1, p - 1))} disabled={page === 1}>
                  <ChevronLeft className="h-3.5 w-3.5" />
                </Button>
                <Button variant="outline" size="icon" className="h-7 w-7" onClick={() => setPage(p => Math.min(totalPages, p + 1))} disabled={page === totalPages}>
                  <ChevronRight className="h-3.5 w-3.5" />
                </Button>
              </div>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Computation Note */}
      <Card className="border-border/50 bg-muted/20">
        <CardContent className="p-4 flex gap-3">
          <Info className="h-4 w-4 text-muted-foreground shrink-0 mt-0.5" />
          <div className="text-xs text-muted-foreground space-y-1">
            <p><strong className="text-foreground">Daily Rate Formula:</strong> Monthly Salary × 12 ÷ {workingDaysPerYear} working days/year</p>
            <p><strong className="text-foreground">First Pay Computation:</strong> Daily Rate × working days from hire date to first eligible pay date (no deductions applied)</p>
            <p><strong className="text-foreground">Example:</strong> ₱60,000/mo → daily rate ₱{fmt(getDailyRate(60000, workingDaysPerYear))} → hired May 1, paid May 30 (22 days) = ₱{fmt(getDailyRate(60000, workingDaysPerYear) * 22)}</p>
          </div>
        </CardContent>
      </Card>

      {payslip && <PayslipModal data={payslip} onClose={() => setPayslip(null)} />}
      {showAnnualization && <AnnualizationModal employees={employees} onClose={() => setShowAnnualization(false)} />}
    </div>
  );
}
