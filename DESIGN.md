# Design

Read this before any change to a screen. Colors live in `src/ui/colors.ts`, shared styles in
`src/ui/components.tsx`, icons in `src/ui/Icon.tsx`. `src/__tests__/design.test.ts` checks what a
test can check.

## Look

- **Color.** About 60% light background (`bg`), 30% white and navy (`card`, `text`, `primary`),
  10% blue (`accent`). Blue is for the main button of a screen and nothing else. Links, selected
  choices and progress are navy. Green, amber and red only report a result.
- **Type.** Text and fields 16. Details beside a title 14 (`styles.caption`), never smaller. Group
  headings 18, screen headings 28 to 32. Weight 600 for headings, 700 only for the "Preview" link.
  Sentence case; no tracked capitals.
- **Shape.** Cards 16, fields 10, buttons and chips round. No card inside a card, no gradient, no
  shadow, no emoji, no tilted pictures.
- **Space.** 6 between a label and its field, 20 between fields, more between groups.

## Behavior

- One main action per screen, at the bottom where the thumb is.
- Every target is at least 44 high.
- Show few choices at a time: one panel of choices in Preview, settings grouped on one screen.
- Show how far a resume is and what comes next (`domain/check/completeness.ts`).
- A badge must tell people something. If every item has it, say it once.
- Two animations only (`src/ui/motion.tsx`): the score rolls when it changes, and the export
  button turns into a check when the file was saved. Both stop when the phone reduces motion.
- Every text comes from the catalogs, in five languages, and every screen works right to left.
