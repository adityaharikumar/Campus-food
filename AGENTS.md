# Campus Food Preorder and Pickup

Repository guide for contributors working on the campus ordering application within the testing project.

## Application Building Context

1. [Project overview](context/project-overview.md) defines the pilot, users and acceptance criteria.
2. [Architecture](context/architecture-context.md) defines ownership, data boundaries and transaction rules.
3. [UI context](context/ui-context.md) defines screens, components and recovery states.
4. [Code standards](context/code-standards.md) defines contracts and verification expectations.
5. [AI workflow](context/ai-workflow-rules.md) defines how to scope and deliver a change.
6. [Progress tracker](context/progress-tracker.md) identifies the current phase and next verifiable task.

## Framework and Version Checks

Check the package manifest, lockfile, installed types and version-matched guides before using an unfamiliar API. Pay particular attention to Tailwind configuration and MongoDB transaction support. The frontend uses Vite and React. The backend uses Express.

## Implementation Rules

Follow a change from its user action to the API and persisted result. For checkout, preserve all three guarantees together: sufficient stock, available pickup capacity and one order per checkout attempt. For kitchen actions, check the staff member's canteen assignment on the server.

## Keeping Context Current

After a meaningful change, update the tracker with evidence. When a change alters a documented contract, update the owning context file in the same change. Keep roadmap items clearly marked as planned.
