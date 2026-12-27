# allshoptest

A made-up everything store, "Pennywell", with 96 products in 8 aisles: grocery, electronics, home and kitchen, clothing and shoes, toys and games, sports and outdoors, health and beauty, and pets. It exists only as a website to test things on. Nothing is for sale, no order is real and no payment is taken.

Plain HTML, CSS and a little JavaScript. No framework and no server. The cart is kept in the visitor's own browser.

| Path | What it is |
| --- | --- |
| `data/products.mjs` | Every product and all its details. Change a product here. |
| `data/pictures.mjs` | The drawing for each kind of product |
| `build.mjs` | Makes the pages from the data: `node build.mjs` |
| `index.html` | Home: this week's price drops, the aisles, the favorites |
| `aisle/` | One page per aisle, with filters and a sorter (made by the build) |
| `p/` | One page per product (made by the build) |
| `deals.html` | Everything on sale |
| `search.html` | Search results; reads `assets/products.json` |
| `cart.html` | The cart, the order summary and the checkout form |
| `help.html` | Shipping, store pickup, returns, prices and payment, contact |
| `assets/` | The stylesheet, the script, the product pictures and the search list |
| `tests/zib-talk.js` | For testing: types a list of questions to Zib when the address asks for it (`?zibtest=first question\|second question`). It does nothing otherwise. |

After changing anything in `data/` or `build.mjs`, run `node build.mjs` and commit the pages it makes.

To put a script on every page (for example a helper to test), add it to the `page()` function in `build.mjs`, just before `</body>`, and build again.
