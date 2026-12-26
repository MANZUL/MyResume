# Design

Read this before any change to a screen. Colors live in `src/ui/colors.ts`, shared styles in
`src/ui/components.tsx`, icons in `src/ui/Icon.tsx`. `src/__tests__/design.test.ts` checks what a
test can check.

## Look

- **Idea.** A resume is a sheet of paper on a navy desk. The top of every screen is navy
  (`src/ui/Masthead.tsx`) and says where you are; the work is below it, on light. A whole page is
  always shown on navy.
- **Color.** Navy at the top, a light background (`bg`) with white cards below, blue (`accent`) for
  the main button of a screen and nothing else. Links and selected choices are navy; on navy they
  are white, and details are `onNavy`. Green, amber and red only report a result.
- **Type.** Text and fields 16. Details beside a title 14 (`styles.caption`), never smaller. Group
  headings 20, screen headings 28 to 34, both weight 700. Names in a list 17, weight 600.
  Sentence case; no tracked capitals.
- **Shape.** Cards 16, buttons 14, fields and chips 12, paper 3 to 4. The bar below a page has round
  top corners (`sheetStyle`). Only paper has a shadow (`paperShadow`). No card inside a card, no
  gradient, no emoji, no tilted pictures.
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
