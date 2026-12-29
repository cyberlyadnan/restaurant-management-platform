/** Photos that come with the product, in public/photos/dishes. Sources are in public/photos/CREDITS.md. */
const CHICKEN = /chicken|murgh|murg\b/;
const MUTTON = /mutton|lamb|gosht|keema/;
const FISH = /\bfish|salmon|pomfret|surmai|rohu|hilsa/;
const PRAWN = /prawn|shrimp|jhinga/;
const EGG = /\beggs?\b|\banda\b/;
const DRY = /65|fry|fried|tikka|tandoor|kebab|kabab|pakora|finger|amritsari|koliwada|wings|lollipop|chilli|manchurian|crispy|popcorn|starter/;

// The first line that matches decides. A dish with meat in its photo is only ever chosen by the meat's own name.
const RULES: [test: (t: string) => boolean, slug: string][] = [
  [(t) => /pizza/.test(t), "pizza"],
  [(t) => /burger|vada pav/.test(t), "burger"],
  [(t) => /sandwich|toastie/.test(t), "sandwich"],
  [(t) => /\brolls?\b|wrap|frankie/.test(t), "roll"],
  [(t) => /momo|dumpling|dim ?sum/.test(t), "momo"],
  [(t) => /pasta|spaghetti|penne|macaroni|lasagn/.test(t), "pasta"],
  [(t) => /noodle|chow|hakka|ramen/.test(t), "noodles"],
  [(t) => /dosa|uttapam/.test(t), "dosa"],
  [(t) => /\bidl[iy]/.test(t), "idli"],
  [(t) => /soup|shorba/.test(t), "soup"],
  [(t) => /salad|sprout/.test(t), "salad"],
  [(t) => /samosa|kachori/.test(t), "samosa"],
  [(t) => /chaat|bhel|pani ?puri|golgappa/.test(t), "chaat"],
  [(t) => /french fries|\bfries\b/.test(t), "fries"],
  [(t) => /omelet/.test(t), "omelette"],

  [(t) => /biryani/.test(t) && CHICKEN.test(t), "chicken-biryani"],
  [(t) => /biryani/.test(t) && MUTTON.test(t), "mutton-biryani"],
  [(t) => /biryani/.test(t), "veg-biryani"],
  [(t) => /fried rice|schezwan rice/.test(t), "fried-rice"],
  [(t) => /\brice\b|pulao|pulav|khichdi/.test(t), "jeera-rice"],

  [(t) => /naan|kulcha/.test(t) && /garlic|chilli|masala/.test(t), "garlic-naan"],
  [(t) => /naan|kulcha|\bbreads?\b/.test(t), "butter-naan"],
  [(t) => /parath?a|parantha/.test(t), "paratha"],
  [(t) => /roti|chapati|phulka/.test(t), "roti"],
  [(t) => /chole|chana|chickpea|bhatur/.test(t), "chole"],

  [(t) => /kulfi|pista/.test(t), "kulfi"],
  [(t) => /brownie/.test(t), "brownie"],
  [(t) => /ice ?cream|sundae|gelato/.test(t), "ice-cream"],
  [(t) => /ras ?malai|kheer|phirni|rabri|basundi|payasam/.test(t), "rasmalai"],
  [(t) => /rasgulla|rasagulla|rosogolla/.test(t), "rasgulla"],
  [(t) => /jalebi|imarti/.test(t), "jalebi"],
  [(t) => /gulab|jamun/.test(t), "gulab-jamun"],
  [(t) => /\bcakes?\b|pastry|cheesecake/.test(t), "cake"],
  [(t) => /laddu|ladoo|barfi|burfi|halwa|peda|mithai|sweets?$|dessert/.test(t), "sweets"],

  [(t) => /cold coffee|iced? (coffee|latte|americano)|frappe/.test(t), "cold-coffee"],
  [(t) => /shake|smoothie/.test(t), "milkshake"],
  [(t) => /coffee|cappuccino|latte|espresso|mocha|americano|hot chocolate/.test(t), "coffee"],
  [(t) => /\bchai\b|\bteas?\b/.test(t), "chai"],
  [(t) => /lassi|chaas|buttermilk|thandai/.test(t), "lassi"],
  [(t) => /mojito|mint cooler|mocktail/.test(t), "mojito"],
  [(t) => /coca|\bcoke\b/.test(t), "cola"],
  [(t) => /juice|mango drink/.test(t), "juice"],
  [(t) => /soda|\blime\b|lemonade|nimbu|sherbet|cooler|drink|beverage|pepsi|sprite/.test(t), "lime-soda"],
  [(t) => /\bwater\b/.test(t), "water"],

  [(t) => /palak|saag|spinach/.test(t), "palak-paneer"],
  [(t) => /kofta/.test(t) && !MUTTON.test(t) && !CHICKEN.test(t), "malai-kofta"],
  [(t) => /paneer/.test(t) && /kadh?ai|karahi|chilli/.test(t), "kadhai-paneer"],
  [(t) => /paneer/.test(t) && /tikka|tandoor|grill/.test(t) && !/masala/.test(t), "paneer-tikka"],
  [(t) => /paneer/.test(t), "paneer-butter-masala"],
  [(t) => /dal makh|rajma|kali dal|black dal/.test(t), "dal-makhani"],
  [(t) => /\bda[ah]?l\b|sambh?ar|lentil/.test(t), "dal-tadka"],
  [(t) => /broccoli/.test(t), "broccoli"],
  [(t) => /peanut/.test(t), "peanuts"],

  [(t) => PRAWN.test(t), "prawn-curry"],
  [(t) => FISH.test(t) && DRY.test(t), "fish-fry"],
  [(t) => FISH.test(t), "fish-curry"],
  [(t) => EGG.test(t), "egg-curry"],
  [(t) => /seekh/.test(t) && (MUTTON.test(t) || CHICKEN.test(t)), "seekh-kebab"],
  [(t) => CHICKEN.test(t) && /tikka|tandoor|kebab|kabab|grill|malai/.test(t) && !/masala/.test(t), "chicken-tikka"],
  [(t) => CHICKEN.test(t) && DRY.test(t) && !/masala/.test(t), "chicken-65"],
  [(t) => CHICKEN.test(t), "butter-chicken"],
  [(t) => MUTTON.test(t), "mutton-curry"],

  [(t) => /kebab|kabab|tikki|cutlet/.test(t), "kebab"],
  [(t) => /pakora|pakoda|bhajiya|(?<!pav )bhaji|manchurian|65|fritter|crispy/.test(t), "pakora"],
  [(t) => /tikka|tandoor|grill|barbe/.test(t), "paneer-tikka"],
];

// Said by a category rather than by a dish.
const SECTIONS: [RegExp, string][] = [
  [/starter|snack|appeti|small plate/, "pakora"],
  [/main|curr(y|ies)|gravy|sabzi/, "paneer-butter-masala"],
  [/south indian|breakfast/, "dosa"],
  [/chinese|asian/, "noodles"],
  [/italian/, "pizza"],
];

const MEAT = new Set(["chicken-biryani", "mutton-biryani", "chicken-tikka", "chicken-65", "butter-chicken", "seekh-kebab", "mutton-curry", "fish-fry", "fish-curry", "prawn-curry", "egg-curry", "omelette"]);

/** The library photo closest to this dish, by its name and then by the section it is in. */
export function dishPhoto(name: string, category = ""): string {
  const dish = name.toLowerCase();
  const section = category.toLowerCase();
  const own = RULES.find(([test]) => test(dish));
  if (own) return own[1];
  const bySection = RULES.find(([test]) => test(section));
  // A section called "Chicken and mutton" can hold a veg dish, so meat has to be in the dish's own name.
  if (bySection && !MEAT.has(bySection[1])) return bySection[1];
  return SECTIONS.find(([pattern]) => pattern.test(section))?.[1] ?? "thali";
}

export const photoUrl = (slug: string, size: "small" | "large" = "large") => `/photos/dishes/${slug}${size === "small" ? "-s" : ""}.webp`;

const PLAIN = new Set(["butter-naan", "garlic-naan", "roti", "paratha", "cola", "cold-coffee", "lime-soda", "chai", "coffee", "lassi", "mojito", "juice", "milkshake", "water", "jeera-rice", "peanuts"]);
/** Plates sell an offer better than a glass or a bread does. */
export const isPosterDish = (name: string, category?: string) => !PLAIN.has(dishPhoto(name, category));
