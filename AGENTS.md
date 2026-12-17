# Slop War

## Direction

- Coding agents are not allowed to edit this file without permission.
- New instructions added here as 1 bullet in the relevant section. Write them as concise as possible, preferably 1 sentence instead of a paragraph.

## UI Direction

- Keep text at a minimum, no em-dashes, no "never" wording, use visual elements to convey meaning.
- Check apps/web/src/components for an existing component before building UI, and put new shared ones there.

## Code Direction

- Build things in a way that broken at compile time, not runtime.
- Always follow this conventional commits style: type(scope): description. No multi-line commit messages, no commas (multiple commits instead), no AI co-authored, we don't care which AI model/agent you used.
- Don't write comments that can be inferred from code. Only add a comment if it's a note to the future self about an unexpected complexity or a TODO.
- Don't commit tests. Unless very important, confirm with the user first. Prefer compile-time guarantees over run-time tests.