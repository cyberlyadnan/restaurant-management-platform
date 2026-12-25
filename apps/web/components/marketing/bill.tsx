import { StyledQr } from "@/components/qr-studio/styled-qr";
import { cn } from "@/lib/utils";

const LINES = [["2", "Paneer Tikka", "560"], ["1", "Butter Chicken", "480"], ["4", "Butter Naan", "280"], ["2", "Fresh Lime Soda", "220"]];

/** The bill for table 4, as the thermal printer cuts it. */
export function SampleBill({ className }: { className?: string }) {
  return (
    <div className={cn("bg-white px-6 pt-6 pb-7 font-mono text-[0.72rem] leading-relaxed text-[#1b1b1b]", className)}>
      <p className="text-center text-sm font-bold">Saffron Table</p>
      <p className="text-center">12 Church Street, Bengaluru</p>
      <p className="mt-3 flex justify-between border-t border-dashed border-black/30 pt-2"><span>Table 4</span><span>8:52 PM</span></p>
      <ul className="mt-2 space-y-0.5 border-t border-dashed border-black/30 pt-2">
        {LINES.map(([n, name, amount]) => <li key={name} className="flex gap-2"><span>{n}</span><span className="flex-1">{name}</span><span>{amount}.00</span></li>)}
      </ul>
      <div className="mt-2 border-t border-dashed border-black/30 pt-2">
        <p className="flex justify-between"><span>Offer DINE10</span><span>−154.00</span></p>
        <p className="flex justify-between"><span>GST included</span><span>66.00</span></p>
        <p className="mt-1 flex justify-between text-base font-bold"><span>Total</span><span>₹1,386</span></p>
      </div>
      <div className="mt-3 flex items-center gap-3 border-t border-dashed border-black/30 pt-3">
        <StyledQr value="upi://pay?pa=saffron@upi&pn=Saffron%20Table&am=1386.00&cu=INR" color="#1b1b1b" shape="square" className="size-20 shrink-0" />
        <p>Scan with any UPI app. The amount is already filled in.</p>
      </div>
    </div>
  );
}
