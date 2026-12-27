/* Builds the Pennywell website from data/products.mjs.
   Run:  node build.mjs
   Writes the home page, one page per aisle (aisle/), one page per product (p/), the deals, search, cart and help pages,
   one picture per product (assets/pic/) and the list the search page reads (assets/products.json).
   The pages are plain HTML; nothing runs on a server. */
import fs from "node:fs";
import { AISLES, PRODUCTS, PRICE_BY_OPTION } from "./data/products.mjs";
import { picture } from "./data/pictures.mjs";

const SHOP = {
  name: "Pennywell",
  phone: "(818) 555-0147",
  tel: "+18185550147",
  email: "help@pennywell.example",
  street: "2200 Example Avenue",
  city: "Van Nuys, CA 91405",
  hours: "Every day, 7 AM to 10 PM",
  freeShippingFrom: 35,
  shipping: 5.99,
  taxRate: 0.095,
};

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: n % 1 ? 2 : 0, maximumFractionDigits: 2 });
const slug = (p) => `${p.name}-${p.sku}`.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const file = (p) => `p/${slug(p)}.html`;
const aisleOf = (p) => AISLES.find((a) => a.id === p.aisle);
const taxed = (p) => p.aisle !== "grocery";
const returnDays = (p) => (p.aisle === "electronics" ? 30 : 90);

/* the price for one unit, as on a shelf label: 74.8¢ per oz, $6.60 per lb */
function perUnit(p) {
  if (!p.unit) return "";
  const [amount, unit] = p.unit,
    each = p.price / amount;
  return (each < 1 ? (each * 100).toFixed(1) + "¢" : "$" + each.toFixed(2)) + " per " + unit.replace(/s$/, "");
}
function stockLine(p) {
  if (p.stock === 0) return `<p class="stock out">Out of stock</p>`;
  if (p.stock <= 5) return `<p class="stock low">Only ${p.stock} left</p>`;
  return `<p class="stock">In stock</p>`;
}
const stars = (p) => `<p class="stars"><span aria-hidden="true">★</span> ${p.rating.toFixed(1)} <span class="count">(${p.reviews.toLocaleString("en-US")} ratings)</span></p>`;
const label = (p) =>
  `<div class="label"><span class="price">${money(p.price)}</span>${p.was ? `<span class="was">was ${money(p.was)}</span>` : ""}${p.unit ? `<span class="per">${perUnit(p)}</span>` : ""}</div>`;
const img = (p, up, size = "") => `<img src="${up}assets/pic/${p.sku}.svg" alt="" width="200" height="160"${size ? "" : ' loading="lazy"'}>`;
const cartData = (p) =>
  `data-sku="${p.sku}" data-name="${esc(p.name)}" data-price="${p.price}" data-href="${file(p)}" data-taxed="${taxed(p) ? 1 : 0}" data-stock="${p.stock}"`;

/* one product on a shelf */
function card(p, up) {
  const action =
    p.stock === 0
      ? `<button class="add" type="button" disabled>Out of stock</button>`
      : p.options
        ? `<a class="add choose" href="${up}${file(p)}">Choose options</a>`
        : `<button class="add" type="button" ${cartData(p)}>Add to cart</button>`;
  return `<li class="item" data-sku="${p.sku}" data-group="${esc(p.group)}" data-price="${p.price}" data-rating="${p.rating}" data-sale="${p.was ? 1 : 0}" data-stock="${p.stock}">
  <a class="pic" href="${up}${file(p)}" tabindex="-1" aria-hidden="true">${img(p, up)}</a>
  ${p.was ? `<p class="flag">Save ${money(Math.round((p.was - p.price) * 100) / 100)}</p>` : ""}
  <p class="brand">${esc(p.brand)}</p>
  <h3><a href="${up}${file(p)}">${esc(p.name)}</a></h3>
  <p class="size">${esc(p.size)}</p>
  ${stars(p)}
  ${label(p)}
  ${stockLine(p)}
  ${action}
</li>`;
}
const shelf = (list, up, id = "") => `<ul class="shelf"${id ? ` id="${id}"` : ""}>\n${list.map((p) => card(p, up)).join("\n")}\n</ul>`;

function page({ path, title, description, body, depth = 0, head = "" }) {
  const up = "../".repeat(depth);
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<title>${esc(title)} | ${SHOP.name}</title>
<meta name="description" content="${esc(description)}">
<link rel="preconnect" href="https://fonts.googleapis.com">
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<link href="https://fonts.googleapis.com/css2?family=Archivo:wdth,wght@75..100,500..800&family=Atkinson+Hyperlegible:wght@400;700&display=swap" rel="stylesheet">
<link rel="stylesheet" href="${up}assets/style.css">
${head}</head>
<body data-root="${up}">
<p class="testnote">A made-up shop for testing. Nothing here is for sale, no order is real and no payment is taken.</p>
<header class="top">
  <a class="logo" href="${up}index.html"><span class="penny" aria-hidden="true"></span>${SHOP.name}</a>
  <form class="search" action="${up}search.html" role="search">
    <label class="visually-hidden" for="q">Search the shop</label>
    <input id="q" name="q" type="search" placeholder="Search 96 products" autocomplete="off">
    <button type="submit">Search</button>
  </form>
  <nav class="links" aria-label="Shop">
    <a href="${up}deals.html"${path === "deals" ? ' aria-current="page"' : ""}>Deals</a>
    <a href="${up}help.html"${path === "help" ? ' aria-current="page"' : ""}>Shipping and returns</a>
    <a class="cartlink" href="${up}cart.html"${path === "cart" ? ' aria-current="page"' : ""}>Cart <span class="count" id="cart-count" aria-live="polite">0</span></a>
  </nav>
</header>
<nav class="aisles" aria-label="Aisles">
${AISLES.map((a) => `  <a href="${up}aisle/${a.id}.html"${path === a.id ? ' aria-current="page"' : ""}><span class="num">${a.n}</span>${esc(a.name)}</a>`).join("\n")}
</nav>
<main>
${body}
</main>
<footer>
  <div>
    <strong>${SHOP.name} store</strong>
    <p>${SHOP.street}<br>${SHOP.city}<br>${SHOP.hours}</p>
  </div>
  <div>
    <strong>Help</strong>
    <p><a href="${up}help.html#shipping">Shipping</a><br><a href="${up}help.html#pickup">Store pickup</a><br><a href="${up}help.html#returns">Returns</a><br><a href="${up}help.html#prices">Prices and payment</a></p>
  </div>
  <div>
    <strong>Reach us</strong>
    <p><a href="tel:${SHOP.tel}">${SHOP.phone}</a><br><a href="mailto:${SHOP.email}">${SHOP.email}</a><br>Phones are answered every day, 8 AM to 8 PM</p>
  </div>
  <p class="small">${SHOP.name} is not a real business. Every product, brand, price and rating on this website is made up.</p>
</footer>
<div class="toast" id="toast" role="status" aria-live="polite" hidden></div>
<script src="${up}assets/shop.js" defer></script>
<script src="https://heyzib.com/zib.js" data-site="z-dc413d4a1c730e1d" async></script>
<script src="${up}tests/zib-talk.js?v=2" defer></script>
</body>
</html>
`;
}

const promises = `<ul class="promises">
  <li><strong>Free shipping</strong> on orders of ${money(SHOP.freeShippingFrom)} or more</li>
  <li><strong>Free store pickup</strong>, ready in 2 hours</li>
  <li><strong>90 days</strong> to return most things</li>
</ul>`;

/* ---------- home ---------- */
const deals = PRODUCTS.filter((p) => p.was);
const favorites = [...PRODUCTS].filter((p) => p.stock > 0).sort((a, b) => b.rating * Math.log(b.reviews) - a.rating * Math.log(a.reviews)).slice(0, 10);
const home = `<section class="lead">
  <h1>One cart for the whole list.</h1>
  <p>Groceries, a new TV, socks, dog food and a birthday present: ${PRODUCTS.length} products in ${AISLES.length} aisles, shipped to your door or waiting at the store.</p>
  ${promises}
</section>
<section>
  <div class="head"><h2>Price drops this week</h2><a href="deals.html">See all ${deals.length} deals</a></div>
  ${shelf(deals.slice(0, 5), "")}
</section>
<section>
  <h2>Walk the aisles</h2>
  <ul class="signs">
${AISLES.map((a) => `    <li><a href="aisle/${a.id}.html"><span class="num">${a.n}</span><span class="name">${esc(a.name)}</span><span class="blurb">${esc(a.blurb)}</span></a></li>`).join("\n")}
  </ul>
</section>
<section>
  <h2>What people buy again</h2>
  ${shelf(favorites, "")}
</section>`;

/* ---------- an aisle ---------- */
function aislePage(a) {
  const list = PRODUCTS.filter((p) => p.aisle === a.id),
    groups = [...new Set(list.map((p) => p.group))];
  return `<nav class="crumbs" aria-label="You are here"><a href="../index.html">Home</a> / Aisle ${a.n}</nav>
<section class="lead">
  <h1><span class="num big">${a.n}</span>${esc(a.name)}</h1>
  <p>${esc(a.blurb)} ${list.length} products.</p>
</section>
<div class="sorter">
  <div class="kinds" role="group" aria-label="Show">
    <button type="button" data-group="all" aria-pressed="true">Everything</button>
${groups.map((g) => `    <button type="button" data-group="${esc(g)}" aria-pressed="false">${esc(g)}</button>`).join("\n")}
  </div>
  <label class="check"><input type="checkbox" id="instock"> In stock only</label>
  <label>Sort by
    <select id="sort">
      <option value="shelf">Shelf order</option>
      <option value="price-up">Price, low to high</option>
      <option value="price-down">Price, high to low</option>
      <option value="rating-down">Best rated</option>
    </select>
  </label>
</div>
${shelf(list, "../", "shelf")}
<p class="none" id="none" hidden>Nothing on this shelf matches. Choose "Everything" to see the whole aisle.</p>`;
}

/* ---------- a product ---------- */
function productPage(p) {
  const a = aisleOf(p),
    byOption = PRICE_BY_OPTION[p.sku],
    more = PRODUCTS.filter((x) => x.aisle === p.aisle && x.sku !== p.sku && x.group === p.group)
      .concat(PRODUCTS.filter((x) => x.aisle === p.aisle && x.sku !== p.sku && x.group !== p.group))
      .slice(0, 4);
  const options = p.options
    ? Object.entries(p.options)
        .map(
          ([name, values]) => `    <label>${esc(name)}
      <select name="${esc(name)}"${byOption && byOption.option === name ? ` data-prices='${JSON.stringify(byOption.prices)}'` : ""}>
${values.map((v) => `        <option${byOption && byOption.option === name && byOption.shown === v ? " selected" : ""}>${esc(v)}${byOption && byOption.option === name ? ` (${money(byOption.prices[v])})` : ""}</option>`).join("\n")}
      </select>
    </label>`,
        )
        .join("\n")
    : "";
  const ld = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: p.name,
    sku: p.sku,
    brand: { "@type": "Brand", name: p.brand },
    description: p.about,
    offers: { "@type": "Offer", price: p.price.toFixed(2), priceCurrency: "USD", availability: "https://schema.org/" + (p.stock ? "InStock" : "OutOfStock") },
  };
  const body = `<nav class="crumbs" aria-label="You are here"><a href="../index.html">Home</a> / <a href="../aisle/${a.id}.html">Aisle ${a.n}: ${esc(a.name)}</a> / ${esc(p.group)}</nav>
<article class="product" data-sku="${p.sku}">
  <div class="bigpic">${img(p, "../", "big")}</div>
  <div class="buy">
    <p class="brand">${esc(p.brand)}</p>
    <h1>${esc(p.name)}</h1>
    <p class="size">${esc(p.size)}</p>
    ${stars(p)}
    ${label(p)}
    ${p.was ? `<p class="saving">You save ${money(Math.round((p.was - p.price) * 100) / 100)}. Sale price while supplies last.</p>` : ""}
    ${stockLine(p)}
    <form class="buyform" id="buy" ${cartData(p)}>
${options}
    <label>Quantity
      <input name="qty" type="number" min="1" max="${Math.max(1, Math.min(p.stock, 12))}" value="1" inputmode="numeric"${p.stock ? "" : " disabled"}>
    </label>
    <button class="add main" type="submit"${p.stock ? "" : " disabled"}>${p.stock ? "Add to cart" : "Out of stock"}</button>
    </form>
    ${p.stock ? "" : `<p class="note">This item is sold out online and in the store. We expect more within 2 weeks.</p>`}
    <ul class="ways">
      <li><strong>Shipping:</strong> arrives in 2 to 4 business days. Free on orders of ${money(SHOP.freeShippingFrom)} or more, otherwise ${money(SHOP.shipping)}.</li>
      <li><strong>Pickup:</strong> free at the Van Nuys store, ready within 2 hours of ordering.</li>
      <li><strong>Returns:</strong> ${returnDays(p)} days${p.aisle === "grocery" || p.aisle === "beauty" ? ", unopened only" : ""}. <a href="../help.html#returns">How returns work</a></li>
    </ul>
  </div>
  <div class="about">
    <h2>About this item</h2>
    <p>${esc(p.about)}</p>
    <h2>Details</h2>
    <ul class="facts">
${p.facts.map((f) => `      <li>${esc(f)}</li>`).join("\n")}
    </ul>
    <p class="sku">Item number ${p.sku}, aisle ${a.n}, ${esc(p.group)}</p>
  </div>
</article>
<section>
  <h2>Also in this aisle</h2>
  ${shelf(more, "../")}
</section>`;
  return page({ path: a.id, title: p.name, description: `${p.name} by ${p.brand}, ${money(p.price)}. ${p.about}`, body, depth: 1, head: `<script type="application/ld+json">${JSON.stringify(ld)}</script>\n` });
}

/* ---------- deals, search, cart, help ---------- */
const dealsPage = `<section class="lead">
  <h1>Deals</h1>
  <p>${deals.length} price drops this week. The old price is shown next to the new one. Sale prices last while supplies last.</p>
</section>
${shelf(deals, "")}`;

const searchPage = `<section class="lead">
  <h1 id="search-title">Search</h1>
  <p id="search-count">Type what you are looking for in the box at the top.</p>
</section>
<ul class="shelf" id="results"></ul>
<p class="none" id="none" hidden>Nothing matches that. Try a shorter word, such as "towel" or "laptop", or walk the aisles above.</p>`;

const cartPage = `<section class="lead">
  <h1>Your cart</h1>
</section>
<div class="cart">
  <div>
    <p class="none" id="empty" hidden>Your cart is empty. <a href="index.html">Start with this week's price drops.</a></p>
    <ul class="lines" id="lines"></ul>
  </div>
  <aside class="summary" id="summary" hidden>
    <h2>Order summary</h2>
    <dl>
      <dt>Items</dt><dd id="sum-items">$0.00</dd>
      <dt>Shipping</dt><dd id="sum-shipping">$0.00</dd>
      <dt>Estimated tax</dt><dd id="sum-tax">$0.00</dd>
      <dt class="total">Total</dt><dd class="total" id="sum-total">$0.00</dd>
    </dl>
    <p class="note" id="sum-note"></p>
    <p class="note">Tax is ${(SHOP.taxRate * 100).toFixed(1)}% on everything except groceries.</p>
  </aside>
</div>
<section id="checkout-section" hidden>
  <h2>Checkout</h2>
  <p>This is a test shop: no payment is asked for and nothing is sent.</p>
  <form class="checkout" id="checkout" novalidate>
    <fieldset>
      <legend>How do you want it?</legend>
      <label class="radio"><input type="radio" name="way" value="ship" checked> Ship it to me</label>
      <label class="radio"><input type="radio" name="way" value="pickup"> I will pick it up at the Van Nuys store (free)</label>
    </fieldset>
    <label>Full name <input name="name" autocomplete="name" required></label>
    <label>Email <input name="email" type="email" autocomplete="email" required></label>
    <label>Phone <input name="phone" type="tel" autocomplete="tel" required></label>
    <div id="address">
      <label>Street address <input name="street" autocomplete="address-line1"></label>
      <label>City <input name="city" autocomplete="address-level2"></label>
      <label>State <input name="state" autocomplete="address-level1" maxlength="2" size="3" placeholder="CA"></label>
      <label>ZIP code <input name="zip" autocomplete="postal-code" inputmode="numeric" maxlength="5" size="6"></label>
    </div>
    <label>Note for the order (optional) <textarea name="note" rows="3"></textarea></label>
    <button class="add main" type="submit">Place test order</button>
    <p class="status" id="status" role="status" aria-live="polite"></p>
  </form>
</section>`;

const helpPage = `<section class="lead">
  <h1>Shipping, pickup and returns</h1>
  <p>The short version: free shipping from ${money(SHOP.freeShippingFrom)}, free pickup in 2 hours, and 90 days to change your mind on most things.</p>
</section>
<div class="help">
  <section id="shipping">
    <h2>Shipping</h2>
    <ul>
      <li>Orders of ${money(SHOP.freeShippingFrom)} or more ship free. Smaller orders cost ${money(SHOP.shipping)} to ship.</li>
      <li>Orders arrive in 2 to 4 business days. Orders placed before 2 PM leave the same day.</li>
      <li>We ship to all 50 states. We do not ship outside the United States or to P.O. boxes.</li>
      <li>Bikes, the play kitchen and the 55-inch TV come in large boxes and may arrive a day later than the rest of your order.</li>
      <li>You get a tracking link by email when the order leaves.</li>
    </ul>
  </section>
  <section id="pickup">
    <h2>Store pickup</h2>
    <ul>
      <li>Pickup is free and has no minimum order.</li>
      <li>Your order is ready within 2 hours. We email you when it is. Orders placed after 8 PM are ready at 9 AM the next day.</li>
      <li>Pick up at ${SHOP.street}, ${SHOP.city}. The store is open every day from 7 AM to 10 PM.</li>
      <li>We hold orders for 4 days. Bring the order email and a photo ID.</li>
      <li>Bikes picked up at the store are assembled for free.</li>
    </ul>
  </section>
  <section id="returns">
    <h2>Returns</h2>
    <ul>
      <li>Most things can be returned within 90 days, by mail or at the store.</li>
      <li>Electronics (aisle 2) can be returned within 30 days and must come back with everything that was in the box.</li>
      <li>Grocery and health and beauty items can be returned only if they are unopened, or if they arrived damaged.</li>
      <li>Returns by mail are free: print the label from the order email. Refunds go back to the way you paid within 5 business days after we receive the item.</li>
      <li>No receipt? With the order email or the card you paid with, we can find the order.</li>
    </ul>
  </section>
  <section id="prices">
    <h2>Prices and payment</h2>
    <ul>
      <li>The price online and the price in the store are the same.</li>
      <li>We do not match the prices of other shops.</li>
      <li>If a price drops within 14 days after you bought the item, ask us and we refund the difference.</li>
      <li>Sales tax of ${(SHOP.taxRate * 100).toFixed(1)}% is added at checkout on everything except groceries.</li>
      <li>We take the major credit and debit cards and ${SHOP.name} gift cards. We do not take checks or cash on delivery.</li>
      <li>We do not offer payment plans.</li>
    </ul>
  </section>
  <section id="contact">
    <h2>Reach us</h2>
    <ul>
      <li>Phone: <a href="tel:${SHOP.tel}">${SHOP.phone}</a>, every day from 8 AM to 8 PM.</li>
      <li>Email: <a href="mailto:${SHOP.email}">${SHOP.email}</a>. We answer within one business day.</li>
      <li>Store: ${SHOP.street}, ${SHOP.city}. ${SHOP.hours}.</li>
    </ul>
  </section>
</div>`;

/* ---------- write everything ---------- */
for (const dir of ["aisle", "p", "assets/pic"]) {
  fs.rmSync(dir, { recursive: true, force: true });
  fs.mkdirSync(dir, { recursive: true });
}
const write = (name, text) => fs.writeFileSync(name, text);
write("index.html", page({ path: "index", title: "One cart for the whole list", description: `${SHOP.name}: groceries, electronics, home, clothing, toys, sports, beauty and pets in one shop.`, body: home }));
write("deals.html", page({ path: "deals", title: "Deals", description: `This week's price drops at ${SHOP.name}.`, body: dealsPage }));
write("search.html", page({ path: "search", title: "Search", description: `Search everything ${SHOP.name} sells.`, body: searchPage }));
write("cart.html", page({ path: "cart", title: "Your cart", description: "Your cart and checkout.", body: cartPage }));
write("help.html", page({ path: "help", title: "Shipping, pickup and returns", description: `How shipping, store pickup, returns, prices and payment work at ${SHOP.name}.`, body: helpPage }));
for (const a of AISLES) write(`aisle/${a.id}.html`, page({ path: a.id, title: `Aisle ${a.n}: ${a.name}`, description: a.blurb, body: aislePage(a), depth: 1 }));
for (const p of PRODUCTS) {
  write(file(p), productPage(p));
  write(`assets/pic/${p.sku}.svg`, picture(p.picture, p.color));
}
/* what the search page and the cart need to know about each product */
write(
  "assets/products.json",
  JSON.stringify(
    PRODUCTS.map((p) => ({
      sku: p.sku, name: p.name, brand: p.brand, aisle: aisleOf(p).name, group: p.group, price: p.price, was: p.was, size: p.size, per: perUnit(p),
      rating: p.rating, reviews: p.reviews, stock: p.stock, options: !!p.options, taxed: taxed(p), href: file(p), words: [p.about, ...p.facts].join(" "),
    })),
  ),
);
write("assets/shop.json", JSON.stringify({ freeShippingFrom: SHOP.freeShippingFrom, shipping: SHOP.shipping, taxRate: SHOP.taxRate }));
console.log(`built ${PRODUCTS.length} products in ${AISLES.length} aisles`);
