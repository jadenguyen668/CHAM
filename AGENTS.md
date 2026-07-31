# Project rules

- Use TypeScript strict mode.
- Do not introduce dependencies without explaining why.
- Keep shared client/server event types in `packages/shared`.
- Validate every payload received from clients.
- Do not trust client-provided room, force, timestamp, or identity data.
- Do not implement features outside the active phase.
- Keep modules small and focused.
- Do not place secrets in client code.
- Preserve mobile browser performance.
- Avoid unnecessary re-renders and allocations in the game loop.
- Add tests for every new server handler and important pure function.
- Run lint, typecheck, unit tests, and build before finishing.
- Report any failure honestly.
- Never claim completion when tests fail.
- Summarize changed files after each task.
- Provide manual verification steps after each phase.
