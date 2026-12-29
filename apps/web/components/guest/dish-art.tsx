import { cn } from "@/lib/utils";

type Kind = "curry" | "rice" | "grill" | "fry" | "bread" | "pizza" | "sweet" | "creamy" | "kulfi" | "drink" | "tea" | "noodles" | "burger" | "dosa" | "salad" | "momo";

// The first line that matches decides. Specific dishes come before broad ones.
const KINDS: [RegExp, Kind][] = [
  [/pizza/, "pizza"],
  [/burger|sandwich|wrap|roll|vada pav/, "burger"],
  [/noodle|chow|pasta|spaghetti|hakka|ramen/, "noodles"],
  [/momo|dumpling|idli|bao/, "momo"],
  [/dosa|uttapam|crepe|pancake/, "dosa"],
  [/kulfi|ice cream|candy/, "kulfi"],
  [/rasmalai|kheer|phirni|rabri|custard|payasam/, "creamy"],
  [/gulab|jamun|laddu|rasgulla|halwa|brownie|cake|dessert|sweet dish|jalebi/, "sweet"],
  [/chai|tea|espresso|cappuccino|latte|hot chocolate|filter coffee/, "tea"],
  [/lassi|shake|smoothie|coffee|cola|soda|juice|mojito|lime|water|drink|beverage|mocktail|beer|buttermilk|chaas|cooler/, "drink"],
  [/biryani|rice|pulao|khichdi|fried rice/, "rice"],
  [/naan|roti|paratha|kulcha|bread|chapati|poori|puri/, "bread"],
  [/salad|raita|chaat|peanut|sprout|papad/, "salad"],
  [/tikka(?! masala)|seekh|tandoor|broccoli|grill|skewer|satay|bbq|barbecue/, "grill"],
  [/65|fish|fry|fried|pakora|manchurian|kebab|samosa|fries|nugget|wings|cutlet|tikki|starter|snack|appeti/, "fry"],
];

export function kindOf(name: string, category = ""): Kind {
  for (const text of [name.toLowerCase(), category.toLowerCase()]) {
    const hit = KINDS.find(([pattern]) => pattern.test(text));
    if (hit) return hit[1];
  }
  return "curry";
}

const BACKDROP: Record<Kind, string> = {
  curry: "#fbe3cd", rice: "#fdeec4", grill: "#f9d9cb", fry: "#fde2c0", bread: "#f6e6cf", pizza: "#fbdccb", sweet: "#f5dcd0", creamy: "#fdf0cf", kulfi: "#e2efd9",
  drink: "#d9efe6", tea: "#efe0cf", noodles: "#fce7c6", burger: "#fbe5bf", dosa: "#fbe9c8", salad: "#e0f0d6", momo: "#e6ecf3",
};

const GRAVY: [RegExp, string, string][] = [
  [/palak|spinach|saag|hariyali/, "#5b7f33", "#48682a"],
  [/dal|sambar|rajma/, "#b8682a", "#9a5320"],
  [/korma|malai|kofta|shahi|white/, "#e8b568", "#d29b4c"],
  [/prawn|fish|coconut|malabar/, "#e59a3c", "#cd8128"],
  [/rogan|mutton|vindaloo|laal/, "#a63a1e", "#8a2d15"],
];
const DRINK: [RegExp, string][] = [[/cola|coke|pepsi/, "#5a2c1b"], [/coffee|chocolate/, "#a9774f"], [/lassi|milk|chaas|vanilla/, "#fbf1dd"], [/mojito|mint|green/, "#bfe3a4"], [/lime|lemon/, "#eef0a5"], [/mango|orange/, "#f7b13c"], [/berry|rose|strawberry|water ?melon/, "#ee7f8b"]];

const shadow = <ellipse cx="60" cy="106" rx="38" ry="5" fill="#000" opacity=".08" />;
const leaf = (x: number, y: number, r = 0, fill = "#4c8b3a") => <path key={`${x}${y}`} d="M0-6C5-3 5 3 0 6C-5 3-5-3 0-6Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={fill} />;
const plate = (
  <>
    <circle cx="60" cy="62" r="47" fill="#000" opacity=".07" />
    <circle cx="60" cy="59" r="47" fill="#fff" />
    <circle cx="60" cy="59" r="38" fill="#f5f1ea" />
  </>
);
const bowl = (fill: string, rim: string) => (
  <>
    <circle cx="60" cy="63" r="45" fill="#000" opacity=".08" />
    <circle cx="60" cy="59" r="45" fill="#3a2c26" />
    <circle cx="60" cy="59" r="40.5" fill="#54413a" />
    <circle cx="60" cy="60" r="36" fill={rim} />
    <circle cx="60" cy="61" r="33.5" fill={fill} />
  </>
);

function Art({ kind, name }: { kind: Kind; name: string }) {
  switch (kind) {
    case "curry": {
      const [, fill, rim] = GRAVY.find(([p]) => p.test(name)) ?? [null, "#e0692a", "#c4531b"];
      const paneer = /paneer|kofta|tofu/.test(name), dal = /dal|sambar|rajma/.test(name), prawn = /prawn|shrimp/.test(name);
      return (
        <>
          {bowl(fill, rim)}
          {!dal && [[46, 50, -18], [70, 47, 14], [58, 68, 6], [77, 66, -22], [42, 71, 24]].map(([x, y, r]) =>
            prawn ? <path key={x} d="M-8 4A9 9 0 1 1 8 5" transform={`translate(${x} ${y}) rotate(${r})`} stroke="#f7c4a1" strokeWidth="5.5" fill="none" strokeLinecap="round" />
              : <rect key={x} x="-7.5" y="-6.5" width="15" height="13" rx={paneer ? 2.5 : 6} transform={`translate(${x} ${y}) rotate(${r})`} fill={paneer ? "#fdf0d6" : "#f3a767"} opacity=".95" />,
          )}
          <path d="M34 58C42 46 52 72 62 58S82 48 87 60" stroke="#fff3df" strokeWidth="3.2" fill="none" strokeLinecap="round" opacity=".9" />
          {leaf(60, 57, 40)}{leaf(66, 60, 100, "#5fa348")}{leaf(56, 63, -30, "#5fa348")}
        </>
      );
    }
    case "rice":
      return (
        <>
          {bowl("#f6d27a", "#e6bb55")}
          {Array.from({ length: 44 }, (_, i) => {
            const a = i * 2.4, r = 30 * Math.sqrt((i + 0.5) / 44);
            return <ellipse key={i} cx={(60 + Math.cos(a) * r).toFixed(1)} cy={(61 + Math.sin(a) * r).toFixed(1)} rx="4.6" ry="1.5" transform={`rotate(${(i * 67) % 180} ${(60 + Math.cos(a) * r).toFixed(1)} ${(61 + Math.sin(a) * r).toFixed(1)})`} fill={["#fff6dc", "#fce9b0", "#f3a93b", "#fffaf0"][i % 4]} />;
          })}
          {!/jeera|plain|steam|veg/.test(name) && [[48, 54, -20], [71, 58, 25], [57, 73, 5]].map(([x, y, r]) => <rect key={x} x="-9" y="-6.5" width="18" height="13" rx="6.5" transform={`translate(${x} ${y}) rotate(${r})`} fill="#a9552a" />)}
          {/veg/.test(name) && [[48, 54, "#ef7d32"], [71, 58, "#6aa84f"], [57, 73, "#ef7d32"], [64, 47, "#6aa84f"]].map(([x, y, f]) => <circle key={x} cx={x} cy={y} r="4.5" fill={String(f)} />)}
          {leaf(60, 61, 30)}{leaf(66, 66, 110, "#5fa348")}{leaf(42, 66, -50)}
        </>
      );
    case "grill": {
      const c = /paneer|malai|broccoli/.test(name) ? (/broccoli/.test(name) ? "#86a94f" : "#f2b560") : /seekh|mutton/.test(name) ? "#8f4526" : "#dd6a33";
      return (
        <>
          {plate}
          {[46, 70].map((y, n) => (
            <g key={y} transform={`rotate(-14 60 ${y})`}>
              <path d={`M18 ${y}H102`} stroke="#b9a48d" strokeWidth="2.4" strokeLinecap="round" />
              {[32, 48, 64, 80].map((x, i) => (
                <g key={x}>
                  <rect x={x - 6.5} y={y - 8} width="14" height="16" rx="4.5" fill={c} />
                  <path d={`M${x - 3} ${y - 4}l7 8M${x - 3} ${y + 2}l4 4`} stroke="#5c2a13" strokeWidth="1.8" strokeLinecap="round" opacity=".6" />
                  {i < 3 && <rect x={x + 8} y={y - 6} width="1.8" height="12" rx=".9" fill={(i + n) % 2 ? "#c8405a" : "#5fa348"} />}
                </g>
              ))}
            </g>
          ))}
          <path d="M80 84a10 10 0 0 1 17-10Z" fill="#f6d743" /><path d="M83 82a7 7 0 0 1 11-7" stroke="#fff7bd" strokeWidth="1.6" fill="none" />
        </>
      );
    }
    case "fry":
      return (
        <>
          {plate}
          {[[46, 48, 10], [66, 45, -20], [80, 58, 30], [57, 62, -8], [39, 66, 35], [71, 74, 12], [53, 78, -25]].map(([x, y, r], i) => (
            <g key={i} transform={`translate(${x} ${y}) rotate(${r})`}>
              <path d="M-10-3C-9-9 2-10 7-7S13 4 7 7-7 9-10 4-11 0-10-3Z" fill={["#d4662a", "#c55520", "#e07c35"][i % 3]} />
              <path d="M-5-3C-3-6 2-6 4-4" stroke="#f6b26b" strokeWidth="1.8" fill="none" strokeLinecap="round" />
            </g>
          ))}
          {leaf(60, 54, 30)}{leaf(48, 58, 120, "#5fa348")}{leaf(73, 64, -20)}
          <circle cx="88" cy="80" r="8" fill="#fff" /><circle cx="88" cy="80" r="6" fill="#6fa84a" />
        </>
      );
    case "bread":
      return (
        <>
          {plate}
          <g transform="rotate(-22 52 60)"><path d="M30 44C40 30 72 34 78 52S70 88 48 84 20 62 30 44Z" fill="#dca55d" /><path d="M33 47C42 35 69 38 74 53S67 83 49 80 25 62 33 47Z" fill="#f1cd8e" /></g>
          <g transform="rotate(16 68 62)"><path d="M46 46C54 32 84 36 90 54S82 88 62 85 37 63 46 46Z" fill="#d0954d" /><path d="M49 49C56 37 81 40 86 55S79 83 63 81 42 64 49 49Z" fill="#f6d79e" /></g>
          {[[58, 52, 4], [74, 50, 5], [66, 64, 6], [80, 66, 4], [58, 74, 4.5], [72, 78, 3.5]].map(([x, y, r]) => <ellipse key={`${x}${y}`} cx={x} cy={y} rx={r} ry={r * 0.75} fill="#a8612a" opacity=".55" />)}
          {/garlic|butter/.test(name) && <>{leaf(64, 57, 20)}{leaf(77, 60, 80, "#5fa348")}{leaf(68, 72, -40)}</>}
        </>
      );
    case "pizza":
      return (
        <>
          <circle cx="60" cy="63" r="46" fill="#000" opacity=".08" />
          <circle cx="60" cy="59" r="46" fill="#d58d3e" /><circle cx="60" cy="59" r="39.5" fill="#cf3f25" /><circle cx="60" cy="59" r="37.5" fill="#fbd067" />
          {[[45, 45], [72, 42], [81, 64], [60, 60], [42, 70], [66, 82]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="7" fill="#d6402b" />)}
          {[[56, 44], [70, 55], [50, 58], [74, 74], [53, 78]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="5" fill="#fff5dc" />)}
          {leaf(62, 50, 30, "#3f8a3a")}{leaf(47, 60, -40, "#3f8a3a")}{leaf(70, 68, 90, "#3f8a3a")}
          <path d="M60 14V105M20 36L100 82M20 82L100 36" stroke="#b87227" strokeWidth="1.2" opacity=".55" />
        </>
      );
    case "sweet":
      return (
        <>
          {bowl("#e9a253", "#d58b3a")}
          {[[48, 52], [72, 54], [59, 72]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="13" fill="#6f2f16" /><circle cx={x} cy={y - 1} r="11.5" fill="#8f4120" /><path d={`M${x - 6} ${y - 5}q4-5 10-2`} stroke="#e9b07f" strokeWidth="2.4" fill="none" strokeLinecap="round" /></g>)}
          {[[48, 50], [73, 52], [60, 70], [61, 61]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3" ry="1.4" transform={`rotate(${i * 50} ${x} ${y})`} fill="#9cc45f" />)}
        </>
      );
    case "creamy":
      return (
        <>
          {bowl("#fdeab8", "#f3d88f")}
          {[[47, 54], [73, 55], [59, 74]].map(([x, y]) => <g key={x}><ellipse cx={x} cy={y} rx="13" ry="11" fill="#fff8e2" /><ellipse cx={x} cy={y} rx="13" ry="11" fill="none" stroke="#eccf85" strokeWidth="1.2" /></g>)}
          {[[45, 52], [52, 56], [72, 52], [77, 58], [57, 73], [63, 77], [61, 60]].map(([x, y], i) => <ellipse key={i} cx={x} cy={y} rx="3" ry="1.4" transform={`rotate(${i * 43} ${x} ${y})`} fill={i % 2 ? "#e5832a" : "#8fbb55"} />)}
        </>
      );
    case "kulfi":
      return (
        <>
          {shadow}
          {[["#c9dda0", 42, -8], ["#f6dfa6", 72, 8]].map(([fill, x, r]) => (
            <g key={x} transform={`rotate(${r} ${x} 60)`}>
              <rect x={Number(x) - 3} y="76" width="6" height="28" rx="3" fill="#d9b483" />
              <path d={`M${Number(x) - 13} 82V36a13 16 0 0 1 26 0V82a4 4 0 0 1-4 4H${Number(x) - 9}a4 4 0 0 1-4-4Z`} fill={String(fill)} />
              <path d={`M${Number(x) - 7} 74V40`} stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".6" />
              {[36, 48, 60, 72].map((y, i) => <circle key={y} cx={Number(x) + (i % 2 ? 5 : 1)} cy={y} r="2" fill="#6f9a3d" />)}
            </g>
          ))}
        </>
      );
    case "drink": {
      const fill = DRINK.find(([p]) => p.test(name))?.[1] ?? "#f5a94b";
      const citrus = /lime|lemon|mojito|soda|cooler/.test(name);
      return (
        <>
          {shadow}
          <path d="M72 12L64 44" stroke="#e2574c" strokeWidth="4.5" strokeLinecap="round" />
          <path d="M34 26H86L79 98a7 7 0 0 1-7 6H48a7 7 0 0 1-7-6Z" fill="#fff" opacity=".75" />
          <path d="M37.5 42H82.500L77.5 95a5 5 0 0 1-5 4.500H47.500a5 5 0 0 1-5-4.500Z" fill={fill} />
          {[[46, 48, 10], [60, 52, -14], [52, 66, 24]].map(([x, y, r]) => <rect key={x} x={x} y={y} width="12" height="12" rx="3" transform={`rotate(${r} ${x + 6} ${y + 6})`} fill="#fff" opacity=".42" />)}
          <path d="M43 34l4 56" stroke="#fff" strokeWidth="3" strokeLinecap="round" opacity=".7" />
          {citrus && <><circle cx="84" cy="30" r="13" fill="#9ccb3f" /><circle cx="84" cy="30" r="10.5" fill="#f2f7c4" /><path d="M84 20V40M75 25L93 35M75 35L93 25" stroke="#b9d86a" strokeWidth="1.8" /></>}
          {/mojito|mint/.test(name) && <>{leaf(48, 40, 40)}{leaf(56, 37, 80, "#5fa348")}{leaf(63, 62, -20)}</>}
        </>
      );
    }
    case "tea":
      return (
        <>
          {shadow}
          <path d="M46 34q-6-7 0-13t0-12M62 34q-6-7 0-13t0-12" stroke="#fff" strokeWidth="3.4" fill="none" strokeLinecap="round" opacity=".85" />
          <path d="M80 56h6a11 11 0 0 1 0 22h-8" stroke="#fff" strokeWidth="6.5" fill="none" />
          <path d="M26 44H84V74a22 22 0 0 1-22 22H48a22 22 0 0 1-22-22Z" fill="#fff" />
          <ellipse cx="55" cy="45" rx="29" ry="8.5" fill="#fdf7ee" /><ellipse cx="55" cy="46" rx="25" ry="6.3" fill="#b8763f" />
          <path d="M26 64H84" stroke="#e2a24d" strokeWidth="4" opacity=".7" />
          <path d="M22 100H90" stroke="#fff" strokeWidth="6" strokeLinecap="round" />
        </>
      );
    case "noodles":
      return (
        <>
          {bowl("#f0b655", "#d99a37")}
          {[14, 20, 26].map((r, i) => <circle key={r} cx={60 + i * 2} cy={61 - i} r={r} fill="none" stroke={i % 2 ? "#ffe0a0" : "#fbd07c"} strokeWidth="3.4" strokeDasharray="38 7" />)}
          <path d="M36 50q14-12 26 2t24 2M35 70q12 10 25-1t25 3" stroke="#ffe7b5" strokeWidth="3.2" fill="none" strokeLinecap="round" />
          {[[48, 56, "#e2574c"], [70, 52, "#5fa348"], [62, 74, "#ef8a3a"], [78, 68, "#5fa348"], [44, 72, "#5fa348"]].map(([x, y, f]) => <rect key={x} x={Number(x) - 5} y={Number(y) - 1.8} width="10" height="3.6" rx="1.8" transform={`rotate(${Number(x) * 7} ${x} ${y})`} fill={String(f)} />)}
        </>
      );
    case "burger":
      return (
        <>
          {shadow}
          <path d="M22 52C22 30 40 22 60 22s38 8 38 30Z" fill="#dd9440" /><path d="M34 38q8-9 20-10" stroke="#f8cf92" strokeWidth="3" strokeLinecap="round" fill="none" />
          {[[54, 34], [68, 32], [78, 41], [62, 43], [46, 44]].map(([x, y]) => <ellipse key={x} cx={x} cy={y} rx="2.4" ry="1.5" fill="#fff0cc" />)}
          <path d="M18 56q7 9 14 0t14 0 14 0 14 0 14 0 14 0v6H18Z" fill="#6aa84f" /><rect x="21" y="62" width="78" height="6" fill="#f9c645" /><path d="M72 68h14l-7 8Z" fill="#f9c645" />
          <rect x="20" y="67" width="80" height="13" rx="6.5" fill="#6b3219" /><rect x="22" y="80" width="76" height="6" rx="3" fill="#d9442f" />
          <path d="M22 87H98v5a11 11 0 0 1-11 11H33a11 11 0 0 1-11-11Z" fill="#d18736" />
        </>
      );
    case "dosa":
      return (
        <>
          {plate}
          <g transform="rotate(-24 60 60)"><rect x="14" y="48" width="92" height="22" rx="11" fill="#c97f2d" /><rect x="14" y="46" width="92" height="21" rx="10.5" fill="#e9ad58" />{[28, 44, 60, 76, 92].map((x) => <path key={x} d={`M${x} 49q3 8 0 15`} stroke="#b56a20" strokeWidth="2" fill="none" opacity=".5" />)}</g>
          {[[36, 82, "#fdfaf0"], [84, 88, "#d9632b"], [90, 34, "#79ab4c"]].map(([x, y, f]) => <g key={x}><circle cx={x} cy={y} r="10" fill="#54413a" /><circle cx={x} cy={y} r="7.5" fill={String(f)} /></g>)}
        </>
      );
    case "salad":
      return (
        <>
          {bowl("#a9cc6b", "#8fb551")}
          {[[44, 48, 20], [70, 45, -40], [80, 62, 70], [60, 60, 10], [42, 70, -60], [66, 78, 30]].map(([x, y, r], i) => <path key={i} d="M0-11C9-6 9 6 0 11C-9 6-9-6 0-11Z" transform={`translate(${x} ${y}) rotate(${r})`} fill={i % 2 ? "#74a83f" : "#c6e08d"} />)}
          {[[54, 48], [74, 70], [50, 64]].map(([x, y]) => <g key={x}><circle cx={x} cy={y} r="7.5" fill="#d8402c" /><circle cx={x} cy={y} r="4.5" fill="#f07b62" /></g>)}
          {[[64, 52], [57, 76], [82, 54], [40, 58], [69, 63]].map(([x, y]) => <circle key={x} cx={x} cy={y} r="3.6" fill="#e8b369" />)}
        </>
      );
    case "momo":
      return (
        <>
          {plate}
          {[[44, 46], [73, 44], [58, 62], [38, 73], [78, 72]].map(([x, y]) => <g key={x}><circle cx={x} cy={y + 1.5} r="13" fill="#dcd3c4" /><circle cx={x} cy={y} r="13" fill="#fffaf1" /><path d={`M${x} ${y}l-7-6M${x} ${y}l0-9M${x} ${y}l7-6M${x} ${y}l8 3M${x} ${y}l-8 3M${x} ${y}l3 8`} stroke="#dccfb9" strokeWidth="1.8" strokeLinecap="round" /></g>)}
          <circle cx="59" cy="87" r="9" fill="#54413a" /><circle cx="59" cy="87" r="6.8" fill="#d8402c" />
        </>
      );
  }
}

/** The dish's own photo, or a drawing of that kind of food until there is one. */
export function DishImage({ name, category, imageUrl, className }: { name: string; category?: string; imageUrl?: string | null; className?: string }) {
  if (imageUrl) {
    // eslint-disable-next-line @next/next/no-img-element -- any host the restaurant uses
    return <img src={imageUrl} alt="" loading="lazy" className={cn("object-cover", className)} />;
  }
  const kind = kindOf(name, category);
  return (
    <span aria-hidden className={cn("flex items-center justify-center overflow-hidden", className)} style={{ background: BACKDROP[kind] }}>
      <svg viewBox="0 0 120 120" className="size-[88%]"><Art kind={kind} name={name.toLowerCase()} /></svg>
    </span>
  );
}
