# Development Workflow

## Approach

Read [AGENTS.md](../AGENTS.md), consult the current milestone and inspect the affected entry points. State the actor, action, expected result and one important failure case. Example: “A student reserving the last available window gets a confirmation. A competing checkout keeps its cart and receives SLOT_FULL.”

## Scoping Rules

1. Identify the actor, observable result and affected data before editing.
2. Trace one behavior through its existing UI, API contract, service and storage.
3. Keep writes that guarantee checkout correctness together. Verify both success and rollback.

## When To Split Work

Split independently verifiable changes. A kitchen filter can ship separately from checkout retries. A new payment provider changes the pilot scope and requires its own design. Keep a checkout's stock deduction, slot reservation and order creation in the same transaction.

## Handling Missing Requirements

Use reversible defaults for presentation details. Capture assumptions that affect money, inventory or permissions in the tracker. If a campus policy is essential to the current feature, identify the specific decision and continue independent work while it is resolved.

## Protected Foundation Components

Build canteen-specific behavior in feature components around shared shadcn/ui controls. Check installed types and package documentation before changing an integration. Keep vendor internals untouched and record a shared-component change when the feature requires one.

## Keeping Docs In Sync

Update the overview for scope, architecture for data rules, UI context for interaction changes and code standards for implementation conventions. Add a dated entry to the tracker with the observed outcome.

## Before Moving To The Next Unit

1. Exercise the feature through its normal entry point.
2. Test the relevant failure path, including a race or retry when reservations change.
3. Check the architecture invariants and update the owning context document.
4. Record commands, results and any skipped checks. Mark a milestone complete when its exit check passes.
