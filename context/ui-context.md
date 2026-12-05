# UI Context

## Theme

Use the reference's dark surfaces and semantic tokens. Define colors once in the global stylesheet and map them to Tailwind utilities.

| Token | Value | Use |
| --- | --- | --- |
| base / surface | #080809 / #18181C | Page and raised panels |
| primary / secondary text | #F0F0F4 / #C0C0CC | Item names and supporting details |
| brand | #00C8D4 | Selected slot, focus ring, primary button with dark text |
| success / warning / error | #34D399 / #FBBF24 / #FF4D4F | Pair color with explicit status text |

## Typography

Use Geist Sans with a system fallback for labels, menu items and prices. Use monospace for pickup codes. Emphasize the pickup time and counter on the ready screen so the student can read both while walking to the counter.

## Border Radius

Use rounded-xl for buttons and inputs, rounded-2xl for cards and rounded-3xl for dialogs.

## Ordering and Kitchen Screens

| Screen | Primary action | Information that must stay visible |
| --- | --- | --- |
| Menu | Add or adjust quantity | Canteen, date, item name, INR price, sold-out state and cart total |
| Cart and pickup | Place order | Quantities, available windows, total, pay-at-pickup label and counter |
| My Orders | Open current order | Ordered items, total, window, status and pickup code |
| Kitchen | Start, mark ready or verify collection | Window, order reference, portions and current state |
| Admin | Publish menu and slots | Service date, remaining stock and reserved versus total slot capacity |

## Component Library

Compose MenuItemCard, SlotPicker, CartSummary, OrderStatus and KitchenTicket from shadcn/ui controls. Keep domain actions inside the feature components. Give the same status the same wording on both student and staff screens.

## Layout Patterns

On phones use a single menu column with a sticky cart action and adequate bottom padding. On wide screens show the cart beside the menu. Group kitchen orders by window and sort oldest first within each window. Keep focus on the active order when polling refreshes the list.

## Icons

Use a plus or minus for quantity adjustments, a clock beside the pickup window and a check beside collection. Give icon-only controls accessible names such as “Add one masala dosa”. Pair order status icons with visible text.

## Interaction States and Accessibility

- Use a labeled quantity stepper and keyboard-operable slot choices. Give touch actions at least 44 × 44 CSS pixels. Show visible focus and announce order updates through a polite live region.
- While checkout is pending, show “Placing order…” and prevent a second submission. On timeout show “Check order status” and retain the checkout key.
- For a full window, keep the cart and focus the next available window choice. For a sold-out item, name the item and let the student remove it. For a price change, show the revised total for review.
- Distinguish loading, an empty menu and a failed request. Offer retry on a failed fetch. Show the kitchen's last refresh time when disconnected.
- A ready order prominently shows counter, window and code. Keep cancelled and collected orders in history. A stale kitchen action refreshes the order and displays its current state.

Check the order flow with keyboard navigation and at 360 px width. Include a long item name, a multi-item cart, a full window and an order becoming ready.
