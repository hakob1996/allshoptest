/* Pennywell: the cart, the aisle filters, the search page and the checkout form.
   The cart lives in this browser only (localStorage). Nothing is sent anywhere. */
(() => {
  const root = document.body.dataset.root || "";
  const $ = (id) => document.getElementById(id);
  const money = (n) => "$" + n.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
  const MOST = 12; /* of one product in one order */

  /* ---------- the cart ---------- */
  const KEY = "pennywell-cart";
  let memory = []; /* used when the browser will not store anything */
  const read = () => {
    try {
      const list = JSON.parse(localStorage.getItem(KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch {
      return memory;
    }
  };
  const save = (list) => {
    memory = list;
    try {
      localStorage.setItem(KEY, JSON.stringify(list));
    } catch {}
    count();
  };
  const count = () => {
    const el = $("cart-count");
    if (el) el.textContent = read().reduce((n, line) => n + line.qty, 0);
  };
  let toastTimer = 0;
  const toast = (html) => {
    const el = $("toast");
    el.innerHTML = html;
    el.hidden = false;
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => (el.hidden = true), 4500);
  };
  /* from is the button or form that carries the product's data; options is text such as "Size: M, Color: Black" */
  function add(from, qty = 1, options = "", price = 0) {
    const d = from.dataset,
      list = read(),
      id = d.sku + "|" + options,
      limit = Math.min(MOST, Number(d.stock) || MOST),
      line = list.find((x) => x.id === id);
    const had = line ? line.qty : 0,
      now = Math.min(limit, had + qty);
    if (line) line.qty = now;
    else list.push({ id, sku: d.sku, name: d.name, price: price || Number(d.price), qty: now, options, href: d.href, taxed: d.taxed === "1" });
    save(list);
    toast(
      now === had
        ? `You already have ${had} of these in your cart, which is the most we can sell in one order. <a href="${root}cart.html">See cart</a>`
        : `Added to cart: ${esc(d.name)}${options ? " (" + esc(options) + ")" : ""}. <a href="${root}cart.html">See cart</a>`,
    );
  }
  count();
  document.addEventListener("click", (event) => {
    const button = event.target.closest("button.add[data-sku]");
    if (button) add(button);
  });

  /* ---------- a product page ---------- */
  const buy = $("buy");
  if (buy) {
    const priced = buy.querySelector("select[data-prices]"),
      shown = document.querySelector(".buy .price");
    const priceNow = () => (priced ? JSON.parse(priced.dataset.prices)[priced.value.replace(/ \(.*$/, "")] : Number(buy.dataset.price));
    if (priced) priced.addEventListener("change", () => (shown.textContent = money(priceNow())));
    buy.addEventListener("submit", (event) => {
      event.preventDefault();
      const options = [...buy.querySelectorAll("select")].map((s) => s.name + ": " + s.value.replace(/ \(.*$/, "")).join(", ");
      add(buy, Math.max(1, Math.min(MOST, parseInt(buy.qty.value, 10) || 1)), options, priceNow());
    });
  }

  /* ---------- an aisle: filter and sort ---------- */
  const shelf = $("shelf");
  if (shelf) {
    const items = [...shelf.children],
      first = [...items],
      buttons = [...document.querySelectorAll(".kinds button")],
      instock = $("instock"),
      sort = $("sort"),
      none = $("none");
    let group = "all";
    const show = () => {
      let seen = 0;
      for (const item of items) {
        item.hidden = (group !== "all" && item.dataset.group !== group) || (instock.checked && item.dataset.stock === "0");
        if (!item.hidden) seen++;
      }
      for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.group === group));
      none.hidden = seen > 0;
    };
    for (const b of buttons)
      b.addEventListener("click", () => {
        group = b.dataset.group;
        show();
      });
    instock.addEventListener("change", show);
    sort.addEventListener("change", () => {
      const [key, way] = sort.value.split("-");
      const list = key === "shelf" ? first : [...items].sort((a, b) => (Number(a.dataset[key]) - Number(b.dataset[key])) * (way === "up" ? 1 : -1));
      shelf.append(...list);
    });
  }

  /* ---------- the search page ---------- */
  const results = $("results");
  if (results) {
    const q = (new URLSearchParams(location.search).get("q") || "").trim();
    const box = $("q");
    if (box) box.value = q;
    if (q)
      fetch(root + "assets/products.json")
        .then((r) => r.json())
        .then((all) => {
          const words = q.toLowerCase().split(/\s+/).filter(Boolean);
          /* a word counts most in the name, then in the brand and the shelf, then in the description */
          const score = (p) => {
            let total = 0;
            for (const w of words) {
              const stem = w.length > 3 ? w.replace(/(es|s)$/, "") : w;
              const s = p.name.toLowerCase().includes(stem) ? 5 : (p.brand + " " + p.group + " " + p.aisle).toLowerCase().includes(stem) ? 3 : p.words.toLowerCase().includes(stem) ? 1 : 0;
              if (!s) return 0;
              total += s;
            }
            return total;
          };
          const found = all.map((p) => [score(p), p]).filter(([s]) => s > 0).sort((a, b) => b[0] - a[0] || b[1].rating - a[1].rating).map(([, p]) => p);
          $("search-title").textContent = `Results for "${q}"`;
          $("search-count").textContent = found.length === 1 ? "1 product" : found.length + " products";
          $("none").hidden = found.length > 0;
          results.innerHTML = found.map(card).join("");
        })
        .catch(() => ($("search-count").textContent = "The search could not load. Check your connection and try again."));
  }
  function card(p) {
    const href = root + p.href;
    const action =
      p.stock === 0
        ? `<button class="add" type="button" disabled>Out of stock</button>`
        : p.options
          ? `<a class="add choose" href="${href}">Choose options</a>`
          : `<button class="add" type="button" data-sku="${p.sku}" data-name="${esc(p.name)}" data-price="${p.price}" data-href="${p.href}" data-taxed="${p.taxed ? 1 : 0}" data-stock="${p.stock}">Add to cart</button>`;
    const stock = p.stock === 0 ? `<p class="stock out">Out of stock</p>` : p.stock <= 5 ? `<p class="stock low">Only ${p.stock} left</p>` : `<p class="stock">In stock</p>`;
    const price = "$" + p.price.toLocaleString("en-US", { minimumFractionDigits: p.price % 1 ? 2 : 0, maximumFractionDigits: 2 });
    return `<li class="item" data-sku="${p.sku}">
  <a class="pic" href="${href}" tabindex="-1" aria-hidden="true"><img src="${root}assets/pic/${p.sku}.svg" alt="" width="200" height="160" loading="lazy"></a>
  <p class="brand">${esc(p.brand)}</p>
  <h3><a href="${href}">${esc(p.name)}</a></h3>
  <p class="size">${esc(p.size)}</p>
  <p class="stars"><span aria-hidden="true">★</span> ${p.rating.toFixed(1)} <span class="count">(${p.reviews.toLocaleString("en-US")} ratings)</span></p>
  <div class="label"><span class="price">${price}</span>${p.was ? `<span class="was">was $${p.was}</span>` : ""}${p.per ? `<span class="per">${p.per}</span>` : ""}</div>
  ${stock}
  ${action}
</li>`;
  }

  /* ---------- the cart page and checkout ---------- */
  const lines = $("lines");
  if (lines) {
    let shop = { freeShippingFrom: 35, shipping: 5.99, taxRate: 0.095 };
    const form = $("checkout"),
      status = $("status"),
      address = $("address");
    const pickup = () => form.way.value === "pickup";
    const round = (n) => Math.round(n * 100) / 100;
    const totals = () => {
      const list = read(),
        items = round(list.reduce((n, l) => n + l.price * l.qty, 0)),
        shipping = !list.length || pickup() || items >= shop.freeShippingFrom ? 0 : shop.shipping,
        tax = round(list.reduce((n, l) => n + (l.taxed ? l.price * l.qty : 0), 0) * shop.taxRate);
      return { list, items, shipping, tax, total: round(items + shipping + tax) };
    };
    const draw = () => {
      const t = totals();
      $("empty").hidden = t.list.length > 0;
      $("summary").hidden = $("checkout-section").hidden = t.list.length === 0;
      lines.innerHTML = t.list
        .map(
          (l, i) => `<li class="line" data-sku="${l.sku}">
  <img src="assets/pic/${l.sku}.svg" alt="" width="200" height="160">
  <div>
    <a class="name" href="${l.href}">${esc(l.name)}</a>
    ${l.options ? `<p class="opts">${esc(l.options)}</p>` : ""}
    <div class="controls">
      <span>${money(l.price)} each</span>
      <label>Quantity <input type="number" min="1" max="${MOST}" value="${l.qty}" data-line="${i}" inputmode="numeric" aria-label="Quantity of ${esc(l.name)}"></label>
      <button class="remove" type="button" data-remove="${i}" aria-label="Remove ${esc(l.name)} from the cart">Remove</button>
    </div>
  </div>
  <p class="sum">${money(l.price * l.qty)}</p>
</li>`,
        )
        .join("");
      $("sum-items").textContent = money(t.items);
      $("sum-shipping").textContent = t.shipping ? money(t.shipping) : pickup() ? "Free pickup" : "Free";
      $("sum-tax").textContent = money(t.tax);
      $("sum-total").textContent = money(t.total);
      $("sum-note").textContent = t.shipping ? `Add ${money(round(shop.freeShippingFrom - t.items))} more and shipping is free.` : "";
    };
    lines.addEventListener("change", (event) => {
      const i = event.target.dataset.line;
      if (i === undefined) return;
      const list = read();
      list[i].qty = Math.max(1, Math.min(MOST, parseInt(event.target.value, 10) || 1));
      save(list);
      draw();
    });
    lines.addEventListener("click", (event) => {
      const i = event.target.dataset.remove;
      if (i === undefined) return;
      const list = read();
      list.splice(i, 1);
      save(list);
      draw();
    });
    for (const radio of form.way)
      radio.addEventListener("change", () => {
        address.hidden = pickup();
        draw();
      });
    form.addEventListener("submit", (event) => {
      event.preventDefault();
      const names = { name: "your full name", email: "email", phone: "phone", street: "street address", city: "city", state: "state", zip: "ZIP code" };
      const needed = ["name", "email", "phone", ...(pickup() ? [] : ["street", "city", "state", "zip"])];
      const missing = needed.filter((n) => !form[n].value.trim());
      let problem = missing.length ? "Still needed: " + missing.map((n) => names[n]).join(", ") + "." : "";
      if (!problem && !/^\S+@\S+\.\S+$/.test(form.email.value.trim())) (problem = "That email address does not look right."), missing.push("email");
      if (!problem && !pickup() && !/^\d{5}$/.test(form.zip.value.trim())) (problem = "The ZIP code needs 5 digits."), missing.push("zip");
      status.classList.toggle("bad", !!problem);
      if (problem) {
        status.textContent = problem;
        form[missing[0]].focus();
        return;
      }
      const t = totals(),
        number = "PW-" + String(Date.now()).slice(-6),
        first = form.name.value.trim().split(/\s+/)[0];
      const how = pickup() ? "It would be ready for pickup at the Van Nuys store within 2 hours." : `It would arrive at ${form.street.value.trim()}, ${form.city.value.trim()} in 2 to 4 business days.`;
      save([]);
      draw();
      $("empty").hidden = true;
      $("checkout-section").hidden = false;
      form.hidden = true;
      form.insertAdjacentHTML("afterend", `<div class="done" role="status"><h2>Test order ${number} placed</h2><p>Thank you, ${esc(first)}. Your total was ${money(t.total)}. ${esc(how)}</p><p>This is a test shop, so nothing was charged and nothing will be sent.</p><p><a href="index.html">Back to the shop</a></p></div>`);
    });
    fetch("assets/shop.json")
      .then((r) => r.json())
      .then((s) => (shop = s))
      .catch(() => {})
      .finally(draw);
    draw();
  }
})();
