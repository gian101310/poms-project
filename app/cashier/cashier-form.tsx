"use client";
import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { submitCashReport } from "./actions";
import { calculateCodTotal, calculateExpectedMoneyDrop } from "@/lib/cashier-calculations";
import { Calculator, Plus, Printer, Save, Trash2 } from "lucide-react";

const expenseVendors = ["Carrefour", "Borders", "Daiso", "Custom"];
type TipLine = { id: number; groomer: string; amount: string };
type ExpenseLine = { id: number; amount: string; vendor: string; customVendor: string; reason: string };
type ReceiptData = {
  branchName: string;
  reportDate: string;
  printedAt: string;
  staffName: string;
  hikeCash: string;
  instashopCod: string;
  webCod: string;
  phoneOrderCod: string;
  codTotal: string;
  expectedMoneyDrop: string;
  moneyDrop: string;
  hikeCard: string;
  actualCard: string;
  cardMachine1: string;
  cardMachine2: string;
  closingFloat: string;
  cardTips: string;
  expenses: string;
  changeReturned: string;
  tipBreakdown: string;
  expenseBreakdown: string;
  analysis: string;
};

function emptyTipLine(id: number): TipLine {
  return { id, groomer: "", amount: "" };
}

function emptyExpenseLine(id: number): ExpenseLine {
  return { id, amount: "", vendor: "Carrefour", customVendor: "", reason: "" };
}

function amount(value: string) {
  const n = Number(value);
  return Number.isFinite(n) ? n : 0;
}

function money(value: number) {
  return `AED ${value.toLocaleString("en-AE", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (char) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    "\"": "&quot;",
    "'": "&#39;",
  }[char] ?? char));
}

function phaseText(phase: "opening" | "shift_change" | "closing") {
  if (phase === "shift_change") return "Shift change";
  if (phase === "closing") return "Closing";
  return "Opening";
}

export function CashierForm({
  today,
  storeId,
  branchName,
  standardFloat,
  staff,
  groomers,
}: {
  today: string;
  storeId: string;
  branchName: string;
  standardFloat?: number | null;
  staff: any[];
  groomers: any[];
}) {
  const formRef = useRef<HTMLFormElement>(null);
  const router = useRouter();
  const [pending, start] = useTransition();
  const [phase, setPhase] = useState<"opening" | "shift_change" | "closing">("opening");
  const [reportDate, setReportDate] = useState(today);
  const [openingFloat, setOpeningFloat] = useState("");
  const [closingFloat, setClosingFloat] = useState("");
  const [hikeCash, setHikeCash] = useState("");
  const [instashopCod, setInstashopCod] = useState("");
  const [webCod, setWebCod] = useState("");
  const [phoneOrderCod, setPhoneOrderCod] = useState("");
  const [hikeCard, setHikeCard] = useState("");
  const [actualCash, setActualCash] = useState("");
  const [cardMachine1, setCardMachine1] = useState("");
  const [cardMachine2, setCardMachine2] = useState("");
  const [submittedBy, setSubmittedBy] = useState("");
  const [tipLines, setTipLines] = useState<TipLine[]>([emptyTipLine(1)]);
  const [expenseLines, setExpenseLines] = useState<ExpenseLine[]>([emptyExpenseLine(1)]);
  const [lastReceipt, setLastReceipt] = useState<ReceiptData | null>(null);
  const isOpening = phase === "opening";
  const isClosing = phase === "closing";
  const visiblePhaseFloat = phase === "shift_change" ? openingFloat : closingFloat;
  const actualCardAmount = amount(cardMachine1) + amount(cardMachine2);
  const actualCard = isOpening ? "" : actualCardAmount.toFixed(2);
  const tipTotal = useMemo(
    () => tipLines.reduce((total, line) => total + amount(line.amount), 0),
    [tipLines],
  );
  const expenseTotal = useMemo(
    () => expenseLines.reduce((total, line) => total + amount(line.amount), 0),
    [expenseLines],
  );
  const codTotal = calculateCodTotal({
    instashopCod: amount(instashopCod),
    webCod: amount(webCod),
    phoneOrderCod: amount(phoneOrderCod),
  });

  const calc = useMemo(() => {
    const tip = tipTotal;
    const exp = expenseTotal;
    const expectedMoneyDrop = isOpening ? 0 : calculateExpectedMoneyDrop({
      hikeCash: amount(hikeCash),
      instashopCod: amount(instashopCod),
      webCod: amount(webCod),
      phoneOrderCod: amount(phoneOrderCod),
      cardTips: tip,
      expenses: exp,
    });
    const expectedCardWithTips = isOpening ? 0 : amount(hikeCard) + tip;
    const moneyDrop = isOpening ? 0 : amount(actualCash);
    const rawCashVariance = isOpening ? 0 : moneyDrop - expectedMoneyDrop;
    const change = isOpening ? 0 : Math.max(0, rawCashVariance);
    const cashVariance = isOpening ? 0 : rawCashVariance - change;
    const cardVariance = isOpening ? 0 : actualCardAmount - expectedCardWithTips;
    const totalVariance = cashVariance + cardVariance;
    const activeFloat = phase === "closing" ? amount(closingFloat) : amount(openingFloat);
    const standardVariance = standardFloat == null ? 0 : activeFloat - standardFloat;
    const floatVariance = standardFloat == null
      ? (phase !== "opening" && openingFloat && closingFloat ? amount(closingFloat) - amount(openingFloat) : 0)
      : standardVariance;
    const analysis = [
      codTotal > 0 ? `${money(codTotal)} in COD cash is added to Hike cash for the expected money drop.` : "",
      tip > 0 ? `Card is expected to be higher by ${money(tip)} because card tips are included in card machine payments.` : "",
      tip > 0 ? `Cash is expected to be lower by ${money(tip)} because card tips are paid out from cash.` : "",
      exp > 0 ? `Cash is expected to be lower by ${money(exp)} because shop expenses were paid out from cash.` : "",
      change > 0 ? `Cash drop is higher by ${money(change)} because change must be returned; this is not treated as a discrepancy.` : "",
      Math.abs(totalVariance) < 0.01 ? "After adjustments, cash and card are balanced." : `After adjustments, remaining variance is ${money(totalVariance)}.`,
    ].filter(Boolean).join(" ");
    return { expectedMoneyDrop, expectedCardWithTips, moneyDrop, change, rawCashVariance, cashVariance, cardVariance, totalVariance, floatVariance, standardVariance, analysis };
  }, [actualCardAmount, actualCash, closingFloat, codTotal, expenseTotal, hikeCard, hikeCash, instashopCod, isOpening, openingFloat, phase, phoneOrderCod, standardFloat, tipTotal, webCod]);

  function updateTipLine(id: number, patch: Partial<TipLine>) {
    setTipLines((lines) => lines.map((line) => line.id === id ? { ...line, ...patch } : line));
  }

  function addTipLine() {
    setTipLines((lines) => {
      if (lines.length >= 4) return lines;
      const nextId = Math.max(0, ...lines.map((line) => line.id)) + 1;
      return [...lines, emptyTipLine(nextId)];
    });
  }

  function removeTipLine(id: number) {
    setTipLines((lines) => {
      const next = lines.filter((line) => line.id !== id);
      return next.length ? next : [emptyTipLine(1)];
    });
  }

  function updateExpenseLine(id: number, patch: Partial<ExpenseLine>) {
    setExpenseLines((lines) => lines.map((line) => line.id === id ? { ...line, ...patch } : line));
  }

  function addExpenseLine() {
    setExpenseLines((lines) => {
      if (lines.length >= 6) return lines;
      const nextId = Math.max(0, ...lines.map((line) => line.id)) + 1;
      return [...lines, emptyExpenseLine(nextId)];
    });
  }

  function removeExpenseLine(id: number) {
    setExpenseLines((lines) => {
      const next = lines.filter((line) => line.id !== id);
      return next.length ? next : [emptyExpenseLine(1)];
    });
  }

  function expenseBreakdown() {
    return expenseLines
      .map((line) => {
        const lineAmount = amount(line.amount);
        const vendor = line.vendor === "Custom" ? line.customVendor.trim() : line.vendor;
        return {
          amount: lineAmount,
          vendor,
          reason: line.reason.trim(),
          hasDetail: lineAmount > 0 || Boolean(vendor) || Boolean(line.reason.trim()),
        };
      })
      .filter((line) => line.hasDetail)
      .map((line, index) => {
        const parts = [`Expense ${index + 1}: AED ${line.amount.toFixed(2)}`];
        if (line.vendor) parts.push(line.vendor);
        if (line.reason) parts.push(line.reason);
        return parts.join(" - ");
      })
      .join("\n");
  }

  function tipBreakdown() {
    return tipLines
      .map((line) => ({
        amount: amount(line.amount),
        groomer: line.groomer.trim(),
        hasDetail: amount(line.amount) > 0 || Boolean(line.groomer.trim()),
      }))
      .filter((line) => line.hasDetail)
      .map((line, index) => {
        const parts = [`Tip ${index + 1}: AED ${line.amount.toFixed(2)}`];
        if (line.groomer) parts.push(line.groomer);
        return parts.join(" - ");
      })
      .join("\n");
  }

  function staffLabel(id: string) {
    const person = staff.find((s) => s.id === id);
    return person ? `${person.full_name} (${person.employee_code})` : "-";
  }

  function printReceipt(receipt: ReceiptData) {
    const rows = [
      ["Date", escapeHtml(receipt.reportDate)],
      ["Time", escapeHtml(receipt.printedAt)],
      ["Staff", escapeHtml(receipt.staffName)],
      ["Hike Cash", money(amount(receipt.hikeCash))],
      ["Instashop COD", money(amount(receipt.instashopCod))],
      ["Web COD", money(amount(receipt.webCod))],
      ["Phone Order COD", money(amount(receipt.phoneOrderCod))],
      ["COD Total", money(amount(receipt.codTotal))],
      ["Expected Money Drop", money(amount(receipt.expectedMoneyDrop))],
      ["Actual Money Drop", money(amount(receipt.moneyDrop))],
      ["Hike Card", money(amount(receipt.hikeCard))],
      ["Card Machine 1", money(amount(receipt.cardMachine1))],
      ["Card Machine 2", money(amount(receipt.cardMachine2))],
      ["Actual Card", money(amount(receipt.actualCard))],
      ["Card Tips", money(amount(receipt.cardTips))],
      ["Expenses", money(amount(receipt.expenses))],
      ["Change Return", money(amount(receipt.changeReturned))],
      ["Closing Float", money(amount(receipt.closingFloat))],
    ];
    const tipLines = receipt.tipBreakdown
      .split("\n")
      .filter(Boolean)
      .map((line) => `<div class="detail">${escapeHtml(line)}</div>`)
      .join("");
    const expenseLines = receipt.expenseBreakdown
      .split("\n")
      .filter(Boolean)
      .map((line) => `<div class="detail">${escapeHtml(line)}</div>`)
      .join("");
    const html = `<!doctype html>
<html>
  <head>
    <title>Cashier Receipt</title>
    <style>
      @page { size: 80mm auto; margin: 3mm; }
      * { box-sizing: border-box; }
      body { width: 72mm; margin: 0; color: #000; font: 12px/1.35 ui-monospace, SFMono-Regular, Menlo, Consolas, monospace; }
      h1 { margin: 0 0 3mm; text-align: center; font-size: 15px; }
      .sub { margin: 0 0 3mm; text-align: center; font-size: 11px; }
      .line { border-top: 1px dashed #000; margin: 2mm 0; }
      .row { display: flex; justify-content: space-between; gap: 3mm; margin: 1.2mm 0; }
      .label { white-space: nowrap; }
      .value { text-align: right; font-weight: 700; overflow-wrap: anywhere; }
      .section { margin-top: 3mm; font-weight: 700; font-size: 11px; }
      .detail { margin: 1mm 0; font-size: 11px; overflow-wrap: anywhere; }
      .note { margin-top: 3mm; font-size: 11px; }
    </style>
  </head>
  <body>
    <h1>Cashier Closing</h1>
    <p class="sub">${escapeHtml(receipt.branchName)}</p>
    <div class="line"></div>
    ${rows.map(([label, value]) => `<div class="row"><span class="label">${label}</span><span class="value">${value}</span></div>`).join("")}
    ${tipLines ? `<div class="line"></div><div class="section">Groomer Tips</div>${tipLines}` : ""}
    ${expenseLines ? `<div class="line"></div><div class="section">Expenses</div>${expenseLines}` : ""}
    <div class="line"></div>
    <p class="note">${escapeHtml(receipt.analysis)}</p>
    <p class="note">Attach this receipt to the money drop.</p>
    <script>window.print(); window.onafterprint = () => window.close();</script>
  </body>
</html>`;
    const win = window.open("", "_blank", "width=320,height=640");
    if (!win) {
      alert("Please allow popups to print the receipt.");
      return;
    }
    win.document.write(html);
    win.document.close();
  }

  function submit(fd: FormData) {
    const expenses = isOpening ? "" : expenseTotal.toFixed(2);
    const tips = isOpening ? "" : tipTotal.toFixed(2);
    const tipsDetail = isOpening ? "" : tipBreakdown();
    const expenseDetail = isOpening ? "" : expenseBreakdown();
    const receipt: ReceiptData | null = phase === "closing"
      ? {
        branchName,
        reportDate,
        printedAt: new Date().toLocaleString("en-AE", { dateStyle: "short", timeStyle: "short" }),
        staffName: staffLabel(submittedBy),
        hikeCash,
        instashopCod,
        webCod,
        phoneOrderCod,
        codTotal: codTotal.toFixed(2),
        expectedMoneyDrop: calc.expectedMoneyDrop.toFixed(2),
        moneyDrop: calc.moneyDrop.toFixed(2),
        hikeCard,
        actualCard,
        cardMachine1,
        cardMachine2,
        closingFloat,
        cardTips: tips,
        expenses,
        changeReturned: calc.change.toFixed(2),
        tipBreakdown: tipsDetail,
        expenseBreakdown: expenseDetail,
        analysis: calc.analysis,
      }
      : null;
    fd.set("store_id", storeId);
    fd.set("opening_float", phase === "closing" ? "" : openingFloat);
    fd.set("closing_float", phase === "closing" ? closingFloat : "");
    fd.set("cash_sales", isOpening ? "" : calc.moneyDrop.toFixed(2));
    fd.set("card_sales", isOpening ? "" : actualCard);
    fd.set("expected_cash", isOpening ? "" : hikeCash);
    fd.set("instashop_cod", isOpening ? "" : instashopCod);
    fd.set("web_cod", isOpening ? "" : webCod);
    fd.set("phone_order_cod", isOpening ? "" : phoneOrderCod);
    fd.set("counted_cash", isOpening ? "" : calc.moneyDrop.toFixed(2));
    fd.set("expected_card", isOpening ? "" : hikeCard);
    fd.set("actual_card", isOpening ? "" : actualCard);
    fd.set("card_machine_1", isOpening ? "" : cardMachine1);
    fd.set("card_machine_2", isOpening ? "" : cardMachine2);
    fd.set("tips", tips);
    fd.set("card_tip_amount", tips);
    fd.set("tip_lines", tipsDetail);
    fd.set("expenses", expenses);
    fd.set("shop_purchase_amount", expenses);
    fd.set("expense_lines", expenseDetail);
    fd.set("change_returned", isOpening ? "" : calc.change.toFixed(2));
    fd.set("auto_analysis", isOpening ? "" : calc.analysis);
    fd.set("missing_amount", String(calc.cashVariance.toFixed(2)));
    fd.set("card_variance", String(calc.cardVariance.toFixed(2)));
    fd.set("received_correct", Math.abs(calc.totalVariance) < 0.01 ? "yes" : "no");
    start(async () => {
      const result = await submitCashReport(fd);
      if (result?.error) {
        alert(result.error);
        return;
      }
      setLastReceipt(receipt);
      formRef.current?.reset();
      setPhase("opening");
      setReportDate(today);
      setOpeningFloat("");
      setClosingFloat("");
      setHikeCash("");
      setInstashopCod("");
      setWebCod("");
      setPhoneOrderCod("");
      setHikeCard("");
      setActualCash("");
      setCardMachine1("");
      setCardMachine2("");
      setSubmittedBy("");
      setTipLines([emptyTipLine(1)]);
      setExpenseLines([emptyExpenseLine(1)]);
      router.refresh();
    });
  }

  return (
    <form ref={formRef} action={submit} className="card mb-6 space-y-4 p-4">
      <input type="hidden" name="store_id" value={storeId} />
      {isOpening && (
      <div className="rounded-lg border border-amber-200 bg-amber-50 p-3 dark:border-amber-900 dark:bg-amber-950/30">
        <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-amber-700 dark:text-amber-300">Cash float</p>
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
          <div>
            <label className="label">Actual opening float received</label>
            <input value={openingFloat} onChange={(e) => setOpeningFloat(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
            <p className="mt-1 text-xs text-slate-500">Count the real cash float received in the morning.</p>
          </div>
          <div>
            <label className="label">Standard float</label>
            <div className="input flex items-center bg-slate-100 text-slate-600 dark:bg-slate-900 dark:text-slate-300">
              {standardFloat == null ? "Not set in Command Center" : money(standardFloat)}
            </div>
            <p className={Math.abs(calc.standardVariance) < 0.01 ? "mt-1 text-xs text-green-600" : "mt-1 text-xs text-red-600"}>
              {standardFloat == null ? "Set this per branch on Command Center." : `Difference: ${money(calc.standardVariance)}`}
            </p>
          </div>
        </div>
      </div>
      )}
      <div className={`grid grid-cols-1 gap-3 ${phase === "shift_change" ? "md:grid-cols-4" : "md:grid-cols-3"}`}>
        <div>
          <label className="label">Date</label>
          <input name="report_date" type="date" value={reportDate} onChange={(e) => setReportDate(e.target.value)} className="input" required />
        </div>
        <div>
          <label className="label">Phase</label>
          <select name="phase" className="input" value={phase} onChange={(e) => setPhase(e.target.value as typeof phase)} required>
            <option value="opening">Opening</option>
            <option value="shift_change">Shift change</option>
            <option value="closing">Closing</option>
          </select>
        </div>
        <div>
          <label className="label">{phase === "opening" ? "Opened by" : phase === "closing" ? "Closed by" : "Submitted by"}</label>
          <select name="submitted_by" className="input" value={submittedBy} onChange={(e) => setSubmittedBy(e.target.value)} required>
            <option value="">Choose staff</option>
            {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.employee_code})</option>)}
          </select>
        </div>
        {phase === "shift_change" && (
          <div>
            <label className="label">Handover to</label>
            <select name="turnover_to" className="input" defaultValue="">
              <option value="">Choose receiver</option>
              {staff.map((s) => <option key={s.id} value={s.id}>{s.full_name} ({s.employee_code})</option>)}
            </select>
          </div>
        )}
      </div>

      {!isOpening && (
        <div className="rounded-lg border border-emerald-200 bg-emerald-50/60 p-3 dark:border-emerald-900 dark:bg-emerald-950/20">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">Cash on delivery</p>
              <p className="text-xs text-slate-500">Cash received from orders that are not included in Hike cash sales.</p>
            </div>
            <p className="text-sm font-semibold">COD total: {money(codTotal)}</p>
          </div>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
            <div>
              <label className="label">Instashop COD</label>
              <input value={instashopCod} onChange={(e) => setInstashopCod(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
            </div>
            <div>
              <label className="label">Web COD</label>
              <input value={webCod} onChange={(e) => setWebCod(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
            </div>
            <div>
              <label className="label">Phone Order COD</label>
              <input value={phoneOrderCod} onChange={(e) => setPhoneOrderCod(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
            </div>
          </div>
        </div>
      )}

      {!isOpening && (
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{phaseText(phase)} sales count</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-md border border-slate-100 p-3 dark:border-slate-800">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Cash</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="label">Hike cash sales</label>
                  <input value={hikeCash} onChange={(e) => setHikeCash(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
                </div>
                {isClosing && (
                  <div>
                    <label className="label">Expected money drop</label>
                    <div className="input flex items-center bg-slate-100 font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                      {money(calc.expectedMoneyDrop)}
                    </div>
                  </div>
                )}
                <div className={isClosing ? "sm:col-span-2" : ""}>
                  <label className="label">{isClosing ? "Actual money drop" : "Actual cash / money drop"}</label>
                  <input value={actualCash} onChange={(e) => setActualCash(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
                  {isClosing && <p className="mt-1 text-xs text-slate-500">Count the real cash placed in the money drop envelope.</p>}
                </div>
              </div>
            </div>
            <div className="rounded-md border border-slate-100 p-3 dark:border-slate-800">
              <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">Card</p>
              <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                <div>
                  <label className="label">Hike card sales</label>
                  <input value={hikeCard} onChange={(e) => setHikeCard(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
                </div>
                <div>
                  <label className="label">Card machine 1</label>
                  <input value={cardMachine1} onChange={(e) => setCardMachine1(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
                </div>
                <div>
                  <label className="label">Card machine 2</label>
                  <input value={cardMachine2} onChange={(e) => setCardMachine2(e.target.value)} type="number" min="0" step="0.01" className="input" placeholder="AED" />
                </div>
                <div>
                  <label className="label">Actual card total</label>
                  <div className="input flex items-center bg-slate-100 font-semibold text-slate-700 dark:bg-slate-900 dark:text-slate-200">
                    {money(actualCardAmount)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {!isOpening && (
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-slate-400">{phase === "closing" ? "Closing float" : "Shift float"}</p>
          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div>
              <label className="label">{phase === "shift_change" ? "Actual shift float received" : "Closing float"}</label>
              <input
                value={phase === "shift_change" ? openingFloat : closingFloat}
                onChange={(e) => phase === "shift_change" ? setOpeningFloat(e.target.value) : setClosingFloat(e.target.value)}
                type="number"
                min="0"
                step="0.01"
                className="input"
                placeholder="AED"
              />
              <p className={standardFloat != null && Math.abs(amount(visiblePhaseFloat) - standardFloat) >= 0.01 ? "mt-1 text-xs text-red-600" : "mt-1 text-xs text-slate-500"}>
                {standardFloat == null
                  ? "Set the standard float in Command Center."
                  : `Must match standard float ${money(standardFloat)}.`}
              </p>
            </div>
          </div>
        </div>
      )}

      {!isOpening && (
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Card tips</p>
              <p className="text-xs text-slate-500">Add up to 4 groomer tip lines.</p>
            </div>
            <p className="text-sm font-semibold">Total: {money(tipTotal)}</p>
          </div>
          <div className="space-y-3">
            {tipLines.map((line, index) => (
              <div key={line.id} className="grid grid-cols-1 gap-2 rounded-md border border-slate-100 p-2 dark:border-slate-800 md:grid-cols-[72px_1fr_140px_auto]">
                <div className="flex items-center text-xs font-semibold text-slate-500">Tip {index + 1}</div>
                <div>
                  <label className="label">Groomer</label>
                  <select className="input" value={line.groomer} onChange={(e) => updateTipLine(line.id, { groomer: e.target.value })}>
                    <option value="">Choose groomer</option>
                    {groomers.map((g) => <option key={g.id} value={g.full_name}>{g.full_name}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Amount</label>
                  <input value={line.amount} onChange={(e) => updateTipLine(line.id, { amount: e.target.value })} type="number" min="0" step="0.01" className="input" placeholder="AED" />
                </div>
                <div className="flex items-end">
                  <button type="button" className="btn-secondary w-full md:w-auto" onClick={() => removeTipLine(line.id)} disabled={tipLines.length === 1} title="Remove tip line">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn-secondary mt-3" onClick={addTipLine} disabled={tipLines.length >= 4}>
            <Plus size={16} /> Add tip
          </button>
        </div>
      )}

      {!isOpening && (
        <div className="rounded-lg border border-slate-200 p-3 dark:border-slate-800">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Expenses</p>
              <p className="text-xs text-slate-500">Add up to 6 shop expense lines.</p>
            </div>
            <p className="text-sm font-semibold">Total: {money(expenseTotal)}</p>
          </div>
          <div className="space-y-3">
            {expenseLines.map((line, index) => (
              <div key={line.id} className="grid grid-cols-1 gap-2 rounded-md border border-slate-100 p-2 dark:border-slate-800 md:grid-cols-[88px_150px_1fr_1fr_130px_auto]">
                <div className="flex items-center text-xs font-semibold text-slate-500">Expense {index + 1}</div>
                <div>
                  <label className="label">Shop</label>
                  <select className="input" value={line.vendor} onChange={(e) => updateExpenseLine(line.id, { vendor: e.target.value })}>
                    {expenseVendors.map((vendor) => <option key={vendor} value={vendor}>{vendor}</option>)}
                  </select>
                </div>
                <div>
                  <label className="label">Custom shop</label>
                  <input
                    className="input"
                    value={line.customVendor}
                    onChange={(e) => updateExpenseLine(line.id, { customVendor: e.target.value })}
                    placeholder="Only if Custom"
                    disabled={line.vendor !== "Custom"}
                  />
                </div>
                <div>
                  <label className="label">Reason</label>
                  <input className="input" value={line.reason} onChange={(e) => updateExpenseLine(line.id, { reason: e.target.value })} placeholder="What was bought / why" />
                </div>
                <div>
                  <label className="label">Amount</label>
                  <input value={line.amount} onChange={(e) => updateExpenseLine(line.id, { amount: e.target.value })} type="number" min="0" step="0.01" className="input" placeholder="AED" />
                </div>
                <div className="flex items-end">
                  <button type="button" className="btn-secondary w-full md:w-auto" onClick={() => removeExpenseLine(line.id)} disabled={expenseLines.length === 1} title="Remove expense line">
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
          <button type="button" className="btn-secondary mt-3" onClick={addExpenseLine} disabled={expenseLines.length >= 6}>
            <Plus size={16} /> Add expense
          </button>
        </div>
      )}

      {!isOpening && (
        <div className="grid gap-3 rounded-lg border border-slate-200 p-3 dark:border-slate-800 md:grid-cols-4">
          <div className="flex items-center gap-2 md:col-span-4">
            <Calculator size={16} className="text-slate-400" />
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Auto calculation</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Expected money drop</p>
            <p className="font-semibold">{money(calc.expectedMoneyDrop)}</p>
            <p className="text-[11px] text-slate-400">Hike cash plus COD cash, minus card tips and expenses.</p>
          </div>
          {isClosing && (
            <div>
              <p className="text-xs text-slate-400">Actual money drop</p>
              <p className="font-semibold">{money(calc.moneyDrop)}</p>
              <p className="text-[11px] text-slate-400">Cash counted in the money drop envelope.</p>
            </div>
          )}
          <div>
            <p className="text-xs text-slate-400">Expected card with tips</p>
            <p className="font-semibold">{money(calc.expectedCardWithTips)}</p>
            <p className="text-[11px] text-slate-400">Hike card plus card tips.</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Actual vs expected cash</p>
            <p className={Math.abs(calc.rawCashVariance) < 0.01 ? "font-semibold text-green-600" : "font-semibold text-amber-600"}>{money(calc.rawCashVariance)}</p>
            <p className="text-[11px] text-slate-400">Actual money drop minus expected money drop.</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">{phaseText(phase)} card variance</p>
            <p className={Math.abs(calc.cardVariance) < 0.01 ? "font-semibold text-green-600" : "font-semibold text-amber-600"}>{money(calc.cardVariance)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">Change to be returned</p>
            <p className="mt-1 font-semibold">{money(calc.change)}</p>
            <p className="text-[11px] text-slate-400">Automatic when actual money drop is higher than expected.</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">{phaseText(phase)} cash variance after change</p>
            <p className={Math.abs(calc.cashVariance) < 0.01 ? "font-semibold text-green-600" : "font-semibold text-red-600"}>{money(calc.cashVariance)}</p>
          </div>
          <div>
            <p className="text-xs text-slate-400">{phase === "shift_change" ? "Shift float variance" : "Closing float variance"}</p>
            <p className={Math.abs(calc.floatVariance) < 0.01 ? "font-semibold text-green-600" : "font-semibold text-red-600"}>{money(calc.floatVariance)}</p>
            <p className="text-[11px] text-slate-400">{standardFloat == null ? "Against opening float when entered." : "Against standard float."}</p>
          </div>
          {standardFloat != null && (
            <div>
              <p className="text-xs text-slate-400">Standard float variance</p>
              <p className={Math.abs(calc.standardVariance) < 0.01 ? "font-semibold text-green-600" : "font-semibold text-red-600"}>{money(calc.standardVariance)}</p>
            </div>
          )}
          <div className="md:col-span-4">
            <p className="text-xs text-slate-400">Variance after tip/expense adjustment</p>
            <p className={Math.abs(calc.totalVariance) < 0.01 ? "text-lg font-bold text-green-600" : "text-lg font-bold text-red-600"}>{money(calc.totalVariance)}</p>
            {(codTotal > 0 || tipTotal > 0 || expenseTotal > 0) && (
              <p className="mt-1 text-xs text-slate-500">
                Explanation: COD is added to Hike cash; card tips and shop expenses paid from cash are then deducted.
              </p>
            )}
            {calc.analysis && <p className="mt-2 rounded-md bg-slate-50 p-2 text-xs text-slate-600 dark:bg-slate-900 dark:text-slate-300">{calc.analysis}</p>}
          </div>
        </div>
      )}

      <div>
        <label className="label">Notes / reason if not balanced</label>
        <textarea name="notes" className="input" rows={2} placeholder="Add reason if variance is not zero." />
      </div>

      <input type="hidden" name="cash_sales" />
      <input type="hidden" name="card_sales" />
      <input type="hidden" name="tips" />
      <input type="hidden" name="expenses" />
      <input type="hidden" name="opening_float" />
      <input type="hidden" name="closing_float" />
      <input type="hidden" name="expected_cash" />
      <input type="hidden" name="counted_cash" />
      <input type="hidden" name="missing_amount" />
      <input type="hidden" name="expected_card" />
      <input type="hidden" name="actual_card" />
      <input type="hidden" name="card_machine_1" />
      <input type="hidden" name="card_machine_2" />
      <input type="hidden" name="card_variance" />
      <input type="hidden" name="card_tip_amount" />
      <input type="hidden" name="tip_lines" />
      <input type="hidden" name="shop_purchase_amount" />
      <input type="hidden" name="expense_lines" />
      <input type="hidden" name="change_returned" />
      <input type="hidden" name="auto_analysis" />
      <input type="hidden" name="received_correct" />

      <button className="btn-primary" disabled={pending}>
        <Save size={16} /> {pending ? "Saving..." : "Submit cash report"}
      </button>
      {lastReceipt && (
        <div className="rounded-lg border border-green-200 bg-green-50 p-3 dark:border-green-900 dark:bg-green-950/30">
          <p className="text-sm font-semibold text-green-700 dark:text-green-300">Closing report saved.</p>
          <p className="mb-3 text-xs text-green-700/80 dark:text-green-300/80">Print this receipt and attach it to the money drop.</p>
          <button type="button" className="btn-primary" onClick={() => printReceipt(lastReceipt)}>
            <Printer size={16} /> Print closing receipt
          </button>
        </div>
      )}
    </form>
  );
}
