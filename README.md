# Jaydon David: AI tools for workplace and operations teams

Portfolio of Jaydon David, Multi-Site Workplace Manager. I build simple AI tools around how workplace, facilities, front desk and event teams already work. Live site: https://jaydondavid.github.io/

## What's here

- **Home page** (`index.html`): the hero, the tools, the problems teams run into with AI ("Most teams have AI. Few know where it fits."), how we'd work together (`#help`), my background, and how to reach me. Below the intro, a scroll-driven scene (`js/build-scene.js`) shows the team putting sticky notes on one big board. The notes group by job, and each group becomes a tool. To add a tool, add an entry to `TOOLS` at the top of that file and bump `?v=` on its script tag in `index.html`. It uses plain HTML, CSS 3D and the site's own screenshots, no libraries, and shows the finished frame for visitors who prefer reduced motion.
- **Stories** (`gemba-walk/story.html`, `floor-plan/story.html`): the problem, what I built, how the team uses it, and what changed, for each tool. Linked from each card as "Read the story".
- **SiteSweep demo** (`gemba-walk/`): a GEMBA walk tool for office operations. Pin issues on the floor plan, tick four required safety checks, and get a report with open issues by owner and average days to fix. Exports to Excel and PNG, or copies a summary for email.
- **Floor Studio demo** (`floor-plan/`): clean up a floor plan and mark it up for an event or a facilities project with tables, stanchion lines, zones, pins, symbols and measurements. Exports PDF and PNG files that reopen fully editable. AI clean-up runs inside Claude, so it is off in this public demo.

## Notes

- Everything is plain HTML, CSS and JavaScript. No build step and no tracking. Floor Studio loads Konva, pdf-lib, pdf.js and Font Awesome from the jsDelivr CDN.
- Each tool has a short film (`films/`), opened from the "Watch the film" button on the home page. The films show the real tools with sample data. The music is original, composed and synthesized for these films, and the narration is a synthesized voice (the open-source Kokoro model, Apache 2.0), so both are fully owned.
- The demos use a fictional office and sample data. Entries are saved only in the visitor's browser and never leave it.
- No client or company information is included.

Built with Claude. Hosted on GitHub Pages.
