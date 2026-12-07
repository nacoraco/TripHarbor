---
name: Add frontend page
description: Use when adding a new React page or reusable UI component to frontend/src, wiring it to the API, adding a protected route and navigation, and writing frontend tests.
---

# Add frontend page

## 1. Read first

- `AGENTS.md`
- `docs/specs/<active-spec>/spec.md` and `plan.md`
- the closest existing page in `frontend/src/pages/` and
  `frontend/src/services/api.ts`
- `docs/wireframes/` for layout expectations

## 2. API layer

Add request functions and exported types to `frontend/src/services/api.ts`.
Reuse the existing token convention:

```ts
const token = sessionStorage.getItem('tripharbor_token')

export function getMyThings() {
  return apiRequest<{ data: Thing[] }>('/api/users/me/things', {
    headers: { Authorization: `Bearer ${token ?? ''}` },
  })
}
```

Never put fetch calls or `sessionStorage` access directly in a page when the
function belongs in the service layer.

## 3. Page

1. Create `frontend/src/pages/ThingPage.tsx` with a default export.
2. Implement explicit loading, error and empty states.
3. Use Tailwind classes consistent with existing pages (`rounded-2xl/3xl`,
   `border-slate-200`, `text-teal-700`, `bg-teal-700`).
4. Use icons from `lucide-react`; do not add icon libraries.
5. Keep UI copy in English, matching the current application.
6. Make interactive controls real `<button>`/`<Link>` elements and add
   `aria-label` when the visible label is only an icon.
7. Format money with `Intl.NumberFormat` using the expense currency, and label
   estimates as estimates (never imply a payment or a converted total).

## 4. Routing and navigation

- Register the page in `frontend/src/App.tsx`.
- Wrap authenticated pages in `<ProtectedRoute allowedRoles={[...]}>`.
- Add a link in `frontend/src/components/Navbar.tsx` only when the page is a
  primary destination; otherwise link from the related page.
- If a page is role-specific, verify `user?.role` branches in the UI.

## 5. Tests

Add tests under `frontend/tests/`:

- `api.test.ts` for URL, HTTP method and Authorization header,
- a Testing Library test for the page/component when behaviour is non-trivial
  (mock the service layer and `useAuth` with `vi.mock`).

Use `screen.getByRole` and accessible names, not implementation details.

## 6. Verify

```bash
cd frontend
npm run lint
npm test
npm run build
```

Then update `tasks.md` and mention the page in the PR description.
