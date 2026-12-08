# guide. — Design System

## 1. Visual direction (approved)

**Editorial Minimalism + Modern Travel App.** The interface is a calm personal field handbook: editorial typography, restrained photography, generous whitespace, readable content, subtle dividers, and one accent color. Aim for the clarity of a modern travel collection and a comfortable reading application, not a productivity workspace.

Do not replicate Notion, use a permanent sidebar/folder tree, build an admin dashboard, or copy another product's interface. Avoid gradients, glassmorphism, excessive shadows, decorative charts, dense grids of bordered panels, unnecessary badges, oversized promotional heroes, and elaborate animations. Minimalism means fewer distractions, not fewer useful controls.

Brand: `guide.` (lowercase, trailing period). Tagline: `Your personal field handbook.` Use a simple compass mark (Lucide Compass for MVP) with the wordmark. English UI by default, support English/Vietnamese note content. Light theme is the required P1 design; dark theme is not in scope.

## 2. Design tokens

Use semantic CSS variables in the Tailwind/shadcn theme instead of scattering literal colors across components.

| Token | Hex | Usage |
|---|---|---|
| Canvas | `#FAFAF9` | App background |
| Surface | `#FFFFFF` | Reading surfaces, header, dialogs |
| Primary text | `#18181B` | Main text, primary action |
| Secondary text | `#71717A` | Metadata, secondary text |
| Accent | `#35634F` | Active navigation, small accents, focus |
| Border | `#E5E5E5` | Subtle separators |
| Muted surface | `#F4F4F3` | Inputs, image placeholders |
| Accent surface | `#E9F0EB` | Selected/soft accent background |
| Error | `#B42318` | Validation and destructive action text |

Use white text on dark primary/accent buttons; validate actual color combinations for contrast. Use semantic status colors sparingly; never rely on color alone.

**Typography:** Geist Sans (`next/font` or compatible local package), with a system fallback that renders Vietnamese glyphs correctly. Test Vietnamese diacritics. Body 16px; reading text 17–18px, line height ~1.65–1.75; metadata 13–14px; page heading 32–40px desktop, 26–32px mobile; section headings 20–24px. Use regular and semibold weights; avoid tiny or overly light text. H1 is unique per page. Reading line length roughly 65–80 characters; use a max width of 720–760px.

**Spacing:** 4 / 8 / 12 / 16 / 24 / 32 / 48 / 64px. Page gutters 16px mobile, 24px tablet, 32px desktop. Max content width ~1200px, centered. Radius 8px controls, 12px cards/images, 16px dialogs if needed. Flat surfaces; subtle shadow only for floating elements.

## 3. Responsive layout

Design mobile-first. Reference viewports: 360px, 390px, 768px, 1024px, 1440px. Use CSS grid/flex and content-driven breakpoints; no device-specific hardcoded dimensions. At 360px there must be no horizontal page overflow.

Desktop: horizontal navbar, wordmark on left, primary navigation center or left, contextual/account actions right. Centered page content. No permanent left sidebar. Navigation sticks only if useful.

Mobile: compact header and bottom navigation with safe-area padding. Interactive targets at least 44 × 44 CSS px when practical. Content must not be hidden behind navigation. On reading/editor pages, simplify chrome or hide the bottom bar if it improves focus; preserve clear Back and Save actions. Keep forms easy to use with the on-screen keyboard.

P1 navigation should expose only working destinations (Explore and account access; contextual create/edit actions on relevant screens). Use a minimal mobile bar with Home/Explore and Profile/Account if it helps; do not invent empty tabs just to fill the bar. Full Explore / My Notes / Saved / Profile navigation, with search access, is introduced in P2. Do not render fake search or bookmark controls in the P1 production UI.

## 4. Screen specifications

### Explore / Home

- Small wordmark in the header; title such as `Your tours` or `Ready for your next tour?`, with one concise subtitle.
- Primary `New tour` action and responsive photo-led tour grid: 1 column mobile, 2 tablet, 3 desktop. A tour card has a 4:3 or 5:4 image, name, optional duration, stop/note counts, and a clear link. Use a quiet neutral placeholder when no cover exists. Avoid heavy card borders.
- Recent notes may appear in P1 only if labeled `Recently updated` and based on actual update times. Personal `Continue reading`/view history belongs to P2.
- Empty state: explain how to create the first tour; no fabricated records in production.

### Tour detail

- Breadcrumb/back link; optional compact panoramic cover (never required); title, description, duration and stop count.
- Vertical itinerary timeline with numbered stops in actual order, short descriptions, note counts, and links.
- Clear edit and add-stop actions; reorder via accessible up/down controls in P1. Existing stop selection and new stop creation must be distinct.
- Keep content and management actions separate. Removing a stop from an itinerary is not deleting it from the library.

### Stop detail

- Back link with tour context when valid; stop title, optional description and ordered note list. Show type as discreet text when useful.
- Add note, edit stop, and relevant deletion actions. Note rows may have title, short text excerpt and last updated date; no decorative thumbnail per note unless useful.
- Avoid nested folder navigation. Shared stops should make it clear when edits affect more than one tour.

### Note detail (reading experience)

- Back link, optional note type/context, title, last updated metadata, readable rich-text content and edit action.
- Narrow article width, clear headings, generous paragraph spacing, responsive images, readable lists and tables (tables may scroll locally on mobile).
- Do not add fake tabs, fake read times, offline indicators, or bookmarks. P2 introduces language switch/structured content and reading controls; P3 introduces offline status.
- Preserve user-authored English/Vietnamese content exactly. Notes can be text-only; no required hero image.

### Note editor

- A focused full-width mobile / centered desktop editing surface with title, optional type, rich-text body, Save and Cancel/Back.
- Compact labeled toolbar: headings, bold, italic, lists, link, table, checklist and image insertion as supported by P1. Toolbar can wrap or horizontally scroll on mobile without scrolling the whole page. Use accessible labels for icon buttons.
- Save explicitly in P1. Show pending state, validation, failure and successful save only after persistence. Warn before losing unsaved changes on supported navigation paths. Autosave is P2.
- Avoid multi-column editing panes or Notion-like block chrome.

### Login / account

- Centered, simple form; small brand and clear labels. Email/password with visible errors. No marketing layout or public signup. Account menu includes logout.

## 5. Reusable components and interaction

Use shadcn/ui primitives where useful; customize visual tokens and remove unnecessary chrome. Suggested components: AppHeader, MobileNav, PageHeader, Breadcrumb, TourCard, ItineraryTimeline, StopRow, NoteRow, NoteEditor, EmptyState, LoadingSkeleton, ConfirmDialog, FormError and ImagePlaceholder.

- One primary action per view. Secondary actions use text/outline or compact icon controls with accessible labels.
- Destructive actions require clear confirmation; explain what data will be affected. Prefer an overflow menu for rare operations.
- Loading skeletons match actual layout; errors offer retry or next steps. Empty states are concise and useful. No deceptive success states.
- Respect `prefers-reduced-motion`; restrained transitions (roughly 120–200ms), no essential animation.
- Visible focus, semantic landmarks, labeled inputs, appropriate heading levels, keyboard navigation, screen-reader friendly dialogs and contrast checks.
- Use owner-supplied, licensed, or self-created images. Do not scrape or hotlink arbitrary stock images. Use local neutral placeholders for UI fixtures, and private Storage for real uploads.

## 6. UI review gate (P1.2 and P1.6)

Inspect Explore, Tour Detail, Stop Detail, Note Detail, editor shell and login at mobile and desktop sizes. Check wrapping, long Vietnamese titles, empty states, scroll behavior, touch controls, image fallback, typography, and focus. Capture local screenshots if tooling supports it. Report actual checks and anything unverified. The user reviews the UI foundation before data integration proceeds.
