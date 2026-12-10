# Dev Tools UI Checklist

Every new or modified tool in Dev Tools must pass this checklist before merging.

## 1. Layout & Shared Shell
- [ ] Uses `<app-tool-shell>` for title, one-line summary, toolbar options, guide drawer, and related tools footer.
- [ ] Uses `<app-editor-panel>` for text/code input and output panels (Paste, Upload, Clear, Load Sample, Format, Copy, Download, Share, Send to).
- [ ] Toolbars and `.opt-group` wrappers wrap cleanly (`flex-wrap: wrap`, no horizontal scrollbar or clipped buttons) at `360px`, `768px`, `1280px`, and `1920px`.
- [ ] Panels set `min-width: 0`, stack vertically on narrow viewports (`<= 860px`), and keep long scroll regions inside panels rather than overflowing the document body.

## 2. Design Tokens & Theme Parity
- [ ] Uses only CSS custom properties (`--dt-*`) from `src/_tokens.scss` (passes `npm run lint:styles`).
- [ ] Zero font sizes below `12px`.
- [ ] Visual hierarchy uses only Primary (main CTA), Secondary, and Ghost buttons plus tinted option pills/segmented controls.
- [ ] Works cleanly in both Light (`html:not(.dark-theme)`) and Dark (`html.dark-theme`) modes with WCAG AA contrast (`>= 4.5:1` normal text, `>= 3:1` UI components).

## 3. Usability & States
- [ ] Includes a `Load Sample` action, helpful placeholders, clear inline errors (line/column where applicable), and empty/loading states.
- [ ] Spellcheck, autocorrect, and Grammarly suppression active on inputs; word-boundary wrapping (`word-break: normal`) preserved.
- [ ] Non-applicable mode options are hidden or disabled; numeric inputs enforce valid bounds.
- [ ] Preserves user drafts cleanly with Auto-save enabled.

## 4. Accessibility & Performance
- [ ] Every icon-only button, input, textarea, and select has an accessible label (`aria-label` or associated `<label>`).
- [ ] Visible `:focus-visible` outlines, keyboard navigation, and `prefers-reduced-motion` support verified.
- [ ] Mobile (`<= 760px`) interactive touch targets meet `>= 40px`.
- [ ] Lazy-loaded route, `ChangeDetectionStrategy.OnPush` where signal-driven, and Web Workers or debouncing/guards (`> 60k` chars) for heavy workloads.
- [ ] Passes `npm run ui:check`, `npx ng test --watch=false`, and `npx ng build`.
