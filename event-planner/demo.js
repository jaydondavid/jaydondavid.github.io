/* Portfolio demo for the Event Planner.
   1. Saves files the normal browser way (the planner asks Claude for downloads; outside Claude there is none).
   2. Opens on a fictional sample event the first time someone visits. Dates are set from today so it always looks current.
   AI and attachments stay off: they need Claude. */
(function () {
  var KEY = "event-planner-state";
  var TYPES = { xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", json: "application/json", png: "image/png", pdf: "application/pdf", csv: "text/csv", txt: "text/plain" };
  function save(o) {
    return new Promise(function (resolve, reject) {
      try {
        var name = String(o && o.filename || "download"), ext = name.split(".").pop().toLowerCase();
        var blob = o.data instanceof Blob ? o.data : new Blob([o.data], { type: TYPES[ext] || "application/octet-stream" });
        var url = URL.createObjectURL(blob), a = document.createElement("a");
        a.href = url; a.download = name; a.style.display = "none"; document.body.appendChild(a); a.click(); a.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 60000);
        resolve({ ok: true });
      } catch (e) { reject(e); }
    });
  }
  window.claude = { use: function (n) { return n === "downloads" ? Promise.resolve({ save: save }) : Promise.resolve(null); } };

  function d(off) { var t = new Date(); t.setDate(t.getDate() + off); return t.getFullYear() + "-" + String(t.getMonth() + 1).padStart(2, "0") + "-" + String(t.getDate()).padStart(2, "0"); }
  function iso(off, h) { var t = new Date(); t.setDate(t.getDate() + off); t.setHours(h, 0, 0, 0); return t.toISOString(); }
  var E = 21; // the event is three weeks out
  function sample() {
    var Q = function (id, section, text, answer, o) { o = o || {}; return { id: id, section: section, text: text, answer: answer || "", status: o.status || "open", source: o.source || "ai", createdIn: o.created || "m1", answeredIn: answer ? (o.answered || "m1") : "", topic: o.topic }; };
    var N = function (id, cat, text, m, o) { o = o || {}; var n = { id: id, category: cat, kind: "decision", meetingId: m || "m1", source: "ai", text: text }; if (o.superseded) n.superseded = true; return n; };
    var S = function (id, text, due, owner, done) { return { id: id, text: text, due: d(due), owner: owner || "", done: !!done }; };
    var I = function (id, task, why, owner, pri, site, status, due, ws, subs, m) { return { id: id, task: task, why: why, owner: owner, priority: pri, site: site, status: status, due: d(due), workstream: ws, meetingId: m || "m1", notes: "", subtasks: subs }; };
    var R = function (id, day, time, dur, item, owner, site, notes) { return { id: id, day: day, time: time, dur: dur, item: item, owner: owner, site: site, notes: notes || "" }; };
    return {
      v: 2,
      brief: { name: "Leadership Town Hall", type: "Town hall or broadcast", date: d(E), time: "2:00 to 3:00 PM", sites: ["HQ", "NTH"], headcount: "220 at the main office, 90 at the north office", budget: "Includes catering at both offices. Marcus Lee approves every quote.", known: "Main session at the main office, streamed live to the north office. Short reception at both offices after.", contacts: "", vendors: "" },
      contacts: [
        { id: "c1", name: "Priya Shah", org: "Client", role: "Comms lead", site: "HQ", reach: "" },
        { id: "c2", name: "Marcus Lee", org: "Client", role: "Executive office, approves budget", site: "HQ", reach: "" },
        { id: "c3", name: "Elena Park", org: "Client", role: "North office lead", site: "NTH", reach: "" },
        { id: "c4", name: "Jaydon David", org: "Workplace team", role: "Event lead", site: "HQ", reach: "" },
        { id: "c5", name: "Tom Becker", org: "Workplace team", role: "Onsite backup", site: "HQ", reach: "" },
        { id: "c6", name: "Production team", org: "AV vendor", role: "Vendor", site: "HQ", reach: "" },
        { id: "c7", name: "Catering partner", org: "Catering vendor", role: "Vendor", site: "All Offices", reach: "" },
        { id: "c8", name: "Security desk", org: "Building security", role: "Vendor", site: "HQ", reach: "" }
      ],
      contactsMoved: true,
      meetings: [
        { id: "m1", date: d(-9), label: "Kickoff" },
        { id: "m2", date: d(-2), label: "Follow-up 1", attendees: "Priya Shah, Marcus Lee, Elena Park, Jaydon David, Production team", startedAt: iso(-2, 10), endedAt: iso(-2, 11) }
      ],
      currentMeeting: "m2",
      workstreams: ["Catering", "AV/Production", "Rooms/Space", "Decor", "Comms", "Budget/Approvals", "Security/Badging", "Program", "Day-of Staffing"],
      questions: [
        Q("q1", "Goals and Format", "What are the two or three things leadership wants people to leave the town hall knowing, and who signs off on the final plan?", "Strategy update, team recognition, open Q&A. Marcus signs off."),
        Q("q2", "Goals and Format", "Who is presenting, and will anyone present from the north office or join remotely?", "The CEO and three leaders, all live from the main office."),
        Q("q3", "Goals and Format", "Will there be live Q&A, and how will people at the north office ask their questions?", "Yes. Questions come in through a moderated online form and the host reads them out."),
        Q("q4", "Run of Show", "Who owns the run of show, and when should it be locked?", "The production team drafts it. Marcus locks it one week before."),
        Q("q5", "Run of Show", "When do presenters arrive for the rehearsal and the tech check?", "Rehearsal the day before at 3 PM. Presenters arrive at 1 PM on the day."),
        Q("q6", "Headcount", "How does the headcount split between the two offices, and should we plan for remote viewers too?", "220 at the main office, 90 at the north office, about 150 remote viewers."),
        Q("q7", "Rooms and Space", "Which room hosts the main session, and how many does it seat theater style?", "The main training room, 180 seated. The café takes the overflow with 60 seats."),
        Q("q8", "Rooms and Space", "Which room at the north office hosts the viewing, and is it booked through teardown?", "The large conference room, 90 seats, booked all day."),
        Q("q9", "Rooms and Space", "When can vendors get into the rooms to set up, and when must they be cleared?", "From 2 PM the day before. Clear by 6 PM on the day."),
        Q("q10", "AV and Broadcast", "What does the production team cover: cameras, audio, confidence monitors and the stream?", "Two cameras, audio, one confidence monitor and the stream to the north office and remote viewers."),
        Q("q11", "AV and Broadcast", "Who receives the stream at the north office, and will they join the tech rehearsal?", "Elena's AV contact. Yes, they join the rehearsal."),
        Q("q12", "AV and Broadcast", "Should the session be recorded and captioned for people who cannot watch live?", "", { status: "skipped" }),
        Q("q13", "Catering", "What catering do we want after the session at each office?", "A light reception with coffee, pastries and fruit at both offices."),
        Q("q14", "Catering", "How do we collect dietary needs, and when are final counts due?", "Label every item, with vegan and gluten-free options. Counts are due one week before."),
        Q("q15", "Comms and Invites", "Who sends the invite and the reminders, and when?", "Priya. The invite goes out two weeks before and a reminder two days before."),
        Q("q16", "Security and Badging", "Do any guests or vendor crew need building access, and who sends the list?", "A production crew of six. Jaydon sends the list to the security desk one week before."),
        Q("q17", "Budget and Approvals", "Who approves vendor quotes, and by when?", "Marcus approves. Quotes are due three weeks before."),
        Q("q18", "Day-of Staffing", "Who is the onsite lead at each office, and who is the backup?", "Jaydon at the main office with Tom as backup. Elena at the north office."),
        Q("q19", "Contingency", "If the stream to the north office drops, what is the backup?", "The production team keeps a second stream link ready, and Elena shares it in the office chat."),
        Q("q20", "Follow-up questions", "The main room seats 180 and 220 are expected. Who directs the extra 40 to the café, and will the café get the stream and the Q&A form?", "The security desk directs overflow. The production team adds a screen and audio in the café.", { source: "ai-live", topic: "Rooms and Space", answered: "m2" }),
        Q("q21", "Follow-up questions", "The north office reception is in the same room as the viewing. Can catering set up quietly during the session, or should food go out at 3 PM?", "", { source: "ai-live", topic: "Catering", created: "m2" }),
        Q("q22", "Follow-up questions", "About 150 people will watch remotely. Has IT confirmed the stream platform can carry that many, and who sends them the link?", "", { source: "ai-live", topic: "AV and Broadcast", created: "m2" })
      ],
      notes: [
        N("n1", "Program", "The CEO and three leaders will present live from the main office."),
        N("n2", "AV/Production", "Live Q&A runs through a moderated online form, read out by the host."),
        N("n3", "Program", "The production team owns the run of show. Marcus locks it one week before the event."),
        N("n4", "Rooms/Space", "The main session is in the main training room, theater style, 180 seated."),
        N("n5", "Rooms/Space", "The café is the overflow space, with 60 seats."),
        N("n6", "Rooms/Space", "The north office watches in the large conference room, 90 seats."),
        N("n7", "Catering", "A light reception with coffee, pastries and fruit follows at both offices."),
        N("n8", "Catering", "All food is labeled, with vegan and gluten-free options."),
        N("n9", "Comms", "Priya sends the invite two weeks before and a reminder two days before."),
        N("n10", "Security/Badging", "Jaydon sends the crew access list to the security desk one week before."),
        N("n11", "Budget/Approvals", "Marcus approves all vendor quotes."),
        N("n12", "Day-of Staffing", "Jaydon leads at the main office with Tom as backup. Elena leads at the north office."),
        N("n15", "Budget/Approvals", "The budget is $10,000.", "m1", { superseded: true }),
        N("n13", "Rooms/Space", "The security desk directs overflow to the café once the main room is full.", "m2"),
        N("n14", "AV/Production", "The production team adds a screen and audio in the café.", "m2"),
        N("n16", "Budget/Approvals", "The budget is $12,000, including catering at both offices.", "m2")
      ],
      items: [
        I("i1", "Confirm goals, presenters and budget", "Gives every workstream the same audience, speakers and spending limit to plan against.", "Marcus Lee", "Urgent", "All Offices", "Done", -4, "Budget/Approvals",
          [S("s11", "Confirm the CEO and three leaders as presenters", -6, "Marcus Lee", true), S("s12", "Approve the $12,000 budget", -4, "Marcus Lee", true)]),
        I("i2", "Book and set up the main office rooms", "Locks the training room and the café overflow, with access to set up the day before.", "Jaydon David", "Urgent", "HQ", "In Progress", 19, "Rooms/Space",
          [S("s21", "Reserve the main training room and the café", -7, "Jaydon David", true), S("s22", "Walk the rooms with the production team", 3, "Production team"), S("s23", "Confirm setup access from 2 PM the day before", 5, "Jaydon David"), S("s24", "Mark 10 reserved seats for presenters", 20, "Tom Becker")]),
        I("i3", "Set up the north office viewing room", "Makes sure the north office can see, hear and ask questions.", "Elena Park", "Important", "NTH", "In Progress", 17, "Rooms/Space",
          [S("s31", "Book the large conference room for the day", -6, "Elena Park", true), S("s32", "Test the screen and audio with the stream", 16, "Elena Park"), S("s33", "Put up signs to the room and the reception", 20, "Elena Park")]),
        I("i4", "Deliver the stream and the Q&A form", "One stream and one question form for both offices, the café and remote viewers, with a backup ready.", "Production team", "Urgent", "All Offices", "Not Started", 14, "AV/Production",
          [S("s41", "Share the stream link with Priya for the invite", 5, "Production team"), S("s42", "Build and test the Q&A form", 12, "Production team"), S("s43", "Prepare a backup stream link", 14, "Production team"), S("s44", "Add a screen and audio in the café", 19, "Production team")]),
        I("i5", "Run the rehearsal and tech check", "Tests presenters, slides and the north office feed together before the day.", "Production team", "Important", "HQ", "Not Started", 20, "Program",
          [S("s51", "Block rehearsal time on presenter calendars", 4, "Priya Shah"), S("s52", "Collect final slides from presenters", 17, "Priya Shah"), S("s53", "Rehearse with the north office connected", 20, "Production team")]),
        I("i6", "Order the reception catering", "Coffee, pastries and fruit at both offices, labeled, with vegan and gluten-free options.", "Jaydon David", "Important", "All Offices", "Waiting On Others", 14, "Catering",
          [S("s61", "Get quotes for both offices", -1, "Jaydon David", true), S("s62", "Send final counts", 14, "Jaydon David"), S("s63", "Confirm allergen labels", 18, "Catering partner")]),
        I("i7", "Send the invite and reminders", "Tells everyone where to go, how to watch and how to ask questions.", "Priya Shah", "Urgent", "All Offices", "Not Started", 7, "Comms",
          [S("s71", "Send the invite with room and stream details", 7, "Priya Shah"), S("s72", "Send the reminder", 19, "Priya Shah")]),
        I("i8", "Submit the crew access list", "Gets the production crew into the building for setup and the event.", "Jaydon David", "Important", "HQ", "Not Started", 14, "Security/Badging",
          [S("s81", "Get crew names from the production team", 10, "Production team"), S("s82", "Send the list to the security desk", 14, "Jaydon David")]),
        Object.assign(I("i9", "Confirm the stream can carry 150 remote viewers", "The invite goes out in a week with the link in it.", "", "Urgent", "All Offices", "Not Started", -1, "AV/Production", [], "m2"), { isNew: true })
      ],
      risks: [
        { id: "r1", text: "The main room seats 180 and 220 are expected. The café overflow needs its own screen, audio and Q&A access.", severity: "high", owner: "Production team", status: "Open", mitigation: "The production team adds a screen and audio in the café.", meetingId: "m2", date: d(-2) },
        { id: "r2", text: "No one owns the check that the stream platform can carry about 150 remote viewers, and the invite goes out in a week.", severity: "high", owner: "", status: "Open", mitigation: "", meetingId: "m2", date: d(-2) },
        { id: "r3", text: "Reception food at the north office would be set up in the viewing room during the session.", severity: "medium", owner: "Elena Park", status: "Open", mitigation: "", meetingId: "m2", date: d(-2) },
        { id: "r4", text: "The budget was not approved.", severity: "medium", owner: "Marcus Lee", status: "Closed", mitigation: "Marcus approved $12,000.", meetingId: "m1", date: d(-9) }
      ],
      rooms: [
        { id: "rm1", site: "HQ", room: "Main training room", capacity: "180", expected: "180", catering: "Reception in the café after" },
        { id: "rm2", site: "HQ", room: "Café (overflow)", capacity: "60", expected: "40", catering: "Coffee, pastries, fruit" },
        { id: "rm3", site: "NTH", room: "Large conference room", capacity: "90", expected: "90", catering: "Coffee, pastries, fruit" }
      ],
      quotes: [
        { id: "qt1", vendor: "Production team", desc: "Cameras, audio, stream and Q&A form", site: "HQ", amount: "6400", status: "Approved", approver: "Marcus Lee", iwg: true, iwgPct: "10", abm: false, abmPct: "10" },
        { id: "qt2", vendor: "Catering partner", desc: "Reception for 220, main office", site: "HQ", amount: "2420", status: "Sent for approval", approver: "Marcus Lee", iwg: true, iwgPct: "10", abm: false, abmPct: "10" },
        { id: "qt3", vendor: "Catering partner", desc: "Reception for 90, north office", site: "NTH", amount: "990", status: "Quote received", approver: "", iwg: true, iwgPct: "10", abm: false, abmPct: "10" }
      ],
      budgetTarget: "12000",
      runOfShow: [
        R("ro1", "Setup day", "2:00 PM", "120", "Production team load-in and setup in the main training room", "Production team", "HQ", "Crew of six, on the access list."),
        R("ro2", "Setup day", "2:30 PM", "60", "Screen and audio set up in the café overflow", "Production team", "HQ"),
        R("ro3", "Setup day", "3:00 PM", "60", "Tech rehearsal with the north office connected", "Production team", "", "Presenters and Elena's AV contact join."),
        R("ro4", "Event day", "12:00 PM", "30", "Final tech check and stream test", "Production team", "HQ"),
        R("ro5", "Event day", "1:00 PM", "30", "Presenters arrive", "Jaydon David", "HQ", "Ten reserved seats marked for presenters."),
        R("ro6", "Event day", "1:30 PM", "30", "Doors open and seating", "Security desk", "HQ", "The security desk directs overflow to the café once 180 are seated."),
        R("ro7", "Event day", "1:30 PM", "30", "Doors open in the large conference room", "Elena Park", "NTH"),
        R("ro8", "Event day", "2:00 PM", "60", "Leadership Town Hall: strategy update, team recognition, live Q&A", "Production team", "HQ", "Streamed to the north office, the café and remote viewers."),
        R("ro9", "Event day", "3:00 PM", "45", "Reception with coffee, pastries and fruit", "Catering partner", "All Offices"),
        R("ro10", "Event day", "3:45 PM", "75", "Teardown and load-out", "Production team", "HQ", "Rooms clear by 6:00 PM."),
        R("ro11", "After the event", "", "", "Send the recording link and a thank-you note", "Priya Shah", "")
      ],
      recap: {
        subject: "Leadership Town Hall: recap and next steps",
        concise: "Hi all,\n\nThanks for joining today's follow-up. Here is where we landed.\n\nDecided\n- The budget is $12,000, including catering at both offices.\n- The security desk directs overflow to the café once the main room is full.\n- The production team adds a screen and audio in the café.\n\nNext steps\n- Production team: share the stream link with Priya for the invite.\n- Priya: send the invite with room and stream details.\n- Jaydon: send final catering counts and the crew access list.\n\nStill open\n- Can the stream carry about 150 remote viewers?\n- When should food go out at the north office?\n\nThe updated plan is attached.",
        detailed: ""
      },
      changes: [{ id: "ch1", text: "The budget is now $12,000, was $10,000.", meetingId: "m2", date: d(-2), source: "manual" }],
      flags: [], issues: [], files: [], closed: false, stepKey: "",
      wrap: { well: "", change: "", feedback: "", attendance: "", report: "" }
    };
  }
  window.__epSample = sample;
  try { if (!localStorage.getItem(KEY)) localStorage.setItem(KEY, JSON.stringify(sample())); } catch (e) {}
  window.__epReset = function () { try { localStorage.setItem(KEY, JSON.stringify(sample())); } catch (e) {} location.hash = ""; location.reload(); };
})();
