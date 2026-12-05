# Campus Food Preorder and Pickup

## Overview

Let a student reserve lunch between classes, see when it is ready and collect it at a named counter. Give the canteen control over both the portions it can sell and the orders it can hand out in each pickup window.

| User | Main job | Successful outcome |
| --- | --- | --- |
| Student | Choose items and a pickup window | Receives a confirmed total, time, counter and pickup code |
| Kitchen staff | Prepare orders for their assigned canteen | Sees the next window's workload and records each handoff once |
| Admin | Set menu prices, stock and window capacities | Can open lunch service with accurate availability |

## Goals

1. Let students reserve available food and a pickup time before reaching the counter.
2. Give kitchen staff a queue organized by pickup window and a reliable record of each handoff.
3. Give administrators separate controls for food stock and counter capacity.
4. Preserve accurate reservations during retries, cancellations and the lunch rush.

## Core User Flow

1. Admin publishes today's menu, available portions, counter and pickup windows.
2. Student signs in, selects portions and a window, reviews the total and submits.
3. Server confirms the order or identifies the item or window that needs changing.
4. Kitchen sees confirmed orders by window, starts preparation and marks orders ready.
5. Student presents the pickup code. Assigned staff verify it and mark the order collected.

## Features

### Student Ordering

- Browse today's menu, adjust quantities, review the INR total and select a pickup window.
- If the selected window fills up, keep the cart and offer another available time.

### Order Tracking and Cancellation

- Show the current status, counter, pickup window and code in My Orders.
- Allow cancellation while the order is confirmed. Return the reserved stock and pickup place together.

### Kitchen and Pickup

- Group orders by window, with the oldest order first inside each group.
- Staff start preparation, mark the order ready, verify its pickup code and record collection after counter payment.

### Administration

- Publish dated menus with prices and available portions.
- Configure pickup windows and their order limits. Prevent a capacity reduction below existing reservations.

## Scope

### In Scope

- One campus canteen, mobile web ordering and pay at pickup in INR.
- Student, assigned kitchen staff and admin roles.
- Stock reservation, pickup-slot booking, order history and recovery after a lost checkout response.

### Out of Scope

- Online payments and refunds, delivery, multi-canteen discovery and push notifications.
- Pilot policy decisions are tracked in the [progress tracker](progress-tracker.md).

## Success Criteria

1. Buying the last two portions prevents another student from buying those portions.
2. A full window can coexist with available food. The student can choose another window without rebuilding the cart.
3. A lost confirmation response can be recovered with the same checkout attempt.
4. Canceling before preparation restores the reserved portions and one pickup place exactly once.
5. A student can reopen My Orders on another signed-in device and recover the pickup details.
6. Staff can complete handoff only for a ready order in their assigned canteen.
7. Benchmark the design with 10,000 seeded accounts and 1,000 checkout attempts over five minutes. Record p95 latency and errors, and verify zero oversold portions, overbooked windows and duplicate orders.
