# WISHE CLOSET project guidance

- Use Next.js App Router, TypeScript, Tailwind CSS 4, and the existing modular `src/` structure.
- Keep the storefront responsive, accessible, and consistent with the cream, blush, and charcoal boutique design.
- Store currency in integer INR rupees. Validate stock by product size before adding to a bag or creating WhatsApp order text.
- Treat WhatsApp chats as order inquiries, not confirmed purchases.
- Protect admin reads and writes with Supabase Auth and the `profiles.role = 'admin'` check. Never expose a service-role key to browser code.
- Local storage is a clearly labeled preview fallback only; production catalog and administrative writes must go through authenticated server routes and Supabase RLS.
- Update the SQL migration and README when changing the database contract or setup workflow.
- Run `npm run typecheck`, `npm run lint`, and `npm run build` after significant changes.