// Search-facing names and summaries for marketplace products.
// People search a product by its brand + model ("MADLIONS MAD68 HE") or by what
// it does ("hall effect keyboard 8000Hz"), so both have to be in the title,
// description and page text, not only in the JSON-LD.

const norm = (s) => String(s || "").toLowerCase().replace(/[^a-z0-9]+/g, "");

// Spec rows that say who made it or where it sits, not what it does.
const NOT_FEATURES = /^(brand|model|category|country of origin|weight|dimensions|warranty|sku|mpn|ean|upc|gtin|colou?r|compatibility|interface|accessory type)$/i;

/** The model number from the product, or its "Model" spec row. */
export function productModel(product) {
  if (product?.model) return String(product.model).trim();
  const row = (product?.specs || []).find((r) => /^model( (number|no\.?))?$/i.test(r.label));
  return row ? String(row.value).trim() : "";
}

/** Brand + title + model, each only once: "MADLIONS MAD68 HE Hall Effect Keyboard". */
export function productSearchName(product) {
  const title = String(product?.title || "").trim();
  const brand = String(product?.brand || "").trim();
  const model = productModel(product);
  let name = title;
  if (brand && !norm(title).includes(norm(brand))) name = `${brand} ${name}`;
  if (model && model.length <= 40) {
    // "Eweadn X23 Pro" -> "X23 Pro"; skip it when the title already carries it,
    // allowing a trailing edition word ("MAD 68 HE RGB" in "MAD68 HE ...").
    const bare = brand && model.toLowerCase().startsWith(`${brand.toLowerCase()} `) ? model.slice(brand.length + 1).trim() : model;
    const words = bare.split(/\s+/);
    const shorter = words.length >= 3 ? words.slice(0, -1).join(" ") : bare;
    if (!norm(name).includes(norm(bare)) && !norm(name).includes(norm(shorter))) name = `${name} (${bare})`;
  }
  return name;
}

/** The specs that describe the product itself, in the seller's order. */
export function featureSpecs(product, max = 4) {
  return (product?.specs || [])
    .filter((r) => r?.label && r?.value && !NOT_FEATURES.test(r.label) && String(r.value).length <= 40)
    .filter((r) => !/^(no|none|n\/a|-)$|^no\s/i.test(String(r.value).trim()))
    .slice(0, max);
}

/** "Magnetic, Wired, 65%, 8000Hz polling rate" style phrase for titles and snippets. */
export function featurePhrase(product, max = 4) {
  return featureSpecs(product, max)
    .map((r) => {
      const v = String(r.value).trim();
      // Yes/No rows read better as the feature name: "Hot-Swappable".
      if (/^yes$/i.test(v)) return r.label;
      // Bare numbers need their label: "8000Hz polling rate", "26000 DPI".
      return /^[\d.,]+[a-z%]*$/i.test(v) ? `${v} ${r.label.toLowerCase()}` : v;
    })
    .filter((x, i, all) => all.findIndex((y) => norm(y) === norm(x)) === i)
    .join(", ");
}

/** Search phrases for the keywords tag and internal use. */
export function productKeywords(product) {
  const name = productSearchName(product);
  const model = productModel(product);
  const category = String(product?.category || "").replace(/s$/i, "");
  return [
    product?.title,
    name,
    model,
    product?.brand && model ? `${product.brand} ${model}` : "",
    `buy ${name}`,
    `${name} price in India`,
    category ? `${category.toLowerCase()} online India` : "",
    ...(category
      ? featureSpecs(product, 6).map((r) => `${(/^yes$/i.test(String(r.value)) ? r.label : String(r.value)).toLowerCase()} ${category.toLowerCase()}`)
      : []),
  ].filter(Boolean);
}
