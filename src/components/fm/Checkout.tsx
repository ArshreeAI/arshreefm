import { useState } from "react";
import { CreditCard, Lock, Smartphone, X, CheckCircle2, Loader2 } from "lucide-react";
import { inr, type Track } from "@/lib/fm-store";

export function Checkout({ track, onClose, onPaid }: { track: Track; onClose: () => void; onPaid: (amount: number, method: "Card" | "UPI") => void }) {
  const [method, setMethod] = useState<"Card" | "UPI">("UPI");
  const [amount, setAmount] = useState(21);
  const [stage, setStage] = useState<"form" | "processing" | "done">("form");
  const [upi, setUpi] = useState("");
  const [card, setCard] = useState({ num: "", exp: "", cvc: "", name: "" });

  const valid = amount >= 21 && (method === "UPI" ? /^[\w.-]+@[\w]+$/.test(upi) : card.num.replace(/\s/g, "").length >= 12 && card.exp.length >= 4 && card.cvc.length >= 3 && card.name.trim());

  const pay = () => {
    setStage("processing");
    setTimeout(() => { setStage("done"); setTimeout(() => onPaid(amount, method), 900); }, 1400);
  };
  const field = "w-full rounded-lg border bg-background px-3 py-2.5 text-sm outline-none focus:ring-2 focus:ring-ring";

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-0 backdrop-blur-sm sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl border bg-card p-5 shadow-gold sm:rounded-2xl">
        <div className="mb-4 flex items-start justify-between">
          <div>
            <p className="text-xs uppercase tracking-widest text-muted-foreground">Secure checkout · Test mode</p>
            <h3 className="mt-1 text-lg font-bold">Unlock “{track.title}”</h3>
          </div>
          <button onClick={onClose} aria-label="Close" className="text-muted-foreground"><X className="h-5 w-5" /></button>
        </div>

        {stage === "done" ? (
          <div className="py-10 text-center">
            <CheckCircle2 className="mx-auto h-14 w-14 text-success" />
            <p className="mt-3 font-semibold">Payment of {inr(amount)} successful</p>
            <p className="text-sm text-muted-foreground">Your song is unlocked.</p>
          </div>
        ) : (
          <div className="space-y-4">
            <label className="block text-sm">
              <span className="text-muted-foreground">Amount (min ₹21)</span>
              <input type="number" min={21} value={amount} onChange={(e) => setAmount(Number(e.target.value))} className={`${field} mt-1`} />
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(["UPI", "Card"] as const).map((m) => (
                <button key={m} onClick={() => setMethod(m)}
                  className={`flex items-center justify-center gap-2 rounded-lg border py-2.5 text-sm font-semibold ${method === m ? "border-primary bg-primary/10 text-primary" : "text-muted-foreground"}`}>
                  {m === "UPI" ? <Smartphone className="h-4 w-4" /> : <CreditCard className="h-4 w-4" />} {m === "UPI" ? "UPI" : "Credit Card"}
                </button>
              ))}
            </div>
            {method === "UPI" ? (
              <input placeholder="yourname@upi" value={upi} onChange={(e) => setUpi(e.target.value)} className={field} />
            ) : (
              <div className="space-y-2">
                <input placeholder="Card number" inputMode="numeric" value={card.num} onChange={(e) => setCard({ ...card, num: e.target.value })} className={field} />
                <div className="grid grid-cols-2 gap-2">
                  <input placeholder="MM/YY" value={card.exp} onChange={(e) => setCard({ ...card, exp: e.target.value })} className={field} />
                  <input placeholder="CVC" inputMode="numeric" value={card.cvc} onChange={(e) => setCard({ ...card, cvc: e.target.value })} className={field} />
                </div>
                <input placeholder="Name on card" value={card.name} onChange={(e) => setCard({ ...card, name: e.target.value })} className={field} />
              </div>
            )}
            <button disabled={!valid || stage === "processing"} onClick={pay}
              className="flex w-full items-center justify-center gap-2 rounded-lg bg-royal py-3 font-bold text-primary-foreground disabled:opacity-40">
              {stage === "processing" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              {stage === "processing" ? "Processing…" : `Pay ${inr(amount >= 21 ? amount : 21)}`}
            </button>
            <p className="text-center text-xs text-muted-foreground">Simulated payment — no real money is charged.</p>
          </div>
        )}
      </div>
    </div>
  );
}
