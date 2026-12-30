import { useState, type FormEvent } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { toast } from "sonner";
import { AdminOnly } from "@/components/restaurant/admin-only";
import { EmptyState, ErrorState, LoadingState, PageHeading } from "@/components/restaurant/states";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  addExpense,
  addLoyaltyPoints,
  addSalary,
  createRefund,
  getFinancialSummary,
  issueGiftCard,
  listGiftCards,
  listMemberships,
  redeemGiftCard,
  reconcileCashRegister,
} from "@/lib/restaurant/api";
import { money } from "@/lib/restaurant/format";
import { call, errorMessage, useRead } from "@/lib/restaurant/store";

export const Route = createFileRoute("/dashboard/finance")({
  component: () => (
    <AdminOnly>
      <FinancePage />
    </AdminOnly>
  ),
});

function FinancePage() {
  const read = useRead((db, actor) => ({
    summary: getFinancialSummary(db, actor),
    expenses: db.expenses,
    refunds: db.refunds,
    salaries: db.salaries,
    payments: db.payments,
    discounts: db.discounts,
    giftCards: listGiftCards(db, actor),
    memberships: listMemberships(db, actor),
    cashRegisters: db.cashRegisters,
  }));
  const [expenseOpen, setExpenseOpen] = useState(false);
  const [expenseDescription, setExpenseDescription] = useState("");
  const [expenseCategory, setExpenseCategory] = useState("Ingredients");
  const [expenseAmount, setExpenseAmount] = useState("");
  const [expenseDate, setExpenseDate] = useState("");
  const [refundOrderId, setRefundOrderId] = useState("");
  const [refundAmount, setRefundAmount] = useState("");
  const [refundReason, setRefundReason] = useState("");
  const [giftAmount, setGiftAmount] = useState("");
  const [registerDate, setRegisterDate] = useState("");
  const [openingCash, setOpeningCash] = useState("");
  const [cashSales, setCashSales] = useState("");
  const [cashOut, setCashOut] = useState("");
  const [employeeName, setEmployeeName] = useState("");
  const [salaryMonth, setSalaryMonth] = useState("");
  const [grossSalary, setGrossSalary] = useState("");
  const [deductions, setDeductions] = useState("");
  const [membershipId, setMembershipId] = useState("");
  const [loyaltyPoints, setLoyaltyPoints] = useState("");
  const [redeemCode, setRedeemCode] = useState("");
  const [redeemAmount, setRedeemAmount] = useState("");
  const [error, setError] = useState<string | null>(null);

  function downloadCsv(filename: string, rows: (string | number)[][]) {
    const csv = rows
      .map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportFinancialReport() {
    if (read.status !== "ready") return;
    const s = read.data.summary;
    downloadCsv("aurelune-financial-report.csv", [
      ["Aurelune financial report"],
      ["Daily revenue", s.dailyRevenue],
      ["Monthly revenue", s.monthlyRevenue],
      ["Expenses", s.totalExpenses],
      ["Refunds", s.refunds],
      ["Discounts", s.discounts],
      ["VAT 5%", s.vat],
      ["Estimated profit", s.profit],
      [],
      ["Expense", "Category", "Amount", "Date"],
      ...read.data.expenses.map((expense) => [
        expense.description,
        expense.category,
        expense.amount,
        expense.date,
      ]),
    ]);
  }

  function submitExpense(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      call((db, actor) =>
        addExpense(db, actor, {
          description: expenseDescription,
          category: expenseCategory,
          amount: Number(expenseAmount),
          date: expenseDate,
          paidBy: "Admin",
        }),
      );
      setExpenseDescription("");
      setExpenseAmount("");
      setExpenseDate("");
      setExpenseOpen(false);
      toast.success("Expense recorded");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function submitRefund(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      call((db, actor) =>
        createRefund(db, actor, {
          orderId: refundOrderId,
          amount: Number(refundAmount),
          reason: refundReason,
          method: "cash",
        }),
      );
      setRefundOrderId("");
      setRefundAmount("");
      setRefundReason("");
      toast.success("Refund recorded");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function submitGiftCard(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const card = call((db, actor) => issueGiftCard(db, actor, { initialBalance: Number(giftAmount) }));
      setGiftAmount("");
      toast.success(`Gift card issued: ${card.code}`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function submitPoints(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      call((db, actor) => addLoyaltyPoints(db, actor, membershipId, Number(loyaltyPoints)));
      setMembershipId("");
      setLoyaltyPoints("");
      toast.success("Loyalty points added");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function submitGiftRedemption(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      const card = call((db, actor) =>
        redeemGiftCard(db, actor, redeemCode, Number(redeemAmount)),
      );
      setRedeemCode("");
      setRedeemAmount("");
      toast.success(`Gift card updated. ${money(card.balance)} remaining.`);
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function submitRegister(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      call((db, actor) =>
        reconcileCashRegister(db, actor, {
          date: registerDate,
          openingCash: Number(openingCash),
          cashSales: Number(cashSales),
          cashOut: Number(cashOut),
        }),
      );
      toast.success("Cash register reconciled");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  function submitSalary(event: FormEvent) {
    event.preventDefault();
    setError(null);
    try {
      call((db, actor) =>
        addSalary(db, actor, {
          employeeName,
          month: salaryMonth,
          gross: Number(grossSalary),
          deductions: Number(deductions),
        }),
      );
      setEmployeeName("");
      setSalaryMonth("");
      setGrossSalary("");
      setDeductions("");
      toast.success("Salary record added");
    } catch (err) {
      setError(errorMessage(err));
    }
  }

  return (
    <>
      <div className="flex flex-wrap items-start justify-between gap-3">
        <PageHeading title="Financial management">
          Revenue, expenses, VAT, refunds, payments and payroll.
        </PageHeading>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => window.print()}>Print / PDF</Button>
          <Button onClick={exportFinancialReport}>Download Excel CSV</Button>
        </div>
      </div>

      {read.status === "loading" ? <LoadingState label="Loading financial records" /> : null}
      {read.status === "error" ? <ErrorState message={read.error} /> : null}
      {read.status === "ready" ? (
        <>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["Today revenue", read.data.summary.dailyRevenue],
              ["Monthly revenue", read.data.summary.monthlyRevenue],
              ["Expenses", read.data.summary.totalExpenses],
              ["Estimated profit", read.data.summary.profit],
            ].map(([label, value]) => (
              <article key={String(label)} className="rounded-lg border bg-card p-5">
                <p className="text-sm text-muted-foreground">{label}</p>
                <p className="mt-2 font-display text-3xl font-semibold">{money(Number(value))}</p>
              </article>
            ))}
          </div>

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <Metric label="VAT (5%)" value={read.data.summary.vat} />
            <Metric label="Refunds" value={read.data.summary.refunds} />
            <Metric label="Discounts" value={read.data.summary.discounts} />
          </div>

          {error ? <div className="mt-5"><ErrorState message={error} /></div> : null}

          <div className="mt-8 grid gap-5 lg:grid-cols-2">
            <section className="rounded-lg border bg-card p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-semibold">Expenses</h2>
                <Button size="sm" variant="outline" onClick={() => setExpenseOpen((open) => !open)}>
                  {expenseOpen ? "Cancel" : "Add expense"}
                </Button>
              </div>
              {expenseOpen ? (
                <form onSubmit={submitExpense} className="mt-4 grid gap-3 sm:grid-cols-2">
                  <Field label="Description" value={expenseDescription} onChange={setExpenseDescription} />
                  <Field label="Category" value={expenseCategory} onChange={setExpenseCategory} />
                  <Field label="Amount" value={expenseAmount} onChange={setExpenseAmount} type="number" />
                  <Field label="Date" value={expenseDate} onChange={setExpenseDate} type="date" />
                  <Button type="submit" className="sm:col-span-2">Save expense</Button>
                </form>
              ) : null}
              {read.data.expenses.length ? (
                <ul className="mt-4 divide-y">
                  {read.data.expenses.slice(-5).reverse().map((expense) => (
                    <li key={expense.id} className="flex justify-between gap-3 py-3 text-sm">
                      <span><b>{expense.description}</b><br /><span className="text-muted-foreground">{expense.category} · {expense.date}</span></span>
                      <b>{money(expense.amount)}</b>
                    </li>
                  ))}
                </ul>
              ) : <EmptyState title="No expenses" />}
            </section>

            <section className="rounded-lg border bg-card p-5">
              <h2 className="text-xl font-semibold">Refund management</h2>
              <form onSubmit={submitRefund} className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Order ID" value={refundOrderId} onChange={setRefundOrderId} />
                <Field label="Amount" value={refundAmount} onChange={setRefundAmount} type="number" />
                <div className="sm:col-span-2">
                  <Field label="Reason" value={refundReason} onChange={setRefundReason} />
                </div>
                <Button type="submit" className="sm:col-span-2">Record refund</Button>
              </form>
              {read.data.refunds.length ? (
                <p className="mt-4 text-sm text-muted-foreground">{read.data.refunds.length} refunds recorded</p>
              ) : null}
            </section>

            <section className="rounded-lg border bg-card p-5">
              <h2 className="text-xl font-semibold">Gift cards</h2>
              <form onSubmit={submitGiftCard} className="mt-4 flex items-end gap-3">
                <div className="flex-1">
                  <Field label="Card value" value={giftAmount} onChange={setGiftAmount} type="number" />
                </div>
                <Button type="submit">Issue</Button>
              </form>
              {read.data.giftCards.length ? (
                <ul className="mt-4 divide-y">
                  {read.data.giftCards.map((card) => (
                    <li key={card.id} className="flex justify-between gap-3 py-3 text-sm">
                      <span><b className="font-mono">{card.code}</b><br /><span className="capitalize text-muted-foreground">{card.status}</span></span>
                      <b>{money(card.balance)}</b>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section className="rounded-lg border bg-card p-5">
              <h2 className="text-xl font-semibold">Membership tiers & loyalty</h2>
              <form onSubmit={submitPoints} className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="space-y-2">
                  <Label htmlFor="finance-member">Member</Label>
                  <select
                    id="finance-member"
                    value={membershipId}
                    onChange={(event) => setMembershipId(event.target.value)}
                    className="h-9 w-full rounded-md border bg-background px-3 text-sm"
                  >
                    <option value="">Choose member</option>
                    {read.data.memberships.map((member) => (
                      <option key={member.id} value={member.id}>
                        {member.name} · {member.tier} · {member.points} pts
                      </option>
                    ))}
                  </select>
                </div>
                <Field label="Points to add" value={loyaltyPoints} onChange={setLoyaltyPoints} type="number" />
                <Button type="submit" className="sm:col-span-2">Add loyalty points</Button>
              </form>
              {read.data.memberships.length ? (
                <ul className="mt-4 divide-y">
                  {read.data.memberships.map((member) => (
                    <li key={member.id} className="flex justify-between gap-3 py-3 text-sm">
                      <span><b>{member.name}</b><br /><span className="text-muted-foreground">{member.phone}</span></span>
                      <b>{member.tier} · {member.points} pts</b>
                    </li>
                  ))}
                </ul>
              ) : null}
            </section>

            <section className="rounded-lg border bg-card p-5">
              <h2 className="text-xl font-semibold">Redeem a gift card</h2>
              <form onSubmit={submitGiftRedemption} className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Gift card code" value={redeemCode} onChange={setRedeemCode} />
                <Field label="Redeem amount" value={redeemAmount} onChange={setRedeemAmount} type="number" />
                <Button type="submit" className="sm:col-span-2">Redeem</Button>
              </form>
            </section>

            <section className="rounded-lg border bg-card p-5">
              <h2 className="text-xl font-semibold">Cash register</h2>
              <form onSubmit={submitRegister} className="mt-4 grid gap-3 sm:grid-cols-2">
                <Field label="Date" value={registerDate} onChange={setRegisterDate} type="date" />
                <Field label="Opening cash" value={openingCash} onChange={setOpeningCash} type="number" />
                <Field label="Cash sales" value={cashSales} onChange={setCashSales} type="number" />
                <Field label="Cash out" value={cashOut} onChange={setCashOut} type="number" />
                <Button type="submit" className="sm:col-span-2">Reconcile register</Button>
              </form>
              {read.data.cashRegisters.length ? (
                <p className="mt-4 text-sm text-muted-foreground">
                  Latest register: {read.data.cashRegisters[read.data.cashRegisters.length - 1].date} ·
                  Closing {money(read.data.cashRegisters[read.data.cashRegisters.length - 1].closingCash)}
                </p>
              ) : null}
            </section>

            <section className="rounded-lg border bg-card p-5 lg:col-span-2">
              <h2 className="text-xl font-semibold">Employee salary records</h2>
              <form onSubmit={submitSalary} className="mt-4 grid gap-3 sm:grid-cols-4">
                <Field label="Employee" value={employeeName} onChange={setEmployeeName} />
                <Field label="Month" value={salaryMonth} onChange={setSalaryMonth} type="month" />
                <Field label="Gross" value={grossSalary} onChange={setGrossSalary} type="number" />
                <Field label="Deductions" value={deductions} onChange={setDeductions} type="number" />
                <Button type="submit" className="sm:col-span-4">Add salary record</Button>
              </form>
              {read.data.salaries.length ? (
                <div className="mt-5 overflow-x-auto">
                  <table className="w-full text-sm">
                    <thead className="border-b text-left text-muted-foreground">
                      <tr><th className="py-2">Employee</th><th>Month</th><th>Gross</th><th>Net</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {read.data.salaries.map((salary) => (
                        <tr key={salary.id} className="border-b">
                          <td className="py-3 font-medium">{salary.employeeName}</td>
                          <td>{salary.month}</td><td>{money(salary.gross)}</td><td>{money(salary.net)}</td><td className="capitalize">{salary.status}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : null}
            </section>
          </div>
        </>
      ) : null}
    </>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <article className="rounded-lg border bg-card p-4">
      <p className="text-sm text-muted-foreground">{label}</p>
      <p className="mt-1 font-display text-2xl font-semibold">{money(value)}</p>
    </article>
  );
}

function Field({
  label,
  value,
  onChange,
  type = "text",
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: string;
}) {
  const id = `finance-${label.toLowerCase().replaceAll(" ", "-")}`;
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      <Input id={id} type={type} value={value} onChange={(event) => onChange(event.target.value)} />
    </div>
  );
}
