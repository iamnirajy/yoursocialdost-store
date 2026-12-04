# Your Social Dost — growth store

Live site: https://yoursocialdost.vercel.app

- `index.html`: the whole website (one file). Edit it and commit to `main`; Vercel publishes it automatically in under a minute.
- `supabase-setup.sql`: the database setup for customer login and orders (already run on the Supabase project `your-social-dost`).

Prices, plans and the WhatsApp number are set at the top of the script in `index.html` (`PRODUCTS` and `WHATSAPP`).

## TickDost (WhatsApp API inbox)

- TickDost is sold as a product (category **Apps**, id `tickdost`) and runs at **/tickdost**. `vercel.json`
  forwards `/tickdost` to the separate TickDost Vercel project; put that project's address in place of
  `TICKDOST-APP.vercel.app`.
- It uses this same Supabase project and login. Its tables all start with `td_` (setup SQL lives in the TickDost repo).
- Marking a TickDost order **Delivered** in /admin switches the customer's plan on for the months they bought.
