# MASAURHI BAZAAR — Starter E-commerce Marketplace

This is a working starter/MVP for a local marketplace:
- Customer product browsing, category filtering, cart and checkout
- Seller product submission (requires Seller PIN; products are pending approval)
- Admin order list and order status updates (Admin PIN)
- Google Sheets stores products and orders
- Cash on Delivery and a manual UPI option label

## Important limitations
This is a starter version, not a production-grade marketplace. It does NOT include customer OTP/login, automatic online payment verification, live delivery tracking, seller payouts, inventory locking, tax invoices, or strong role-based authentication. Do not collect card/UPI PIN details. Before taking real payments or scaling, get a secure backend, payment gateway, privacy policy, refund policy, and delivery process.

## Part A — Create the Google Sheet (phone or computer)
1. Create a NEW Google Sheet named `Masaurhi Bazaar Database`.
2. Copy its ID from the URL: the long text between `/d/` and `/edit`.
3. Open Extensions > Apps Script.
4. Replace the editor contents with `Code.gs`.
5. Replace `PASTE_NEW_GOOGLE_SHEET_ID_HERE` with your new Sheet ID.
6. Save.
7. In Apps Script, open Project Settings > Script Properties > Add script property:
   - `ADMIN_PIN` = your private admin PIN
   - `SELLER_PIN` = a separate seller PIN you share only with approved sellers
   Use long, hard-to-guess values. Do not put these PINs in the website code.
8. Select function `setup` and press Run. Approve Google permissions.

## Part B — Deploy backend
1. Apps Script > Deploy > New deployment.
2. Select type: Web app.
3. Execute as: Me.
4. Who has access: Anyone.
5. Deploy and copy the Web App URL ending in `/exec`.
6. Keep this URL private from nobody? It is the public API endpoint, but never share your PINs.

## Part C — Connect the website
1. Open `index.html` in a text editor.
2. Find `PASTE_YOUR_GOOGLE_APPS_SCRIPT_WEB_APP_URL_HERE`.
3. Replace it with your Web App URL, keeping the quotation marks.
4. Replace `91XXXXXXXXXX` with the WhatsApp customer-care number, including country code but no plus sign.
5. Upload `index.html` to a GitHub repository (or publish it on GitHub Pages).
6. Open the published website on phone and test it.

## Part D — Approve seller products
Seller submits a product. It is stored with `approved = No`, so it does not show publicly.
For the initial pilot, review the product row in the Products sheet and change column `approved` from `No` to `Yes`. Product will appear after refreshing the website.

## Part E — Test checklist
- Add one test product directly in Products sheet and set approved to `Yes`.
- Open website and confirm product appears.
- Add to cart and place a test COD order using your own test details.
- Check Orders sheet.
- Open Admin panel and update order status.
- Test seller submission with Seller PIN and verify product is pending.

## Publishing on GitHub Pages
1. Create a GitHub repository named `masaurhi-bazaar`.
2. Upload `index.html`.
3. Settings > Pages > Deploy from branch > `main` > `/root` > Save.
4. Wait for the Pages URL and open it.

## Future production features
Customer OTP accounts, seller registration/approval, product approval screen, online gateway integration with server-side verification, order notifications, delivery partner assignment, privacy/refund/terms pages, backups, audit logs, and proper security review.
