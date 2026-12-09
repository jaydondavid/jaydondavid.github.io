# Jaydon David: Workplace operations, built with AI

Personal portfolio of Jaydon David, Multi-Site Workplace Manager. Live site: https://jaydondavid.github.io/

## What's here

- **Home page** (`index.html`): background, how I build tools with AI, and how to reach me.
- **SiteSweep demo** (`gemba-walk/`): Walk the floor. Pin the issue. Send the report. A GEMBA walk tool for office operations. Pin issues on the floor plan, tick four required safety checks, and get a report with open issues by owner and average days to fix. Exports to Excel and PNG, or copies a summary for email.
- **Floor Studio demo** (`floor-plan/`): clean up a floor plan and mark it up for an event or a facilities project with tables, stanchion lines, zones, pins, symbols and measurements. Exports PDF and PNG files that reopen fully editable. AI clean-up runs inside Claude, so it is off in this public demo.

## Notes

- Everything is plain HTML, CSS and JavaScript. No build step and no tracking. Floor Studio loads Konva, pdf-lib, pdf.js and Font Awesome from the jsDelivr CDN.
- **Event Planner demo** (`event-planner/`): run an event planning call from one screen, with the questions, decisions, a task tracker, risks, run of show with a Day-of Mode, budget and quotes, and an Excel workbook and recap to send. Opens on a fictional sample event. AI runs inside Claude, so it is off in this public demo; downloads work.
- Each tool has a short film (`films/`), opened from the "Watch the film" button on the home page. The films show the real tools with sample data. The music is original, composed and synthesized for these films, and the narration is a synthesized voice (the open-source Kokoro model, Apache 2.0), so both are fully owned.
- The demos use a fictional office and sample data. Entries are saved only in the visitor's browser and never leave it.
- No client or company information is included.

Built with Claude. Hosted on GitHub Pages.
