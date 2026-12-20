// Banglish / Bangla -> English grocery dictionary.
//
// Each entry: [english, [alternative spellings...], [category hint words]]
//   - Every term in an entry is treated as equivalent when searching, so
//     "peyaj", "piyaj", "পেঁয়াজ" and "onion" all find the same products.
//   - Category hints boost products whose category path contains one of the
//     words, so "peyaj" ranks fresh onions above onion-flavoured chips.
//   - Misspellings not listed here are still caught by phonetic + fuzzy lookup
//     (see lib/search.mjs), so you don't need every spelling.
// Add new words freely; multi-word terms ("gorur mangsho") are supported.

import { normalize, tokenize, levenshtein } from "./text.mjs";

const VEG = ["vegetable", "vegetables", "veg", "vegetables&fruits"];
const FRUIT = ["fruit", "fruits", "veg"];
const SPICE = ["spice", "spices", "masala"];
const MEAT = ["meat", "beef", "mutton", "chicken", "poultry"];
const FISH = ["fish", "seafood"];

export const DICTIONARY = [
  // ---- Vegetables
  ["onion", ["piyaj", "peyaj", "pyaj", "piaj", "peaj", "piyaz", "peyaz", "পেঁয়াজ", "পেয়াজ", "পিয়াজ"], VEG],
  ["potato", ["alu", "aloo", "aalu", "আলু"], VEG],
  ["sweet potato", ["misti alu", "mishti alu", "misti aloo", "মিষ্টি আলু"], VEG],
  ["garlic", ["rosun", "roshun", "rasun", "রসুন"], VEG],
  ["ginger", ["ada", "aada", "আদা"], VEG],
  ["chili", ["chilli", "chilly", "chillies", "morich", "moris", "marich", "kacha morich", "kancha morich", "মরিচ", "কাঁচা মরিচ"], VEG],
  ["tomato", ["tometo", "tamato", "টমেটো"], VEG],
  ["brinjal", ["eggplant", "begun", "baigun", "বেগুন"], VEG],
  ["bottle gourd", ["lau", "lao", "লাউ"], VEG],
  ["pumpkin", ["kumra", "kumro", "misti kumra", "কুমড়া", "মিষ্টি কুমড়া"], VEG],
  ["cucumber", ["shosha", "sosha", "khira", "শসা", "খিরা"], VEG],
  ["carrot", ["gajor", "gajar", "গাজর"], VEG],
  ["cauliflower", ["fulkopi", "phulkopi", "ফুলকপি"], VEG],
  ["cabbage", ["badhakopi", "bandhakopi", "bandha kopi", "বাঁধাকপি"], VEG],
  ["radish", ["mula", "মুলা"], VEG],
  ["okra", ["lady finger", "ladies finger", "dherosh", "dheros", "derosh", "ঢেঁড়স"], VEG],
  ["bitter gourd", ["korola", "karola", "karela", "uchche", "করলা", "উচ্ছে"], VEG],
  ["spinach", ["palong", "palong shak", "পালং শাক"], VEG],
  ["red amaranth", ["lal shak", "লাল শাক"], VEG],
  ["papaya", ["pepe", "পেঁপে"], [...VEG, ...FRUIT]],
  ["pointed gourd", ["potol", "patal", "পটল"], VEG],
  ["snake gourd", ["chichinga", "চিচিঙ্গা"], VEG],
  ["ridge gourd", ["jhinga", "jhinge", "ঝিঙা"], VEG],
  ["taro", ["kochu", "কচু"], VEG],
  ["beans", ["shim", "sheem", "borboti", "শিম", "বরবটি"], VEG],
  ["peas", ["motorshuti", "motor shuti", "মটরশুঁটি"], VEG],
  ["spring onion", ["piyaj pata", "peyaj pata", "piyaj kola", "পেঁয়াজ পাতা"], VEG],
  ["coriander", ["dhonia", "dhoniya", "dhone", "dhania", "ধনিয়া", "ধনে"], [...VEG, ...SPICE]],
  ["mushroom", ["mashroom", "মাশরুম"], VEG],
  ["capsicum", ["bell pepper", "kapsikam", "ক্যাপসিকাম"], VEG],
  ["lemon", ["lebu", "lime", "লেবু"], [...VEG, ...FRUIT]],
  ["coconut", ["narikel", "narkel", "dab", "ডাব", "নারিকেল"], [...VEG, ...FRUIT]],
  ["vegetable", ["sobji", "shobji", "sabji", "torkari", "সবজি", "তরকারি"], VEG],

  // ---- Fruits
  ["banana", ["kola", "sagor kola", "kola fol", "কলা"], FRUIT],
  ["mango", ["aam", "আম"], FRUIT],
  ["apple", ["apel", "আপেল"], FRUIT],
  ["orange", ["komola", "kamala", "কমলা"], FRUIT],
  ["malta", ["মাল্টা"], FRUIT],
  ["guava", ["peyara", "payara", "piyara", "পেয়ারা"], FRUIT],
  ["jackfruit", ["kathal", "kanthal", "কাঁঠাল"], FRUIT],
  ["pineapple", ["anaros", "anarosh", "anaras", "আনারস"], FRUIT],
  ["watermelon", ["tormuj", "tarmuj", "তরমুজ"], FRUIT],
  ["grapes", ["grape", "angur", "আঙ্গুর", "আঙুর"], FRUIT],
  ["pomegranate", ["dalim", "bedana", "ডালিম", "বেদানা"], FRUIT],
  ["dates", ["khejur", "খেজুর"], FRUIT],
  ["litchi", ["lichu", "lychee", "লিচু"], FRUIT],
  ["fruit", ["fol", "phol", "ফল"], FRUIT],

  // ---- Fish, meat, eggs
  ["egg", ["eggs", "dim", "deem", "ডিম"], ["egg", "eggs"]],
  ["chicken", ["murgi", "murgir mangsho", "broiler", "মুরগি", "মুরগির মাংস"], ["chicken", "poultry", "meat"]],
  ["beef", ["gorur mangsho", "gorur mangso", "gorur gosht", "gorur", "goru", "গরুর মাংস", "গরু"], MEAT],
  ["mutton", ["khasi", "khashi", "khasir mangsho", "chagol", "খাসি", "খাসির মাংস"], MEAT],
  ["meat", ["mangsho", "mangso", "mansho", "gosht", "মাংস"], MEAT],
  ["duck", ["hash", "hans", "haas", "হাঁস"], MEAT],
  ["fish", ["mach", "maach", "machh", "মাছ"], FISH],
  ["hilsa", ["ilish", "elish", "ইলিশ"], FISH],
  ["prawn", ["shrimp", "chingri", "chingdi", "চিংড়ি"], FISH],
  ["rohu", ["rui", "রুই"], FISH],
  ["catla", ["katla", "কাতলা"], FISH],
  ["dry fish", ["shutki", "shutki mach", "শুটকি"], FISH],

  // ---- Staples
  ["rice", ["chal", "chaal", "chawal", "চাল"], ["rice"]],
  ["lentil", ["lentils", "dal", "daal", "dhal", "masoor", "mosur", "moshur", "ডাল", "মসুর ডাল"], ["dal", "lentil", "lentils", "pulses"]],
  ["oil", ["tel", "তেল"], ["oil"]],
  ["soybean oil", ["soyabean oil", "soyabin tel", "soybean tel", "soyabean tel", "soyabin oil", "সয়াবিন তেল"], ["oil"]],
  ["soybean", ["soyabean", "soyabin", "soyabeen", "সয়াবিন"], ["oil"]],
  ["mustard oil", ["shorisher tel", "sorishar tel", "sorisher tel", "সরিষার তেল"], ["oil"]],
  ["sugar", ["chini", "cini", "চিনি"], ["sugar"]],
  ["salt", ["lobon", "loban", "lobn", "nun", "লবণ"], ["salt"]],
  ["atta", ["ata", "aata", "আটা"], ["atta", "flour"]],
  ["maida", ["moida", "ময়দা"], ["maida", "flour"]],
  ["flour", ["atta", "maida", "moida"], ["flour", "atta"]],
  ["semolina", ["suji", "shuji", "sooji", "সুজি"], ["suji", "semolina"]],
  ["milk", ["dudh", "doodh", "দুধ"], ["milk", "dairy"]],
  ["yogurt", ["yoghurt", "curd", "doi", "dahi", "দই"], ["yogurt", "dairy", "doi"]],
  ["butter", ["makhon", "makhan", "মাখন"], ["butter", "dairy"]],
  ["ghee", ["ghi", "ঘি"], ["ghee"]],
  ["tea", ["cha", "চা"], ["tea"]],
  ["honey", ["modhu", "madhu", "মধু"], ["honey"]],
  ["chickpea", ["chola", "chhola", "boot", "ছোলা"], ["dal", "pulses"]],
  ["peanut", ["badam", "china badam", "chinabadam", "বাদাম"], ["nuts", "dry"]],
  ["flattened rice", ["chira", "chida", "chire", "চিড়া"], ["rice", "chira"]],
  ["puffed rice", ["muri", "moori", "মুড়ি"], ["muri", "rice"]],
  ["vermicelli", ["semai", "shemai", "সেমাই"], ["vermicelli", "semai"]],
  ["jaggery", ["gur", "গুড়"], ["sugar", "gur"]],
  ["bread", ["pauruti", "pauroti", "pauruti", "পাউরুটি"], ["bread", "bakery"]],
  ["water", ["pani", "পানি"], ["water"]],
  ["pickle", ["achar", "achaar", "আচার"], ["pickle", "pickles"]],
  ["vinegar", ["sirka", "সিরকা"], ["vinegar"]],

  // ---- Spices
  ["turmeric", ["holud", "halud", "haldi", "হলুদ"], SPICE],
  ["cumin", ["jira", "jeera", "zeera", "জিরা"], SPICE],
  ["black pepper", ["gol morich", "golmorich", "গোলমরিচ"], SPICE],
  ["cardamom", ["elach", "elachi", "এলাচ"], SPICE],
  ["cinnamon", ["daruchini", "দারুচিনি"], SPICE],
  ["clove", ["cloves", "lobongo", "labanga", "লবঙ্গ"], SPICE],
  ["bay leaf", ["tejpata", "tej pata", "তেজপাতা"], SPICE],
  ["mustard", ["shorisha", "sorisha", "sorisa", "সরিষা"], SPICE],
  ["spice", ["masala", "moshla", "mosla", "moshla", "মসলা"], SPICE],
  ["powder", ["gura", "guro", "guda", "gunda", "গুঁড়া", "গুড়া"], []],

  // ---- Household / personal care
  ["soap", ["saban", "sabun", "সাবান"], ["soap"]],
  ["detergent", ["surf", "sorf", "washing powder", "guro saban", "ডিটারজেন্ট"], ["detergent", "laundry"]],
  ["toothpaste", ["tooth paste", "majon", "maajon", "টুথপেস্ট"], ["oral", "toothpaste"]],
  ["diaper", ["diapers", "dayper", "ডায়াপার"], ["diaper", "baby"]],
  ["biscuit", ["biscuits", "biskut", "cookies", "বিস্কুট"], ["biscuit", "biscuits"]],
  ["noodles", ["noodle", "nudols", "নুডলস"], ["noodles"]],
];

// ---- Lookup index -----------------------------------------------------------

/** Rough phonetic key for Banglish spellings: peyaj / piyaj / pyaj / piaj -> "paj". */
export function phoneticKey(word) {
  return word
    .toLowerCase()
    .replace(/[^a-z]/g, "")
    .replace(/ph/g, "f")
    .replace(/([kgcjtdpb])h/g, "$1")
    .replace(/sh/g, "s")
    .replace(/z/g, "j")
    .replace(/w/g, "o")
    .replace(/ck/g, "k")
    .replace(/[aeiouy]+/g, "a")
    .replace(/(.)\1+/g, "$1");
}

const ENTRIES = DICTIONARY.map(([en, alts, cats], index) => {
  const terms = [...new Set([en, ...alts].map((t) => tokenize(t).join(" ")).filter(Boolean))].map((t) => t.split(" "));
  return { index, en, terms, cats: new Set(cats) };
});

const BY_FIRST = new Map(); // first token -> [{ entry, words }]
const BY_PHONETIC = new Map(); // phonetic key of single-word Latin terms -> Set(entry)
const SINGLE_WORDS = []; // [{ word, entry }]
const CANONICAL = new Map(); // single-word term -> canonical english token(s)

for (const entry of ENTRIES) {
  for (const words of entry.terms) {
    const list = BY_FIRST.get(words[0]) ?? [];
    list.push({ entry, words });
    BY_FIRST.set(words[0], list);
    if (words.length === 1 && /^[a-z]+$/.test(words[0])) {
      SINGLE_WORDS.push({ word: words[0], entry });
      if (words[0].length >= 3) {
        const key = phoneticKey(words[0]);
        if (!BY_PHONETIC.has(key)) BY_PHONETIC.set(key, new Set());
        BY_PHONETIC.get(key).add(entry);
      }
      if (!CANONICAL.has(words[0])) CANONICAL.set(words[0], entry.en);
    } else if (words.length === 1 && !CANONICAL.has(words[0])) {
      CANONICAL.set(words[0], entry.en);
    }
  }
}

/** Canonical english word for a token ("piyaj" -> "onion"); used for cross-store name similarity. */
export function canonicalToken(token) {
  const c = CANONICAL.get(token);
  return c && !c.includes(" ") ? c : token;
}

/**
 * Split query tokens into concept groups.
 * Returns [{ text, terms: [[word,...],...], cats:Set, matchedBy, meaning }]
 * Each group is one "thing" the user asked for; a product must match every group.
 */
export function interpretQuery(query) {
  const tokens = tokenize(query);
  const groups = [];
  for (let i = 0; i < tokens.length; ) {
    let found = null;
    // 1. exact (longest phrase first)
    for (const cand of (BY_FIRST.get(tokens[i]) ?? []).sort((a, b) => b.words.length - a.words.length)) {
      const slice = tokens.slice(i, i + cand.words.length);
      if (slice.length === cand.words.length && slice.every((t, k) => t === cand.words[k])) {
        found = { entries: [cand.entry], length: cand.words.length, matchedBy: "dictionary" };
        break;
      }
    }
    const tok = tokens[i];
    // 2. phonetic (Banglish spelling variants)
    if (!found && /^[a-z]{3,}$/.test(tok)) {
      const key = phoneticKey(tok);
      // Only accept spellings of similar length (stops "soyabean" -> "saban" = soap).
      const hits = [...(BY_PHONETIC.get(key) ?? [])].filter((e) =>
        e.terms.some((w) => w.length === 1 && phoneticKey(w[0]) === key && Math.abs(w[0].length - tok.length) <= 2));
      if (hits.length) found = { entries: hits, length: 1, matchedBy: "phonetic" };
    }
    // 3. fuzzy (typos), only for longer words to avoid false hits
    if (!found && /^[a-z]{5,}$/.test(tok)) {
      const max = tok.length >= 8 ? 2 : 1;
      const hits = new Set();
      for (const { word, entry } of SINGLE_WORDS) {
        if (word.length >= 4 && levenshtein(tok, word, max) <= max) hits.add(entry);
      }
      if (hits.size && hits.size <= 3) found = { entries: [...hits], length: 1, matchedBy: "fuzzy" };
    }

    const text = tokens.slice(i, i + (found?.length ?? 1)).join(" ");
    if (found) {
      const terms = new Map();
      terms.set(text, text.split(" "));
      const cats = new Set();
      for (const e of found.entries) {
        for (const w of e.terms) terms.set(w.join(" "), w);
        for (const c of e.cats) cats.add(c);
      }
      groups.push({ text, terms: [...terms.values()], cats, matchedBy: found.matchedBy, meaning: found.entries.map((e) => e.en) });
      i += found.length;
    } else {
      groups.push({ text: tok, terms: [[tok]], cats: new Set(), matchedBy: "literal", meaning: null });
      i += 1;
    }
  }
  return groups;
}

export { normalize };
