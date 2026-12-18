# Test summary (for the project report)

Run from the project root (Vitest):

```powershell
npm test -w server          # everything: 63 tests, about 45 seconds
npm run test:unit -w server # only the fast unit tests (under 1 second)
```

Last run: **3 test files, 63 tests, all passed.**

## Unit tests (36): pure logic, no database
| File | What it checks |
|---|---|
| `utils/pcCompatibility.test.ts` (28) | The five PC Builder rules: CPU socket = board socket, RAM type = board RAM type, board size supported by the case, GPU length <= case limit, PSU watts >= (CPU TDP + GPU TDP + 100) x 1.3. Covers matching and conflicting parts, exact limits (a PSU one watt short fails), missing parts not being errors, several conflicts at once, and filtering the parts shown in a slot. |
| `utils/pricing.test.ts` (8) | Cart subtotal, sale discount and total; delivery 100 BDT, free above 5000 BDT (exactly 5000 still pays), limit applied after discount, "amount needed for free delivery", empty cart. |

## API tests (27): the real Express app and database
`test/api.test.ts` makes its own seller, product and customers (names start with `zz-test-`) and deletes
them at the end, so the demo data is never changed. Set `TEST_DATABASE_URL` to run on a separate Neon branch.

| Area | Checked |
|---|---|
| Register / login (8) | account created and logged in; password stored as a bcrypt hash; duplicate e-mail 409; weak password and bad e-mail 400 with field errors; correct login; wrong password gives a generic 401; logout; blocked user's session and login refused |
| Role protection (5) | guests 401; customer 403 on seller/admin routes; seller 403 on admin routes; admin allowed on admin routes but not the cart; seller sees only their own products |
| Order and stock (6) | cart cannot exceed stock; cart total and delivery charge; cash-on-delivery order reduces stock and empties the cart; card payment stores only method, transaction ID, amount and status (no card data); other customers get 404 on someone else's order; the seller sees the order |
| Failed payment (3) | declined card (4000 0000 0000 0002) creates no order, keeps stock and keeps the cart; wrong wallet OTP refused; badly formatted card rejected before the gateway |
| Cancelling (5) | cancel puts stock back; second cancel is refused and does not restock again; cannot cancel after shipping; status moves only one step forward; another customer cannot cancel |

## Result
No application bugs were found by the new tests. One missing piece was found while writing them: the PC Builder rules did not exist in code yet, so
they were written in `utils/pcCompatibility.ts` (one commented file, as the project rules require) together with their tests.
