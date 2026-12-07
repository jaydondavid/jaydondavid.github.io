/* Event Planner app. The page shell only loads this file and app.css, so every event copy can be updated by replacing these two files. */
(function(){
  document.body.insertAdjacentHTML("afterbegin","<div class=\"shell\"><aside class=\"rail\" aria-label=\"Event\"><div class=\"evcard\"><span class=\"evmark\" id=\"evMark\" aria-hidden=\"true\">EP</span><span class=\"evtxt\"><b id=\"railName\">Event Planner</b><small id=\"railSub\"></small></span></div><nav class=\"tabs\" id=\"tabs\" aria-label=\"Sections\"></nav><div class=\"railfill\"></div></aside><div class=\"content\"><div class=\"topbar\"><div class=\"crumbs\" id=\"crumbs\"></div><div class=\"railclaude\" id=\"railClaude\"></div><div class=\"status\"><span class=\"dot\" id=\"saveDot\"></span><span id=\"saveTxt\">Loading</span></div><div class=\"navtools\" role=\"search\"><input type=\"search\" id=\"q\" placeholder=\"Search tasks, people, decisions\" aria-label=\"Search this event\"></div></div><header class=\"top\" id=\"hero\"><div class=\"wrap\"><div class=\"mast\"><div class=\"ev\"><div class=\"over\" id=\"evOver\"></div><h1 id=\"evName\">Event Planner</h1><small id=\"evSub\"></small></div><div class=\"medals\" id=\"evStats\"></div></div><div id=\"evTimeline\"></div><div id=\"evCall\"></div></div></header><div class=\"busybar\"></div><main id=\"main\" tabindex=\"-1\"><div class=\"wrap\" id=\"app\"><div class=\"loading\">Loading your saved event</div></div></main></div></div><dialog id=\"dlg\"></dialog><div id=\"pill\" aria-hidden=\"true\"><div class=\"orb\"></div><span id=\"pillTxt\">Claude Opus is working</span></div><div id=\"toast\" role=\"status\" aria-live=\"polite\"><span id=\"toastMsg\"></span><button id=\"toastUndo\" type=\"button\">Undo</button></div>");
  ["https://cdnjs.cloudflare.com/ajax/libs/exceljs/4.4.0/exceljs.min.js", "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js"].forEach(function(u){ var sc=document.createElement("script"); sc.src=u; sc.async=false; document.head.appendChild(sc); });
})();
"use strict";
const SITES=["HQ","NTH","STH","EST","All Offices"];
const SITE_NAMES={HQ:"Main office",NTH:"North office",STH:"South office",EST:"East office","All Offices":"All Offices"};
const STATUSES=["Not Started","In Progress","Waiting On Others","Done"];
const PRIORITIES=["Urgent","Important","Medium","Low"];
const DEFAULT_WS=["Catering","AV/Production","Rooms/Space","Decor","Comms","Budget/Approvals","Security/Badging"];
const EVENT_TYPES=["Town hall or broadcast","Celebration or party","Awards or summit","Engagement event","Executive visit","Other"];
const KINDS={action:"Action item",decision:"Decision",question:"Open question",info:"General info",unsorted:"Not sorted yet"};
const MODEL="claude-opus-5-5";
const FU="Follow-up questions";
const NOCAT="No category";
const TABS=[["brief","Event Brief"],["contacts","Contacts"],["meeting","Meeting"],["action-items","Tracker"],["decisions","Decisions & Risks"],["run-of-show","Run of Show"],["budget","Budget"],["export","Recap & Export"],["wrapup","Wrap-Up"]];
const THINK={"ai-update":["Reading the answers and notes","Checking for gaps and risks","Drafting action items","Preparing follow-up questions"],"build-questions":["Reading the event brief","Planning the flow of the call","Writing the questions"],"recap":["Gathering decisions and action items","Writing the concise version","Writing the detailed version"],"transcript":["Reading the transcript","Comparing it with your notes","Pulling out what was missed"],"ros":["Reading the answers","Laying out the event day"],"changes":["Reading what changed","Matching it to the tracker","Updating action items"],"group":["Reading every task","Finding tasks that belong together","Building the checklists"],"cleanup":["Reading decisions and changes","Checking each task against them","Tidying tasks and decisions"],"wrap":["Reading the issues log and risks","Comparing the plan with what happened","Writing the wrap-up"],"lessons":["Reading how this event went","Finding what will apply next time","Writing the lessons"],"riskcheck":["Reading the plan, tracker and budget","Comparing with past events","Checking owners and lead times","Closing what is resolved"]};
const THINK_TITLE={"ai-update":"Claude Opus is reviewing","build-questions":"Claude Opus is building your questions","recap":"Claude Opus is drafting the recap","transcript":"Claude Opus is checking the transcript","ros":"Claude Opus is drafting the run of show","changes":"Claude Opus is updating the tracker","group":"Claude Opus is grouping the tasks","cleanup":"Claude Opus is cleaning up","wrap":"Claude Opus is drafting the wrap-up","lessons":"Claude Opus is drawing out the lessons","riskcheck":"Claude Opus is checking for risks"};

const IC=d=>`<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${d}</svg>`;
/* Icons are drawn as inline SVG (Ionicons, MIT). Every name used must be in SFI. */
const SFI={"task_alt":["<path d=\"M448 256c0-106-86-192-192-192S64 150 64 256s86 192 192 192 192-86 192-192Z\" fill=\"none\" stroke=\"currentColor\" stroke-miterlimit=\"10\" stroke-width=\"32\"/><path d=\"M352 176 217.6 336 160 272\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>","<path d=\"M256 48C141.31 48 48 141.31 48 256s93.31 208 208 208 208-93.31 208-208S370.69 48 256 48m108.25 138.29-134.4 160a16 16 0 0 1-12 5.71h-.27a16 16 0 0 1-11.89-5.3l-57.6-64a16 16 0 1 1 23.78-21.4l45.29 50.32 122.59-145.91a16 16 0 0 1 24.5 20.58\"/>"],"description":["<path d=\"M416 221.25V416a48 48 0 0 1-48 48H144a48 48 0 0 1-48-48V96a48 48 0 0 1 48-48h98.75a32 32 0 0 1 22.62 9.37l141.26 141.26a32 32 0 0 1 9.37 22.62Z\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M256 56v120a32 32 0 0 0 32 32h120M176 288h160M176 368h160\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>","<path d=\"M428 224H288a48 48 0 0 1-48-48V36a4 4 0 0 0-4-4h-92a64 64 0 0 0-64 64v320a64 64 0 0 0 64 64h224a64 64 0 0 0 64-64V228a4 4 0 0 0-4-4m-92 160H176a16 16 0 0 1 0-32h160a16 16 0 0 1 0 32m0-80H176a16 16 0 0 1 0-32h160a16 16 0 0 1 0 32\"/><path d=\"M419.22 188.59 275.41 44.78a2 2 0 0 0-3.41 1.41V176a16 16 0 0 0 16 16h129.81a2 2 0 0 0 1.41-3.41\"/>"],"group":["<path d=\"M402 168c-2.93 40.67-33.1 72-66 72s-63.12-31.32-66-72c-3-42.31 26.37-72 66-72s69 30.46 66 72\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M336 304c-65.17 0-127.84 32.37-143.54 95.41-2.08 8.34 3.15 16.59 11.72 16.59h263.65c8.57 0 13.77-8.25 11.72-16.59C463.85 335.36 401.18 304 336 304Z\" fill=\"none\" stroke=\"currentColor\" stroke-miterlimit=\"10\" stroke-width=\"32\"/><path d=\"M200 185.94c-2.34 32.48-26.72 58.06-53 58.06s-50.7-25.57-53-58.06C91.61 152.15 115.34 128 147 128s55.39 24.77 53 57.94\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M206 306c-18.05-8.27-37.93-11.45-59-11.45-52 0-102.1 25.85-114.65 76.2-1.65 6.66 2.53 13.25 9.37 13.25H154\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-miterlimit=\"10\" stroke-width=\"32\"/>","<path d=\"M336 256c-20.56 0-40.44-9.18-56-25.84-15.13-16.25-24.37-37.92-26-61-1.74-24.62 5.77-47.26 21.14-63.76S312 80 336 80c23.83 0 45.38 9.06 60.7 25.52 15.47 16.62 23 39.22 21.26 63.63-1.67 23.11-10.9 44.77-26 61C376.44 246.82 356.57 256 336 256M467.83 432H204.18a27.71 27.71 0 0 1-22-10.67 30.22 30.22 0 0 1-5.26-25.79c8.42-33.81 29.28-61.85 60.32-81.08C264.79 297.4 299.86 288 336 288c36.85 0 71 9 98.71 26.05 31.11 19.13 52 47.33 60.38 81.55a30.27 30.27 0 0 1-5.32 25.78A27.68 27.68 0 0 1 467.83 432M147 260c-35.19 0-66.13-32.72-69-72.93-1.42-20.6 5-39.65 18-53.62 12.86-13.83 31-21.45 51-21.45s38 7.66 50.93 21.57c13.1 14.08 19.5 33.09 18 53.52-2.87 40.2-33.8 72.91-68.93 72.91M212.66 291.45c-17.59-8.6-40.42-12.9-65.65-12.9-29.46 0-58.07 7.68-80.57 21.62-25.51 15.83-42.67 38.88-49.6 66.71a27.39 27.39 0 0 0 4.79 23.36A25.32 25.32 0 0 0 41.72 400h111a8 8 0 0 0 7.87-6.57c.11-.63.25-1.26.41-1.88 8.48-34.06 28.35-62.84 57.71-83.82a8 8 0 0 0-.63-13.39c-1.57-.92-3.37-1.89-5.42-2.89\"/>"],"forum":["<path d=\"M431 320.6c-1-3.6 1.2-8.6 3.3-12.2a34 34 0 0 1 2.1-3.1A162 162 0 0 0 464 215c.3-92.2-77.5-167-173.7-167-83.9 0-153.9 57.1-170.3 132.9a160.7 160.7 0 0 0-3.7 34.2c0 92.3 74.8 169.1 171 169.1 15.3 0 35.9-4.6 47.2-7.7s22.5-7.2 25.4-8.3a26.4 26.4 0 0 1 9.3-1.7 26 26 0 0 1 10.1 2l56.7 20.1a13.5 13.5 0 0 0 3.9 1 8 8 0 0 0 8-8 13 13 0 0 0-.5-2.7Z\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-miterlimit=\"10\" stroke-width=\"32\"/><path d=\"M66.46 232a146.23 146.23 0 0 0 6.39 152.67c2.31 3.49 3.61 6.19 3.21 8s-11.93 61.87-11.93 61.87a8 8 0 0 0 2.71 7.68A8.17 8.17 0 0 0 72 464a7.3 7.3 0 0 0 2.91-.6l56.21-22a15.7 15.7 0 0 1 12 .2c18.94 7.38 39.88 12 60.83 12A159.2 159.2 0 0 0 284 432.11\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-miterlimit=\"10\" stroke-width=\"32\"/>","<path d=\"M60.44 389.17c0 .07 0 .2-.08.38.03-.12.05-.25.08-.38M439.9 405.6a26.8 26.8 0 0 1-9.59-2l-56.78-20.13-.42-.17a9.9 9.9 0 0 0-3.91-.76 10.3 10.3 0 0 0-3.62.66c-1.38.52-13.81 5.19-26.85 8.77-7.07 1.94-31.68 8.27-51.43 8.27-50.48 0-97.68-19.4-132.89-54.63A183.38 183.38 0 0 1 100.3 215.1a176 176 0 0 1 4.06-37.58c8.79-40.62 32.07-77.57 65.55-104A194.76 194.76 0 0 1 290.3 32c52.21 0 100.86 20 137 56.18 34.16 34.27 52.88 79.33 52.73 126.87a177.86 177.86 0 0 1-30.3 99.15l-.19.28-.74 1c-.17.23-.34.45-.5.68l-.15.27a22 22 0 0 0-1.08 2.09l15.74 55.94a26.4 26.4 0 0 1 1.12 7.11 24 24 0 0 1-24.03 24.03\"/><path d=\"M299.87 425.39a15.74 15.74 0 0 0-10.29-8.1c-5.78-1.53-12.52-1.27-17.67-1.65a201.78 201.78 0 0 1-128.82-58.75A199.2 199.2 0 0 1 86.4 244.16C85 234.42 85 232 85 232a16 16 0 0 0-28-10.58s-7.88 8.58-11.6 17.19a162.09 162.09 0 0 0 11 150.06C59 393 59 395 58.42 399.5c-2.73 14.11-7.51 39-10 51.91a24 24 0 0 0 8 22.92l.46.39A24.34 24.34 0 0 0 72 480a23.4 23.4 0 0 0 9-1.79l53.51-20.65a8.05 8.05 0 0 1 5.72 0c21.07 7.84 43 12 63.78 12a176 176 0 0 0 74.91-16.66c5.46-2.56 14-5.34 19-11.12a15 15 0 0 0 1.95-16.39\"/>"],"view_kanban":["<rect width=\"384\" height=\"256\" x=\"64\" y=\"176\" rx=\"28.87\" ry=\"28.87\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M144 80h224M112 128h288\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-miterlimit=\"10\" stroke-width=\"32\"/>","<path d=\"M368 96H144a16 16 0 0 1 0-32h224a16 16 0 0 1 0 32M400 144H112a16 16 0 0 1 0-32h288a16 16 0 0 1 0 32M419.13 448H92.87A44.92 44.92 0 0 1 48 403.13V204.87A44.92 44.92 0 0 1 92.87 160h326.26A44.92 44.92 0 0 1 464 204.87v198.26A44.92 44.92 0 0 1 419.13 448\"/>"],"balance":["<path d=\"M80 464V68.14a8 8 0 0 1 4-6.9C91.81 56.66 112.92 48 160 48c64 0 145 48 192 48a199.5 199.5 0 0 0 77.23-15.77 2 2 0 0 1 2.77 1.85v219.36a4 4 0 0 1-2.39 3.65C421.37 308.7 392.33 320 352 320c-48 0-128-32-192-32s-80 16-80 16\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-miterlimit=\"10\" stroke-width=\"32\"/>","<path d=\"M80 480a16 16 0 0 1-16-16V68.13a24 24 0 0 1 11.9-20.72C88 40.38 112.38 32 160 32c37.21 0 78.83 14.71 115.55 27.68C305.12 70.13 333.05 80 352 80a183.8 183.8 0 0 0 71-14.5 18 18 0 0 1 25 16.58v219.36a20 20 0 0 1-12 18.31c-8.71 3.81-40.51 16.25-84 16.25-24.14 0-54.38-7.14-86.39-14.71C229.63 312.79 192.43 304 160 304c-36.87 0-55.74 5.58-64 9.11V464a16 16 0 0 1-16 16\"/>"],"payments":["<rect width=\"416\" height=\"288\" x=\"48\" y=\"144\" rx=\"48\" ry=\"48\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M411.36 144v-30A50 50 0 0 0 352 64.9L88.64 109.85A50 50 0 0 0 48 159v49\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M368 320a32 32 0 1 1 32-32 32 32 0 0 1-32 32\"/>","<path d=\"M95.5 104h320a88 88 0 0 1 11.18.71 66 66 0 0 0-77.51-55.56L86 94.08h-.3a66 66 0 0 0-41.07 26.13A87.57 87.57 0 0 1 95.5 104M415.5 128h-320a64.07 64.07 0 0 0-64 64v192a64.07 64.07 0 0 0 64 64h320a64.07 64.07 0 0 0 64-64V192a64.07 64.07 0 0 0-64-64M368 320a32 32 0 1 1 32-32 32 32 0 0 1-32 32\"/><path d=\"M32 259.5V160c0-21.67 12-58 53.65-65.87C121 87.5 156 87.5 156 87.5s23 16 4 16-18.5 24.5 0 24.5 0 23.5 0 23.5L85.5 236Z\"/>"],"schedule":["<path d=\"M256 64C150 64 64 150 64 256s86 192 192 192 192-86 192-192S362 64 256 64Z\" fill=\"none\" stroke=\"currentColor\" stroke-miterlimit=\"10\" stroke-width=\"32\"/><path d=\"M256 128v144h96\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>","<path d=\"M256 48C141.13 48 48 141.13 48 256s93.13 208 208 208 208-93.13 208-208S370.87 48 256 48m96 240h-96a16 16 0 0 1-16-16V128a16 16 0 0 1 32 0v128h80a16 16 0 0 1 0 32\"/>"],"download":["<path d=\"M336 176h40a40 40 0 0 1 40 40v208a40 40 0 0 1-40 40H136a40 40 0 0 1-40-40V216a40 40 0 0 1 40-40h40\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"m176 272 80 80 80-80M256 48v288\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>","<path d=\"M376 160H272v153.37l52.69-52.68a16 16 0 0 1 22.62 22.62l-80 80a16 16 0 0 1-22.62 0l-80-80a16 16 0 0 1 22.62-22.62L240 313.37V160H136a56.06 56.06 0 0 0-56 56v208a56.06 56.06 0 0 0 56 56h240a56.06 56.06 0 0 0 56-56V216a56.06 56.06 0 0 0-56-56M272 48a16 16 0 0 0-32 0v112h32Z\"/>"],"event":["<rect width=\"416\" height=\"384\" x=\"48\" y=\"80\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\" rx=\"48\"/><circle cx=\"296\" cy=\"232\" r=\"24\"/><circle cx=\"376\" cy=\"232\" r=\"24\"/><circle cx=\"296\" cy=\"312\" r=\"24\"/><circle cx=\"376\" cy=\"312\" r=\"24\"/><circle cx=\"136\" cy=\"312\" r=\"24\"/><circle cx=\"216\" cy=\"312\" r=\"24\"/><circle cx=\"136\" cy=\"392\" r=\"24\"/><circle cx=\"216\" cy=\"392\" r=\"24\"/><circle cx=\"296\" cy=\"392\" r=\"24\"/><path fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\" d=\"M128 48v32M384 48v32\"/><path fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\" d=\"M464 160H48\"/>",""],"map":["<path d=\"M313.27 124.64 198.73 51.36a32 32 0 0 0-29.28.35L56.51 127.49A16 16 0 0 0 48 141.63v295.8a16 16 0 0 0 23.49 14.14l97.82-63.79a32 32 0 0 1 29.5-.24l111.86 73a32 32 0 0 0 29.27-.11l115.43-75.94a16 16 0 0 0 8.63-14.2V74.57a16 16 0 0 0-23.49-14.14l-98 63.86a32 32 0 0 1-29.24.35M328 128v336M184 48v336\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"open_in_full":["<path d=\"M432 320v112H320M421.8 421.77 304 304M80 192V80h112M90.2 90.23 208 208M320 80h112v112M421.77 90.2 304 208M192 432H80V320M90.23 421.8 208 304\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"draw":["<path d=\"M364.13 125.25 87 403l-23 45 44.99-23 277.76-277.13zM420.69 68.69l-22.62 22.62 22.62 22.63 22.62-22.63a16 16 0 0 0 0-22.62h0a16 16 0 0 0-22.62 0\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"undo":["<path d=\"M240 424v-96c116.4 0 159.39 33.76 208 96 0-119.23-39.57-240-208-240V88L64 256Z\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"picture_as_pdf":["<path d=\"M416 221.25V416a48 48 0 0 1-48 48H144a48 48 0 0 1-48-48V96a48 48 0 0 1 48-48h98.75a32 32 0 0 1 22.62 9.37l141.26 141.26a32 32 0 0 1 9.37 22.62Z\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M256 56v120a32 32 0 0 0 32 32h120\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"ink_eraser":["<path d=\"M135.19 390.14a28.8 28.8 0 0 0 21.68 9.86h246.26A29 29 0 0 0 432 371.13V140.87A29 29 0 0 0 403.13 112H156.87a28.84 28.84 0 0 0-21.67 9.84L46.33 256l88.86 134.11Z\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M336.67 192.33 206.66 322.34M336.67 322.34 206.66 192.33M336.67 192.33 206.66 322.34M336.67 322.34 206.66 192.33\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"image":["<rect width=\"416\" height=\"352\" x=\"48\" y=\"80\" rx=\"48\" ry=\"48\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><circle cx=\"336\" cy=\"176\" r=\"32\" fill=\"none\" stroke=\"currentColor\" stroke-miterlimit=\"10\" stroke-width=\"32\"/><path d=\"m304 335.79-90.66-90.49a32 32 0 0 0-43.87-1.3L48 352M224 432l123.34-123.34a32 32 0 0 1 43.11-2L464 368\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"drive_file_move":["<path d=\"M64 192v-72a40 40 0 0 1 40-40h75.89a40 40 0 0 1 22.19 6.72l27.84 18.56a40 40 0 0 0 22.19 6.72H408a40 40 0 0 1 40 40v40\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M479.9 226.55 463.68 392a40 40 0 0 1-39.93 40H88.25a40 40 0 0 1-39.93-40L32.1 226.55A32 32 0 0 1 64 192h384.1a32 32 0 0 1 31.8 34.55\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"delete":["<path d=\"m112 112 20 320c.95 18.49 14.4 32 32 32h184c17.67 0 30.87-13.51 32-32l20-320\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M80 112h352\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-miterlimit=\"10\" stroke-width=\"32\"/><path d=\"M192 112V72h0a23.93 23.93 0 0 1 24-24h80a23.93 23.93 0 0 1 24 24h0v40M256 176v224M184 176l8 224M328 176l-8 224\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"close":["<path d=\"M368 368 144 144M368 144 144 368\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"add":["<path d=\"M256 112v288M400 256H112\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"remove":["<path d=\"M400 256H112\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"arrow_right_alt":["<path d=\"m268 112 144 144-144 144M392 256H100\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"48px\"/>",""],"horizontal_rule":["<path d=\"M400 256H112\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"crop_square":["<path d=\"M416 448H96a32.09 32.09 0 0 1-32-32V96a32.09 32.09 0 0 1 32-32h320a32.09 32.09 0 0 1 32 32v320a32.09 32.09 0 0 1-32 32\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"circle":["<circle cx=\"256\" cy=\"256\" r=\"192\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"ink_highlighter":["<path d=\"M452.37 59.63a40.49 40.49 0 0 0-57.26 0L184 294.74c23.08 4.7 46.12 27.29 49.26 49.26l219.11-227.11a40.49 40.49 0 0 0 0-57.26M138 336c-29.88 0-54 24.5-54 54.86 0 23.95-20.88 36.57-36 36.57C64.56 449.74 92.82 464 120 464c39.78 0 72-32.73 72-73.14 0-30.36-24.12-54.86-54-54.86\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"32\"/>",""],"chevron_left":["<path d=\"M328 112 184 256l144 144\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"48px\"/>",""],"chevron_right":["<path d=\"m184 112 144 144-144 144\" fill=\"none\" stroke=\"currentColor\" stroke-linecap=\"round\" stroke-linejoin=\"round\" stroke-width=\"48px\"/>",""],"vertical_split":["<rect x=\"64\" y=\"96\" width=\"384\" height=\"320\" rx=\"56\" fill=\"none\" stroke=\"currentColor\" stroke-linejoin=\"round\" stroke-width=\"32\"/><path d=\"M288 96v320\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"32\"/>",""]};
const SFV=d=>`<svg viewBox="0 0 512 512" focusable="false">${d}</svg>`;
const MS=n=>SFI[n]?`<span class="ms-i sfi${SFI[n][1]?" dual":""}" aria-hidden="true">${SFV(SFI[n][0])}${SFI[n][1]?SFV(SFI[n][1]):""}</span>`:`<span class="ms-i" aria-hidden="true">${n}</span>`;
const ICON={"brief":MS("description"),"contacts":MS("group"),"meeting":MS("forum"),"action-items":MS("view_kanban"),"decisions":MS("balance"),"budget":MS("payments"),"run-of-show":MS("schedule"),"export":MS("download"),"wrapup":MS("task_alt"),"cal":MS("event")};
const CATCOLORS=["#b0603a","#3f6fa8","#3e8a6b","#a0527f","#7b62b3","#9a7228","#56708a","#2f8f9d","#a8483e","#6f8f3a"];
const catColor=c=>{ const i=allWorkstreams().indexOf(c); return i<0?"#7d8494":CATCOLORS[i%CATCOLORS.length]; };
const initials=n=>{ const w=String(n||"").replace(/\(.*?\)/g,"").trim().split(/\s+/).filter(Boolean); return ((w[0]||"?")[0]+(w.length>1?w[1][0]:(w[0]||"")[1]||"")).toUpperCase(); };
const PAL=["#1f6b57","#3f6fa8","#6d55a8","#a4562f","#2f8f9d","#8a5a9e","#8a6a1f","#56708a","#a8483e","#3e7f60"];
const pcol=n=>{ let h=0; for(const ch of String(n))h=(h*31+ch.charCodeAt(0))>>>0; return PAL[h%PAL.length]; };
const who=n=>`<span class="who"><i aria-hidden="true" style="background:${pcol(n)}">${esc(initials(n))}</i>${esc(n)}</span>`;
const nobody=`<span class="who none"><i aria-hidden="true"></i>No owner</span>`;
function readiness(){ const m={}; liveItems().forEach(i=>{ const c=i.workstream||NOCAT, sb=subs(i), r=m[c]=m[c]||{total:0,done:0,over:0}; if(sb.length){ r.total+=sb.length; r.done+=i.status==="Done"?sb.length:sb.filter(x=>x.done).length; } else { r.total++; if(i.status==="Done")r.done++; } if(isOverdue(i))r.over++; }); return m; }
const $=s=>document.querySelector(s);
const esc=s=>String(s==null?"":s).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const uid=()=>Math.random().toString(36).slice(2,9);
const todayISO=()=>{const d=new Date();return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0")};
const fmtDate=iso=>{if(!iso)return"";const p=iso.split("-");if(p.length<3)return iso;return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-US",{month:"short",day:"numeric",year:"numeric"})};
/* on-screen dates drop the year when it matches the event's year (or this year); the workbook and notes keep the full date */
const fmtD=iso=>{if(!iso)return"";const p=iso.split("-");if(p.length<3)return iso;const y=(state&&state.brief&&state.brief.date||todayISO()).slice(0,4);return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-US",p[0]===y?{month:"short",day:"numeric"}:{month:"short",day:"numeric",year:"numeric"})};
const prettyModel=m=>{const x=String(m||"").match(/^claude-([a-z]+)-(\d+)-(\d+)/i);return x?"Claude "+x[1][0].toUpperCase()+x[1].slice(1)+" "+x[2]+"."+x[3]:String(m||"")};
const daysBetween=(a,b)=>Math.round((new Date(b+"T00:00")-new Date(a+"T00:00"))/864e5);
const plural=(n,w)=>n+" "+w+(n===1?"":"s");

function blank(){
  const m={id:uid(),date:todayISO(),label:"Kickoff"};
  return {v:2,brief:{name:"",type:EVENT_TYPES[0],date:"",time:"",sites:[],headcount:"",contacts:"",vendors:"",budget:"",known:""},
    questions:[],notes:[],items:[],flags:[],risks:[],quotes:[],issues:[],files:[],wrap:{well:"",change:"",feedback:"",attendance:"",report:""},closed:false,budgetTarget:"",feePct:"10",meetings:[m],currentMeeting:m.id,stepKey:"",recap:{subject:"",concise:"",detailed:""},
    workstreams:DEFAULT_WS.slice(),contacts:[],runOfShow:[],changes:[]};
}
let state=blank(), loaded=false, db=null, sample=null, downloads=null, assets=null, storage="none";
let oldOpen=false, changeDraft=""; const orig=new Map();
let tab="brief", busy="", aiErr="", briefErr="", modelUsed="", lastReview="", filt={site:"",owner:"",ws:"",over:false}, transcript="";
const pending=new Set();

/* ---------- capabilities and persistence ---------- */
const use=n=>{try{return (window.claude&&window.claude.use)?window.claude.use(n).catch(()=>null):Promise.resolve(null)}catch(e){return Promise.resolve(null)}};
function setStatus(txt,cls){$("#saveTxt").textContent=txt;$("#saveDot").className="dot"+(cls?" "+cls:"")}
let saveTimer=null,saving=false,dirty=false;
function touch(){ if(!loaded)return; dirty=true; setStatus("Saving","busy"); clearTimeout(saveTimer); saveTimer=setTimeout(flush,700); }
const sessionId=uid(); let conflict=null, restorePoints=[];
async function flush(){
  if(saving||!dirty)return;
  if(conflict){ setStatus("Paused: this event changed in another window","bad"); return; }
  saving=true; dirty=false; let ok=true;
  state.rev=(state.rev||0)+1; state.savedBy=sessionId;
  const body=JSON.parse(JSON.stringify(state));
  try{
    if(db){ await db.doc("event/state").set(body); } else { localStorage.setItem("event-planner-state",JSON.stringify(body)); }
    setStatus(db?"Saved":"Saved on this browser only",db?"":"busy");
  }catch(e){ ok=false; dirty=true; setStatus("Not saved. Keep this tab open and edit again to retry.","bad"); }
  saving=false; if(ok&&dirty){ saveTimer=setTimeout(flush,700); }
}
function adopt(d){ if(d&&d.brief&&Array.isArray(d.meetings)&&d.meetings.length){ d=JSON.parse(JSON.stringify(d)); /* saved data arrives read-only; work on a copy */ const b=blank(); state=Object.assign(b,d); state.brief=Object.assign(blank().brief,d.brief); ["questions","notes","items","flags","risks","quotes","issues","files","contacts","runOfShow","workstreams","changes"].forEach(k=>{ if(!Array.isArray(state[k]))state[k]=b[k]; });
  state.items.forEach(i=>{ if(i.proposed){ delete i.proposed; i.isNew=true; } }); /* Claude's items now go straight to the tracker */
  delete state.rooms; /* headcount by room was retired */
  if(d.feePct===undefined){ const on=state.quotes.filter(q=>q.iwg!==false), tally={}; on.forEach(q=>{ const k=String(q.iwgPct||"10"); tally[k]=(tally[k]||0)+1; }); state.feePct=Object.keys(tally).sort((a,b)=>tally[b]-tally[a])[0]||"10";
    state.quotes.forEach(q=>{ if(q.feeMode)return; if(q.iwg===false)q.feeMode="none"; else if(String(q.iwgPct||"10")!==state.feePct)q.feeMode="custom"; }); } /* the per-quote fee switch became one event rate */ state.wrap=Object.assign({well:"",change:"",feedback:"",attendance:"",report:""},state.wrap||{});
  state.flags.forEach(f=>{ if(f&&f.text&&!state.risks.some(r=>r.text===f.text))state.risks.push({id:f.id||uid(),text:f.text,severity:f.severity==="high"?"high":"medium",owner:"",status:"Open",mitigation:"",meetingId:state.currentMeeting,date:todayISO()}); }); state.flags=[]; /* flags became a lasting risk log */
  if(!state.contacts.length&&!state.contactsMoved){ const split=t=>String(t||"").split(/[,\n;]+/).map(x=>x.trim()).filter(Boolean);
    split(state.brief.contacts).forEach(n=>state.contacts.push({id:uid(),name:n,org:"",role:"",site:"",reach:""}));
    split(state.brief.vendors).forEach(n=>state.contacts.push({id:uid(),name:n,org:"",role:"Vendor",site:"",reach:""}));
    if(state.contacts.length){ state.contactsMoved=true; state.brief.contacts=""; state.brief.vendors=""; } } } }
async function boot(){
  route();
  const timer=setTimeout(()=>{ if(!loaded){ loaded=true; storage="local"; tryLocal(); setStatus("Saved data could not be reached. Changes stay on this browser.","bad"); render(); } },10000);
  use("sample").then(s=>{sample=s; if(loaded)render();});
  use("downloads").then(d=>{downloads=d; if(loaded)render();});
  use("assets").then(a=>{assets=a; if(loaded)render();});
  const d=await use("db");
  if(loaded)return;
  if(d){
    try{ const snap=await d.doc("event/state").get(); if(loaded)return; db=d; storage="db"; if(snap.exists)adopt(snap.data()); setStatus("Saved"); }
    catch(e){ if(loaded)return; storage="local"; tryLocal(); setStatus("Saved data could not be reached. Changes stay on this browser.","bad"); }
  } else { storage="local"; tryLocal(); setStatus("Saved on this browser only","busy"); }
  clearTimeout(timer); loaded=true;
  if(state.questions.length&&!location.hash) tab="meeting";
  render();
  if(db){ watchRemote(); dailyBackup(); loadPlaybook(); }
}
async function loadPlaybook(){ /* what earlier events taught; copied into each event from the master playbook */
  try{ const ms=await db.doc("playbook/main").get(); if(ms.exists){ const d=ms.data(); isMaster=true; playbook={text:String(d.text||""),updatedAt:String(d.updatedAt||"")}; render(); return; } }catch(e){}
  try{ const sn=await db.doc("event/playbook").get(); if(sn.exists){ const d=sn.data(); playbook={text:String(d.text||""),updatedAt:String(d.updatedAt||"")}; if(tab==="wrapup"||tab==="brief")render(); } }catch(e){}
}
function watchRemote(){ /* another window saving this event must not be silently overwritten */
  try{ const ref=db.doc("event/state"); if(!ref.onSnapshot)return;
    ref.onSnapshot(snap=>{ if(!snap||!snap.exists)return; const d=snap.data(); if(d&&d.savedBy&&d.savedBy!==sessionId&&(d.rev||0)>(state.rev||0)){ conflict=JSON.parse(JSON.stringify(d)); setStatus("Paused: this event changed in another window","bad"); render(); } },()=>{}); }catch(e){}
}
async function dailyBackup(){ /* one restore point per day, taken from the state as it was when the day's first session opened */
  try{ const has=state.questions.length||state.items.length||state.notes.length; const col=db.collection("backups"), id=todayISO(), ref=db.doc("backups/"+id);
    if(has){ const cur=await ref.get(); if(!cur.exists)await ref.set({savedAt:new Date().toISOString(),name:state.brief.name||"",state:JSON.parse(JSON.stringify(state))}); }
    const all=await col.get(); let ids=all.docs.map(x=>x.id).sort().reverse();
    for(const old of ids.slice(10)){ try{ await db.doc("backups/"+old).delete(); }catch(e){} }
    restorePoints=ids.slice(0,10); if(tab==="export")render();
  }catch(e){}
}
function tryLocal(){ try{ const s=localStorage.getItem("event-planner-state"); if(s)adopt(JSON.parse(s)); }catch(e){} }
function route(){ const h=(location.hash||"").replace("#",""); if(TABS.some(t=>t[0]===h))tab=h; }
window.addEventListener("hashchange",()=>{route();render();window.scrollTo(0,0);if(!document.querySelector("dialog[open]"))$("#main").focus({preventScroll:true});const a=$("#app");a.classList.remove("enter");void a.offsetWidth;a.classList.add("enter");setTimeout(()=>a.classList.remove("enter"),500);});

/* ---------- toast and undo ---------- */
let toastTimer=null, undoFn=null;
function toast(msg,undo,label){ $("#toastMsg").textContent=msg; undoFn=undo||null; $("#toastUndo").textContent=label||"Undo"; $("#toastUndo").style.display=undo?"":"none"; $("#toast").classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>{$("#toast").classList.remove("show");undoFn=null;},undo?9000:6000); }
$("#toastUndo").addEventListener("click",()=>{ if(undoFn){ const f=undoFn; undoFn=null; $("#toast").classList.remove("show"); f(); } });
function withUndo(msg,fn){ const snap=JSON.stringify(state); fn(); touch(); render(); toast(msg,()=>{ state=JSON.parse(snap); touch(); render(); }); }

/* ---------- helpers on state ---------- */
const curMeeting=()=>state.meetings.find(m=>m.id===state.currentMeeting)||state.meetings[state.meetings.length-1];
const meetingIdx=id=>state.meetings.findIndex(m=>m.id===id);
const meetingName=id=>{const m=state.meetings.find(x=>x.id===id);return m?m.label+", "+fmtDate(m.date):""};
const liveItems=()=>state.items.filter(i=>!i.proposed);
const openSubs=i=>(i.subtasks||[]).filter(x=>!x.done);
const nextDue=i=>{ const d=openSubs(i).map(x=>x.due).filter(Boolean).sort()[0]; return d&&(!i.due||d<i.due)?d:(i.due||d||""); };
const isOverdue=i=>{ if(i.status==="Done")return false; const t=todayISO(); return !!((i.due&&i.due<t)||openSubs(i).some(x=>x.due&&x.due<t)); };
const noOwner=i=>i.status==="Done"?0:((i.owner?0:1)+openSubs(i).filter(x=>!x.owner).length);
const expanded=new Set();
const openRisks=()=>state.risks.filter(r=>r.status!=="Closed").sort((a,b)=>(a.severity==="high"?0:1)-(b.severity==="high"?0:1));
function addRisk(f,src){ const t=f&&typeof f==="object"?f.text:f; if(!t)return 0; const n=String(t).toLowerCase().replace(/[^a-z0-9]+/g," ").trim(); if(state.risks.some(r=>r.text.toLowerCase().replace(/[^a-z0-9]+/g," ").trim()===n))return 0; state.risks.push({id:uid(),text:String(t),severity:f&&f.severity==="high"?"high":"medium",owner:(f&&f.owner)?String(f.owner):"",status:"Open",mitigation:(f&&f.mitigation)?String(f.mitigation):"",meetingId:state.currentMeeting,date:todayISO(),source:src||""}); return 1; }
const eventDate=()=>state.brief.date||"";
const afterEvent=i=>{ const e=eventDate(); if(!e||i.status==="Done")return false; return (i.due&&i.due>e)||openSubs(i).some(x=>x.due&&x.due>e); };
function ownerSteps(items){ const m={}; const put=(o,x)=>{ (m[o]=m[o]||[]).push(x); };
  items.forEach(i=>{ if(i.status==="Done")return; const sb=subs(i); if(sb.length){ sb.filter(x=>!x.done).forEach(x=>{ const os=ownersOf(x.owner||i.owner); (os.length?os:[""]).forEach(o=>put(o,{text:x.text,parent:i.task,due:x.due,site:i.site,key:i.id+":"+x.id,sub:true})); }); } else { const os=ownersOf(i.owner); (os.length?os:[""]).forEach(o=>put(o,{text:i.task,parent:"",due:i.due,site:i.site,key:i.id,sub:false})); } });
  Object.values(m).forEach(a=>a.sort((x,y)=>(x.due||"9999").localeCompare(y.due||"9999"))); return m; }
function clearTags(){ state.items.forEach(i=>{ delete i.isNew; delete i.updated; }); }
const ans=q=>(q.answer||"").trim()!=="";
function allWorkstreams(){ const s=new Set(state.workstreams); state.items.forEach(i=>i.workstream&&s.add(i.workstream)); return [...s]; }
const ownersOf=o=>String(o||"").split(/\s*(?:,|&|\/|\band\b)\s*/i).map(x=>x.trim()).filter(Boolean);
function people(){ const s=new Set(); state.contacts.forEach(c=>c.name&&s.add(c.name)); if(s.size)return [...s].sort(); /* owners are picked from Contacts, so a typo never becomes a suggestion */ state.items.forEach(i=>{ ownersOf(i.owner).forEach(o=>s.add(o)); (i.subtasks||[]).forEach(x=>ownersOf(x.owner).forEach(o=>s.add(o))); }); return [...s].sort(); }
const num=v=>{ const n=parseFloat(String(v==null?"":v).replace(/[^0-9.\-]/g,"")); return isFinite(n)?n:0; };
const usd=n=>n.toLocaleString("en-US",{style:"currency",currency:"USD"});
const usd0=n=>n.toLocaleString("en-US",{style:"currency",currency:"USD",maximumFractionDigits:0});
const feeOf=q=>q.feeMode==="none"?0:q.feeMode==="custom"?num(q.iwgPct):num(state.feePct); /* one service fee for the event; a quote can opt out or use its own rate */
function quoteCalc(q){ const amt=num(q.amount), abm=0, iwg=amt*feeOf(q)/100; return {amt,abm,iwg,total:amt+abm+iwg}; }
function budgetTotals(){ const live=state.quotes.filter(q=>q.status!=="Declined"); const t=live.reduce((a,q)=>{ const c=quoteCalc(q); return {amt:a.amt+c.amt,abm:a.abm+c.abm,iwg:a.iwg+c.iwg,total:a.total+c.total}; },{amt:0,abm:0,iwg:0,total:0}); t.approved=live.filter(q=>q.status==="Approved").reduce((a,q)=>a+quoteCalc(q).total,0); return t; }
const ROSDAYS=["Setup day","Event day","After the event"];
const sortRos=()=>state.runOfShow.sort((x,y)=>(ROSDAYS.indexOf(x.day||"Event day")-ROSDAYS.indexOf(y.day||"Event day"))||(tmin(x.time)-tmin(y.time))); /* lines always read in day and time order */
const rowMenu=(label,items)=>`<details class="menu rmenu"><summary class="btn small ghost" aria-label="${esc(label)}" title="More options">&#8943;</summary><div class="menu-pop" popover="manual">${items.filter(Boolean).join("")}</div></details>`;
const mBtn=(attrs,text,on)=>`<button type="button" ${attrs}${on===undefined?"":` aria-checked="${on?"true":"false"}"`}>${text}</button>`;
const mHead=t=>`<div class="mhead">${esc(t)}</div>`;
const tmin=t=>{ const m=String(t||"").match(/(\d{1,2})(?::(\d{2}))?\s*(am|pm)?/i); if(!m)return 9999; let h=+m[1]; const ap=(m[3]||"").toLowerCase(); if(ap==="pm"&&h<12)h+=12; if(ap==="am"&&h===12)h=0; return h*60+(+m[2]||0); };
const isoDate=v=>/^\d{4}-\d{2}-\d{2}$/.test(String(v||""))?String(v):"";
const pendingApprovals=()=>state.notes.filter(n=>n.kind==="decision"&&!n.superseded&&n.approval==="Waiting on approval").map(n=>({what:n.text,who:n.approver||"",kind:"Decision",by:isoDate(n.needBy)})).concat(state.quotes.filter(q=>q.status==="Sent for approval").map(q=>({what:(q.vendor||"Vendor")+(q.desc?", "+q.desc:"")+", "+usd(quoteCalc(q).total),who:q.approver||"",kind:"Quote",by:isoDate(q.needBy)}))).map(x=>Object.assign(x,{late:!!x.by&&x.by<todayISO()})).sort((a,b)=>(b.late-a.late)||((a.by||"9999")<(b.by||"9999")?-1:(a.by||"9999")>(b.by||"9999")?1:0));
const lateApprovals=()=>pendingApprovals().filter(x=>x.late);
const byChip=x=>x.late?`<span class="chip crit">Late, was needed ${fmtD(x.by)}</span>`:x.by?`<span class="chip">Needed by ${fmtD(x.by)}</span>`:`<span class="chip warn">No date</span>`;
const PB_MAX=14000;
let playbook={text:"",updatedAt:""};
const folds=new Set(); /* folded lists the user opened */
let bkOpen=false, isMaster=false;
let searchQ="", dayOf=false, dayPick="Event day", daySite="", fileErr="", stepSince=Date.now();
const defNeed=()=>{ const t=todayISO(), e=isoDate(eventDate()), d=e?addDays(e,-14):addDays(t,7); return d>t?d:t; }; /* approvals always get a needed-by date so they can turn late */
const addDays=(iso,n)=>{ const p=iso.split("-"), d=new Date(+p[0],+p[1]-1,+p[2]+n); return d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0"); };
const mmss=sec=>{ sec=Math.max(0,Math.floor(sec)); return Math.floor(sec/60)+":"+String(sec%60).padStart(2,"0"); };
const fmtSize=b=>b>1048576?(b/1048576).toFixed(1)+" MB":Math.max(1,Math.round(b/1024))+" KB";
function steps(){
  const m=curMeeting(), mi=meetingIdx(m.id);
  if(mi<=0){
    const mine=state.questions.filter(q=>!q.createdIn||q.createdIn===m.id), names=[];
    mine.forEach(q=>{const s=q.section||"General"; if(!names.includes(s))names.push(s);});
    const i=names.indexOf(FU); if(i>-1){names.splice(i,1);names.push(FU);}
    return names.map(n=>({key:"s:"+n,title:n,type:"q",qs:mine.filter(q=>(q.section||"General")===n)}));
  }
  const earlier=id=>meetingIdx(id)<mi;
  return [{key:"changes",title:"Changes Since Last Call",type:"changes",qs:[]},{key:"items",title:"Open Action Items",type:"items",qs:[]},
    {key:"carry",title:"Still Unanswered",type:"q",qs:state.questions.filter(q=>q.status!=="skipped"&&earlier(q.createdIn)&&(!ans(q)||q.answeredIn===m.id))},
    {key:"fresh",title:"New for This Call",type:"q",qs:state.questions.filter(q=>q.createdIn===m.id)}];
}
function stepIndex(st){ const i=st.findIndex(s=>s.key===state.stepKey); return i<0?0:i; }

/* ---------- render ---------- */
const TASKNAME={"ai-update":"Section review","build-questions":"Build questions","recap":"Recap","transcript":"Transcript check","ros":"Run of Show","changes":"Log changes","group":"Grouping","cleanup":"Clean up","wrap":"Wrap-up report","lessons":"Lessons"};
function ringSVG(pct){ const c=2*Math.PI*26, d=pct?Math.max(2.4,c*pct/100):0; return `<svg class="ring" width="60" height="60" viewBox="0 0 64 64" aria-hidden="true"><circle cx="32" cy="32" r="26" class="rt"/><circle cx="32" cy="32" r="26" class="rv" stroke-dasharray="${d.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 32 32)"/></svg>`; }
function milestones(){
  const e=eventDate(), t=todayISO(); if(!e||e<=t)return "";
  const span=daysBetween(t,e); if(span<2)return "";
  const g={}; liveItems().forEach(i=>{ if(i.status==="Done"||!i.due||i.due<=t||i.due>=e)return; (g[i.due]=g[i.due]||[]).push(i); });
  let ds=Object.keys(g).sort();
  if(ds.length>7)ds=ds.slice().sort((a,b)=>g[b].length-g[a].length||a.localeCompare(b)).slice(0,7).sort();
  const short=s=>s.length>24?s.slice(0,23).replace(/\s+\S*$/,"")+"…":s;
  let lastUp=-100, lastDown=0;
  const marks=ds.map(d=>{ const pct=daysBetween(t,d)/span*100, list=g[d];
    const roomUp=Math.min(pct-lastUp,100-pct), roomDown=pct-lastDown;
    const pos=pct<14?"up":pct>84?"down":roomUp>roomDown?"up":"down", room=pos==="up"?roomUp:roomDown;
    if(pos==="up")lastUp=pct; else lastDown=pct;
    const shift=pct<6?"0":pct>94?"-100%":"-50%", al=pct<6?"left":pct>94?"right":"center";
    const label=room<11?"":list.length===1?short(list[0].task):list.length+" tasks due";
    return `<div class="ms ${pos}" style="left:${pct.toFixed(1)}%" title="${esc(list.map(i=>i.task).join("\n"))}"><span class="msdot"></span>${room<7?"":`<span class="mslab" style="transform:translateX(${shift});text-align:${al}"><b>${fmtD(d)}</b>${esc(label)}</span>`}</div>`; }).join("");
  return `<div class="tl" tabindex="0" role="region" aria-label="Timeline to event day"><p class="sr-only">Timeline from today to the event. ${ds.map(d=>fmtD(d)+": "+g[d].map(i=>i.task).join(", ")).join(". ")}</p><div class="tlin" aria-hidden="true"><span class="tlline"></span><div class="ms down today" style="left:0"><span class="msdot"></span><span class="mslab" style="text-align:left"><b>Today</b>${fmtD(t)}</span></div>${marks}<div class="ms up event" style="left:100%"><span class="msdot"></span><span class="mslab" style="transform:translateX(-100%);text-align:right"><b>${fmtD(e)}</b>Event day</span></div></div></div>`;
}
function callBand(){
  const m=curMeeting(), st=steps(), si=stepIndex(st), allQ=st.flatMap(s=>s.qs).filter(q=>q.status!=="skipped"), done=allQ.filter(ans).length;
  return `${plans().length?`<div class="addatt fponly"><button class="btn small fpcall" data-act="fp-open" data-id="${lastPlanId()}">${MS("map")}Floor Plan${plans().length>1?"s":""}</button></div>`:""}
    ${st.length?`<div class="secs" role="group" aria-label="Sections">${st.map((s,i)=>{ const live=s.qs.filter(q=>q.status!=="skipped"), d=live.filter(ans).length, pc=s.type==="q"?(live.length?Math.round(d/live.length*100):(i<si?100:0)):(i<si?100:0);
        return `<button data-act="step" data-to="${i}" ${i===si?'aria-current="step"':""}><span class="sbar"><i data-bar="${i}" style="width:${pc}%"></i></span><span class="slab"><span>${esc(s.title)}</span>${s.type==="q"?`<span data-cnt="${i}">${d}/${live.length}</span>`:""}</span></button>`; }).join("")}</div>`:""}
    ${allQ.length?`<div class="progline"><span id="progTxt">${done} of ${allQ.length} answered</span><div class="progress" role="progressbar" aria-valuemin="0" aria-valuemax="${allQ.length}" aria-valuenow="${done}" aria-label="Questions answered"><i id="progBar" style="width:${Math.round(done/allQ.length*100)}%"></i></div></div>`:""}`;
}
function renderHeader(){
  const b=state.brief, m=curMeeting(), name=b.name||"New Event";
  document.body.dataset.tab=tab;
  $("#evName").textContent=name;
  $("#evOver").innerHTML=tab==="meeting"?`<span class="pill">${esc(m.label)} · ${esc(fmtD(m.date))}</span>`:`<span class="pill">${esc(b.name?b.type:"Event planner")}</span>`;
  let sub=[]; if(b.date){ const p=b.date.split("-"); sub.push(new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-US",{weekday:"short",month:"short",day:"numeric",year:"numeric"})+(b.time?", "+b.time:"")); }
  if(b.sites.length)sub.push(b.sites.map(x=>SITE_NAMES[x]&&SITE_NAMES[x]!==x?x+" "+SITE_NAMES[x]:x).join(", "));
  $("#evSub").textContent=sub.join("  ·  ")||"Fill in the event brief to start";
  const r=Object.values(readiness()).reduce((a,x)=>({total:a.total+x.total,done:a.done+x.done}),{total:0,done:0}), pct=r.total?Math.round(r.done/r.total*100):0;
  const d=b.date?daysBetween(todayISO(),b.date):null;
  let med=""; if(d!==null){ med+=`<div class="medal"><b>${Math.abs(d)}</b><span>${d>0?(d===1?"day to go":"days to go"):d===0?"event day":"days ago"}</span></div>`; }
  if(r.total)med+=`<div class="medal ringm">${ringSVG(pct)}<div><b>${r.done}<i>/${r.total}</i></b><span>steps done · ${pct}% ready</span></div></div>`;
  $("#evStats").innerHTML=med;
  $("#evTimeline").innerHTML=tab==="action-items"?milestones():"";
  $("#evCall").innerHTML=tab==="meeting"?callBand():"";
  const late=liveItems().filter(isOverdue).length, att=openRisks().filter(x=>x.severity==="high").length+lateApprovals().length;
  $("#tabs").innerHTML=TABS.map(t=>{ let n=""; if(t[0]==="action-items"&&late)n=`<span class="n crit">${late}<span class="sr-only"> overdue</span></span>`; else if(t[0]==="decisions"&&att)n=`<span class="n crit">${att}<span class="sr-only"> need attention</span></span>`;
    return `<a href="#${t[0]}" ${tab===t[0]?'aria-current="page"':""}>${ICON[t[0]]||""}<span class="lbl">${t[1]}</span>${n}</a>`; }).join("");
  $("#evMark").textContent=initials(name);
  $("#railName").textContent=name;
  $("#railSub").textContent=d!==null?fmtD(b.date)+(d>0?" · "+plural(d,"day")+" to go":d===0?" · today":""):"No date yet";
  $("#crumbs").innerHTML=`<span>${esc(name)}</span><span aria-hidden="true">/</span><b>${esc((TABS.find(x=>x[0]===tab)||["",""])[1])}</b>`;
  const lm=state.lastModel;
  $("#railClaude").style.display=sample?"":"none";
  $("#railClaude").innerHTML=`<b><span class="dot ${busy?"busy":""}"${sample?"":" style=\"background:#a1a1a6;box-shadow:none\""}></span>${esc(prettyModel(MODEL))}</b><small>${busy?esc(THINK_TITLE[busy]||"Working"):lm?"Last run: "+esc(TASKNAME[lm.task]||"review")+(lm.at?", "+esc(new Date(lm.at).toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"})):""):(sample?"Ready when you are":"Off in this demo")}</small>`;
}
function updateProgress(){
  const st=steps(), allQ=st.flatMap(s=>s.qs).filter(q=>q.status!=="skipped"), done=allQ.filter(ans).length;
  const t=document.getElementById("progTxt"), bar=document.getElementById("progBar");
  if(t)t.textContent=done+" of "+allQ.length+" answered"; if(bar&&allQ.length)bar.style.width=Math.round(done/allQ.length*100)+"%";
  st.forEach((s,i)=>{ const el=document.querySelector('[data-cnt="'+i+'"]'); if(el){ const live=s.qs.filter(q=>q.status!=="skipped"); el.textContent=live.filter(ans).length+"/"+live.length; const bar=document.querySelector('[data-bar="'+i+'"]'); if(bar&&live.length)bar.style.width=Math.round(live.filter(ans).length/live.length*100)+"%"; } });
  const rb=document.querySelector('[data-act="ai-update"]'); if(rb&&!busy)rb.textContent=reviewLabel();
}
function render(){
  if(!loaded)return;
  const ae=document.activeElement, fid=ae&&ae.id, ss=ae&&ae.selectionStart, se=ae&&ae.selectionEnd;
  renderHeader();
  document.body.classList.toggle("thinking-on",!!busy); if(busy)$("#pillTxt").textContent=THINK_TITLE[busy];
  const views={brief:vBrief,contacts:vContacts,meeting:vMeeting,"action-items":vBoard,decisions:vDecisions,"run-of-show":vRos,budget:vBudget,export:vExport,wrapup:vWrapup};
  const lock=state.closed&&tab!=="export"&&tab!=="wrapup";
  $("#app").innerHTML=searchHTML()+(state.closed?`<div class="banner row between" style="margin-bottom:16px"><span>This event is closed. It is kept as a record and cannot be edited.</span><a class="btn small" href="#wrapup">Reopen It From Wrap-Up</a></div>`:"")+(lock?`<div inert style="opacity:.8">`:"")+(conflict?`<div class="banner row between" style="margin-bottom:16px" role="alert"><span>This event was changed in another window or device. Saving here is paused so nothing is overwritten.</span><span class="row"><button class="btn small primary" data-act="take-remote">Load the Latest</button><button class="btn small" data-act="keep-mine">Keep This Window's Version</button></span></div>`:"")+(isMaster?`<div class="banner master" style="margin-bottom:16px" role="alert"><strong>This is the Master copy.</strong> Do not enter event data here. It is the source every event planner is copied from. Open the planner for your event instead.</div>`:"")+(storage==="local"||!sample?`<div class="banner" style="margin-bottom:16px">${storage==="local"?"This is a demo with a sample event. Your changes stay on this browser only. ":""}${sample?"":"AI features run inside Claude, so they are off here."}</div>`:"")+views[tab]()+(lock?"</div>":"");
  mountDock();
  if(fid){ const el=document.getElementById(fid); if(el&&el!==document.activeElement){ el.focus({preventScroll:true}); try{ if(ss!=null)el.setSelectionRange(ss,se);}catch(e){} } }
  fpThumbs();
}
const opt=(arr,sel)=>arr.map(o=>`<option ${o===sel?"selected":""}>${esc(o)}</option>`).join("");
function thinking(){ return busy?`<div class="thinking" role="status"><div class="orb"></div><div><strong>${THINK_TITLE[busy]}</strong><div class="tline" id="tline">${THINK[busy][0]}</div></div></div>`:""; }
let tIdx=0; setInterval(()=>{ const el=document.getElementById("tline"); if(el&&busy){ tIdx=(tIdx+1)%THINK[busy].length; el.textContent=THINK[busy][tIdx]; } },1900);
function aiButton(act,label,primary){
  if(!sample)return "";
  return `<button class="btn ${primary?"primary":""}" data-act="${act}" ${busy?"disabled":""}>${label}</button>`;
}

function searchHTML(){
  const q=searchQ.trim().toLowerCase(); if(q.length<2)return "";
  const has=t=>String(t||"").toLowerCase().includes(q), hits=[];
  liveItems().forEach(i=>{ if(has(i.task)||has(i.why)||has(i.owner)||has(i.notes))hits.push(["Task",i.task,"action-items",i.id]); subs(i).forEach(x=>{ if(has(x.text)||has(x.owner))hits.push(["Step",x.text+" ("+i.task+")","action-items",i.id]); }); });
  state.notes.forEach(n=>{ if(has(n.text))hits.push([n.kind==="decision"?"Decision":"Note",n.text,n.kind==="decision"?"decisions":"meeting",""]); });
  state.questions.forEach(x=>{ if(has(x.text)||has(x.answer))hits.push(["Answer",x.text+(ans(x)?" → "+x.answer:""),"meeting",x.id]); });
  state.risks.forEach(r=>{ if(has(r.text)||has(r.mitigation)||has(r.owner))hits.push(["Risk",r.text,"decisions",""]); });
  state.changes.forEach(c=>{ if(has(c.text))hits.push(["Change",c.text,"meeting",""]); });
  state.runOfShow.forEach(r=>{ if(has(r.item)||has(r.owner)||has(r.notes))hits.push(["Run of Show",(r.time?r.time+" ":"")+r.item,"run-of-show",""]); });
  state.quotes.forEach(x=>{ if(has(x.vendor)||has(x.desc))hits.push(["Budget",(x.vendor||"")+(x.desc?", "+x.desc:""),"budget",""]); });
  state.contacts.forEach(c=>{ if(has(c.name)||has(c.org)||has(c.role))hits.push(["Contact",c.name+(c.role?", "+c.role:""),"contacts",""]); });
  return `<div class="card stack" style="margin-bottom:18px" id="searchBox"><div class="row between"><h2>${plural(hits.length,"result")} for "${esc(searchQ.trim())}"</h2><button class="btn small" data-act="clear-search">Clear Search</button></div>
    <div>${hits.slice(0,40).map(h=>`<button class="hit" data-act="goto" data-tab="${h[2]}" data-id="${h[3]}" data-kind="${h[0]}"><span class="chip">${h[0]}</span><span>${esc(h[1])}</span></button>`).join("")||`<p class="muted" style="margin:0">Nothing matches.</p>`}${hits.length>40?`<p class="muted sm">Showing the first 40.</p>`:""}</div></div>`;
}
function vBrief(){
  const b=state.brief;
  const f=(k,label,type,ph)=>`<label class="f" for="b-${k}">${label}<input id="b-${k}" type="${type||"text"}" data-brief="${k}" value="${esc(b[k])}" placeholder="${esc(ph||"")}"></label>`;
  const ta=(k,label,ph)=>`<label class="f" for="b-${k}">${label}<textarea id="b-${k}" data-brief="${k}" placeholder="${esc(ph||"")}">${esc(b[k])}</textarea></label>`;
  const tpl=!state.questions.length&&!state.items.length, showFiles=!!assets||state.files.some(f=>!f.plan);
  return `<div class="briefgrid"><div class="card stack">
    <h2>Event Brief</h2><hr class="rule">
    <p class="muted" style="margin:0;max-width:65ch">${sample?"Fill this in before the call. Claude Opus uses it, with your contacts, to build the questions. Anything you leave out becomes a question.":"Fill this in before the call. It feeds the event summary, the workbook and the recap."}</p>
    <div class="grid2">
      ${f("name","Event name","text","Spring town hall")}
      <label class="f" for="b-type">Event type<select id="b-type" data-brief="type">${opt(EVENT_TYPES,b.type)}</select></label>
      ${f("date","Event date","date")}
      ${f("time","Time","text","12:00 to 1:00 PM ET")}
      ${f("headcount","Expected headcount","text","150 at the main office, 60 at the north office")}
    </div>
    <div><h3 style="margin-bottom:8px">Sites</h3><div class="checks">${SITES.map(s=>`<label><input type="checkbox" id="b-site-${s.replace(/\s/g,"")}" data-site="${s}" ${b.sites.includes(s)?"checked":""}> ${s}${SITE_NAMES[s]!==s?` <span class="muted sm">${SITE_NAMES[s]}</span>`:""}</label>`).join("")}</div></div>
    <div class="grid2">
      ${ta("budget","Budget notes","Fees, cost splits, who approves quotes. Set the budget amount on the Budget tab.")}
      ${ta("known","What we know so far","Format, agenda, anything already decided")}
    </div>
    ${busy==="build-questions"?thinking():""}
    ${briefErr?`<div class="err" id="briefErr" role="alert">${esc(briefErr)}</div>`:""}
    <div class="row">${sample?`${aiButton("build-questions",state.questions.length?"Add More Questions From the Brief":"Build the Question List",true)}
      <a class="btn" href="#contacts">Add Contacts and Vendors</a>
      ${state.questions.length?`<a class="btn" href="#meeting">Go to the Meeting</a>`:""}`:`<a class="btn primary" href="#meeting">Go to the Meeting</a>
      <a class="btn" href="#contacts">Add Contacts and Vendors</a>`}
      ${aiErr?`<span class="err">${esc(aiErr)}</span>`:""}</div></div>
  ${tpl?`<div class="card stack" style="grid-column:1"><h2>Start From a Past Event</h2><p class="muted" style="margin:0;max-width:65ch">Load the file saved from an earlier event's Wrap-Up. It brings in that event's questions, tasks, run of show, contacts and lessons, with due dates moved to fit this event's date.</p><div class="row"><label class="btn" for="tplFile" style="cursor:pointer">Load a Template File<input type="file" id="tplFile" accept=".json,application/json" style="position:absolute;width:1px;height:1px;opacity:0"></label>${!state.brief.date?`<span class="muted sm">Set the event date first so due dates can be worked out.</span>`:""}</div></div>`:""}
  ${plansCard()}
  ${showFiles?`<div class="card stack" style="grid-column:1"><div class="row between"><div><h2>Files</h2><p class="muted" style="margin:4px 0 0">Quotes, event orders and other documents. Images, PDFs, video, and text or CSV files up to 20 MB each.</p></div>${assets?`<label class="btn" for="fileUp" style="cursor:pointer">Attach a File<input type="file" id="fileUp" accept="image/png,image/jpeg,image/gif,image/webp,application/pdf,video/mp4,video/webm,.csv,.txt,.md,.json" style="position:absolute;width:1px;height:1px;opacity:0"></label>`:""}</div>
    ${!assets?`<p class="muted sm" style="margin:0">Attachments are off in this demo.</p>`:""}${fileErr?`<div class="err" role="alert">${esc(fileErr)}</div>`:""}
    <div>${state.files.filter(f=>!f.plan).map(f=>`<div class="note"><p>${downloads?`<button type="button" class="linkbtn" data-act="file-dl" data-id="${f.id}" aria-label="Download ${esc(f.name)}" title="Download">${esc(f.name)}</button>`:`<span>${esc(f.name)}</span>`} <span class="muted sm">${fmtSize(f.size)}, added ${fmtDate(f.date)}</span></p><input type="text" id="fl-${f.id}" data-filenote="${f.id}" value="${esc(f.note||"")}" placeholder="What it is" aria-label="Note" style="width:220px;padding:5px 9px;font-size:.9rem">${isPlanType(f)&&assets?`<button class="btn small ghost" data-act="fp-plan" data-id="${f.id}">Use as Floor Plan</button>`:""}<button class="btn small ghost" data-act="del-file" data-id="${f.id}">Delete</button></div>`).join("")||(assets?`<p class="muted sm" style="margin:0">Nothing attached.</p>`:"")}</div></div>`:""}
  ${state.pastLessons?`<details class="card hc" style="grid-column:1" ${folds.has("past")?"open":""} data-fold="past"><summary><h2 class="hcT">Lessons From a Past Event</h2></summary><div class="stack"><pre class="pastl">${esc(state.pastLessons)}</pre><div class="row"><button class="btn small ghost" data-act="clear-past">Remove These Lessons</button></div></div></details>`:""}
  <aside class="pass" id="pass" aria-label="Event summary" style="--rows:span ${1+(tpl?1:0)+(state.pastLessons?1:0)+(plansCard()?1:0)+(showFiles?1:0)}">${passHTML()}</aside></div>`;
}
function passHTML(){
  const b=state.brief, d=b.date?daysBetween(todayISO(),b.date):null, p=b.date?b.date.split("-"):null;
  const mon=p?new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-US",{month:"long",year:"numeric"}):"";
  const wd=p?new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-US",{weekday:"long"}):"";
  return `<div class="over">${esc(b.type)}</div><div class="pn">${esc(b.name||"Your event")}</div>
    ${p?`<div class="pd"><b>${+p[2]}</b><span>${esc(wd)}<br>${esc(mon)}</span></div>`:`<div class="pd"><span>Date to be set</span></div>`}
    <dl>${b.time?`<dt>Time</dt><dd>${esc(b.time)}</dd>`:""}${b.sites.length?`<dt>Sites</dt><dd>${b.sites.map(x=>esc(SITE_NAMES[x]&&SITE_NAMES[x]!==x?x+", "+SITE_NAMES[x]:x)).join("<br>")}</dd>`:""}${b.headcount?`<dt>Guests</dt><dd>${esc(b.headcount)}</dd>`:""}${d!==null?`<dt>Countdown</dt><dd>${d>0?plural(d,"day")+" to go":d===0?"Today":plural(-d,"day")+" ago"}</dd>`:""}${num(state.budgetTarget)?`<dt>Budget</dt><dd><a href="#budget">${usd0(num(state.budgetTarget))}</a></dd>`:""}<dt>Contacts</dt><dd>${state.contacts.length?state.contacts.length+(state.contacts.length===1?" person or vendor":" people and vendors")+" listed":"None listed yet"}</dd></dl>`;
}

function vContacts(){
  const rows=state.contacts;
  return `<div class="card stack"><div class="row between"><h2>Contacts and Vendors</h2><button class="btn primary" data-act="add-contact">Add Person or Vendor</button></div>
    <p class="muted" style="margin:0;max-width:65ch">Who is who for this event. ${sample?"Claude uses these names when it assigns owners, and they":"These names"} appear in the owner field and the workbook.</p>
    ${rows.length?`<div class="scroll-x"><table class="edit"><thead><tr><th>Name</th><th>Company or Team</th><th>Role in This Event</th><th>Site</th><th>Email or Phone</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${rows.map((c,i)=>`<tr>
      <td><textarea class="rkta nl" rows="1" id="c-${c.id}-name" data-row="contacts" data-i="${i}" data-k="name" aria-label="Name">${esc(c.name)}</textarea></td>
      <td><textarea class="rkta nl" rows="1" id="c-${c.id}-org" data-row="contacts" data-i="${i}" data-k="org" aria-label="Company or team">${esc(c.org)}</textarea></td>
      <td><textarea class="rkta nl" rows="1" id="c-${c.id}-role" data-row="contacts" data-i="${i}" data-k="role" aria-label="Role">${esc(c.role)}</textarea></td>
      <td><select id="c-${c.id}-site" data-row="contacts" data-i="${i}" data-k="site" aria-label="Site"><option value=""></option>${opt(SITES,c.site)}</select></td>
      <td><textarea class="rkta nl" rows="1" id="c-${c.id}-reach" data-row="contacts" data-i="${i}" data-k="reach" aria-label="Email or phone">${esc(c.reach)}</textarea></td>
      <td><button class="btn small ghost" data-act="del-row" data-list="contacts" data-i="${i}">Remove</button></td></tr>`).join("")}</tbody></table></div>`:`<p class="muted" style="margin:0">No one listed yet.</p>`}
  </div>`;
}

function qCard(q,list,carried){
  const cls=q.status==="skipped"?"skipped":ans(q)?"answered":"";
  const i=list.indexOf(q);
  return `<div class="card q ${cls}">
    ${i>=0?`<div class="qn">Question ${i+1} of ${list.length}</div>`:""}
    <div class="row between" style="align-items:flex-start;flex-wrap:nowrap">
      <div class="qt">${esc(q.text)}</div>
      <div class="row" style="flex-wrap:nowrap;gap:2px">
      ${q.status==="skipped"?"":`<button class="btn small ghost" data-act="edit-q" data-id="${q.id}">Edit</button>
      <button class="btn small ghost" data-act="move-q" data-id="${q.id}" data-dir="-1" ${i<=0?"disabled":""} aria-label="Move question up">Up</button>
      <button class="btn small ghost" data-act="move-q" data-id="${q.id}" data-dir="1" ${i>=list.length-1?"disabled":""} aria-label="Move question down">Down</button>`}
      <button class="btn small ghost" data-act="toggle-skip" data-id="${q.id}">${q.status==="skipped"?"Bring Back":"Skip"}</button></div>
    </div>
    <div class="row" style="margin-top:6px">${carried?`<span class="chip warn">Carried over</span>`:""}${q.source==="ai-live"?`<span class="chip gold">Added by Claude${q.topic?", "+esc(q.topic):""}</span>`:""}${q.status==="skipped"&&q.skippedBy==="ai"?`<span class="chip">Skipped by Claude as already covered</span>`:""}</div>
    ${q.status==="skipped"?"":`<textarea id="q-${q.id}" data-q="${q.id}" placeholder="Type the answer" aria-label="Answer">${esc(q.answer)}</textarea>`}
    ${(q.history||[]).slice().reverse().map(h=>`<div class="muted sm" style="margin-top:6px"><strong>Previous answer</strong> (${esc(meetingName(h.meetingId)||"earlier")}, changed ${fmtDate(h.date)}): ${esc(h.answer)}</div>`).join("")}
  </div>`;
}
function riskSummary(sep){ /* the same short list wherever open risks are shown outside the Risk Log */
  const r=openRisks(); if(!r.length)return ""; const hi=r.filter(x=>x.severity==="high").length;
  return `<h3${sep?' class="sep"':""}>Open Risks · ${r.length}${hi?`, ${hi} high`:""}</h3>${r.slice(0,3).map(f=>`<div class="flag ${f.severity==="high"?"high":""}"><p>${esc(f.text)}${f.owner?` <span class="muted sm">${esc(f.owner)}</span>`:""}</p><button class="btn small ghost" data-act="close-risk" data-id="${f.id}">Close</button></div>`).join("")}<div class="row"><a class="btn small ghost" href="#decisions">Open the Risk Log</a></div>`;
}
function transcriptCard(){
  return `<div class="card stack"><h2>Check the Teams Transcript</h2>
      <p class="muted" style="margin:0;max-width:65ch">After the call, paste the transcript. Claude compares it with what you typed and pulls out decisions, action items and answers that were missed. The transcript itself is not saved.</p>
      <textarea id="trIn" data-transcript placeholder="Paste the transcript text" aria-label="Transcript" style="min-height:140px">${esc(transcript)}</textarea>
      ${busy==="transcript"?thinking():""}
      <div class="row">${aiButton("transcript","Find What We Missed",false)}</div></div>`;
}
function reviewLabel(){ return pending.size?`Review Now (${pending.size} new)`:"Review Now"; }
function vMeeting(){
  const m=curMeeting(), mi=meetingIdx(m.id), st=steps(), si=stepIndex(st), cur=st[si];
  const allQ=st.flatMap(s=>s.qs).filter(q=>q.status!=="skipped"), done=allQ.filter(ans).length;
  let left="";
  const addQCard=`<div class="card row"><input type="text" id="newQ" placeholder="Add your own question to this section" style="flex:1;min-width:200px" aria-label="New question"><button class="btn" data-act="add-q">Add Question</button></div>`;
  if(!state.questions.length&&mi<=0){
    left=`<div class="card stack empty"><h2>No Questions Yet</h2><p class="muted" style="margin:0">${sample?"Build the list from the event brief, or add your own question below.":"Add your own question below to start the list."}</p><div class="row"><a class="btn${sample?" primary":""}" href="#brief">Open the Event Brief</a></div></div>`+addQCard.replace(" to this section","");
  } else if(cur){
    left=`<div class="sechead"><p class="eyebrow" style="margin:0 0 6px">Section ${si+1} of ${st.length}</p><h2>${esc(cur.title)}</h2></div>`;
    if(cur.type==="changes"){
      const mine=state.changes.filter(c=>c.meetingId===m.id), prev=state.changes.filter(c=>c.meetingId!==m.id);
      left+=`<div class="card stack"><p class="muted" style="margin:0;max-width:65ch">Record anything that is different from what was agreed before: a new headcount, a moved date, a changed vendor. Editing an earlier answer also logs a change here.</p>
        ${sample?`<div class="row">${aiButton("open-changes","Log Changes",true)}<span class="muted sm">Type everything at once. Claude logs each change and updates the tracker to match.</span></div>`:""}
        ${busy==="changes"?thinking():""}${state.lastUpdate&&state.lastUpdate.length?`<div class="prop"><strong>What Claude updated last time</strong><ul style="margin:6px 0 0;padding-left:20px">${state.lastUpdate.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></div>`:""}
        <h3>${sample?"Or log a single change yourself":"Log a change"}</h3>
        <div class="row"><input type="text" id="chgIn" placeholder="What changed? For example: café capacity is now 140, was 100" style="flex:1;min-width:220px" aria-label="What changed"><button class="btn" data-act="add-change">Add Change</button></div>
        <div>${mine.map(c=>`<div class="note"><p>${esc(c.text)}</p>${c.source!=="manual"?`<span class="chip gold">${c.source==="answer"?"From an edited answer":c.source==="field"?"Logged automatically":"Found by Claude"}</span>`:""}<button class="btn small ghost" data-act="del-change" data-id="${c.id}">Remove</button></div>`).join("")||`<p class="muted sm" style="margin:8px 0 0">No changes recorded on this call yet.</p>`}</div>
        ${prev.length?`<details><summary class="muted">Changes from earlier calls (${prev.length})</summary>${prev.map(c=>`<div class="note"><p>${esc(c.text)}</p><span class="chip">${esc(meetingName(c.meetingId))}</span></div>`).join("")}</details>`:""}</div>`;
    } else if(cur.type==="items"){
      const openItems=liveItems().filter(i=>i.status!=="Done");
      left+=`<div class="card stack">${openItems.length?`<div class="scroll-x"><table><thead><tr><th>Action Item</th><th>Owner</th><th>Due</th><th>Status</th></tr></thead><tbody>${openItems.map(i=>`<tr><td><strong>${esc(i.task)}</strong>${i.why?`<div class="muted sm">${esc(i.why)}</div>`:""}${subList(i)}</td><td>${esc(i.owner)} ${i.site?`<span class="chip site">${esc(i.site)}</span>`:""}</td><td>${dueLine(i)}</td><td><select id="st-${i.id}" data-status="${i.id}" aria-label="Status">${opt(STATUSES,i.status)}</select></td></tr>`).join("")}</tbody></table></div>`:`<p class="muted" style="margin:0">${liveItems().length?"Nothing open. Every action item is done.":(sample?"The tracker has no action items yet. Claude adds them as it reviews each section, or add one on the Tracker tab.":"The tracker has no action items yet. Add one on the Tracker tab.")}</p>`}</div><div class="row"><a class="btn" href="#action-items">Open the Full Tracker</a></div>`;
    } else {
      left+=cur.qs.length?cur.qs.map(q=>qCard(q,cur.qs,cur.key==="carry")).join(""):`<div class="card"><p class="muted" style="margin:0">${cur.key==="carry"?"Nothing is left unanswered from earlier calls.":cur.key==="fresh"?(sample?"No new questions yet. Claude adds them here after it reviews, or add your own below.":"No new questions yet. Add your own below."):"No questions in this section."}</p></div>`;
      if(cur.key==="carry"){ const old=state.questions.filter(q=>meetingIdx(q.createdIn)<mi&&((ans(q)&&q.answeredIn!==m.id)||q.status==="skipped")); if(old.length)left+=`<details id="oldQ" ${oldOpen?"open":""}><summary class="muted">Answered in earlier calls (${old.length}). Open to update an answer; the old one is kept.</summary><div class="stack" style="margin-top:12px">${old.map(q=>qCard(q,[],false)).join("")}</div></details>`; }
      left+=addQCard;
    }
    const next=st[si+1];
    left+=`<div class="row between"><button class="btn" data-act="step" data-to="${si-1}" ${si===0?"disabled":""}>Back</button>
      <button class="btn primary" data-act="next-step">${next?"Next: "+esc(next.title):"Finish and Go to the Recap"}</button></div>`;
  }
  if(!cur&&state.questions.length)left=`<div class="card"><p class="muted" style="margin:0">No sections for this call.</p></div>`;
  if(state.questions.length)left+=`<div class="card callscard"><div class="row between"><p class="muted sm" style="margin:0">This call: <strong>${esc(m.label)}</strong>, ${esc(fmtD(m.date))}${state.meetings.length>1?`. Call ${meetingIdx(m.id)+1} of ${state.meetings.length}.`:"."}</p><div class="row">${state.meetings.length>1?`<label class="f inl" for="meetSel">Show another call<select id="meetSel" data-meetsel>${state.meetings.map(x=>`<option value="${x.id}" ${x.id===m.id?"selected":""}>${esc(x.label)}, ${fmtD(x.date)}</option>`).join("")}</select></label>`:""}<button class="btn" data-act="new-meeting">New Follow-Up Call</button></div></div>
    <details class="mlog"><summary class="muted">Meeting log (${plural(state.meetings.length,"call")})</summary><div class="scroll-x"><table><thead><tr><th>Call</th><th>Date</th><th>Answers</th><th>Notes</th></tr></thead><tbody>${state.meetings.map(x=>`<tr><td>${esc(x.label)}</td><td>${fmtDate(x.date)}</td><td>${state.questions.filter(q=>q.answeredIn===x.id&&ans(q)).length}</td><td>${state.notes.filter(n=>n.meetingId===x.id).length}</td></tr>`).join("")}</tbody></table></div></details></div>`;
  if(state.questions.length&&sample)left+=transcriptCard();

  const typed=state.notes.filter(n=>!n.source), notes=typed.filter(n=>n.meetingId===m.id), older=typed.length-notes.length, fresh=state.items.filter(i=>i.isNew&&i.meetingId===m.id);
  const freshHTML=fresh.length?`<h3>Added to the Tracker on This Call</h3>${fresh.slice(-4).reverse().map(i=>`<div class="prop"><strong>${esc(i.task)}</strong><div class="row" style="margin-top:6px">${i.owner?`<span class="chip">${esc(i.owner)}</span>`:`<span class="chip warn">No owner</span>`}${i.due?`<span class="chip">Due ${fmtD(i.due)}</span>`:`<span class="chip warn">No due date</span>`}<button class="btn small" data-act="edit-item" data-id="${i.id}">Edit</button><button class="btn small ghost" data-act="del-item" data-id="${i.id}">Remove</button></div></div>`).join("")}<div class="row"><a class="btn small" href="#action-items">Open the Tracker (${plural(fresh.length,"new item")})</a></div>`:"";
  const side=`<div class="side stack">${fpDocked&&plans().length?`<div id="fpDockSlot"></div>`:""}
    ${sample?`<div class="card stack claude">
      <h2><span class="spark" aria-hidden="true"></span>Claude Opus</h2>
      ${state.lastModel?`<div class="row"><span class="chip ${/opus/i.test(state.lastModel.model)?"ok":state.lastModel.model==="not reported"?"":"warn"}">Last run: ${esc(prettyModel(state.lastModel.model))}${state.lastModel.effort!=="not reported"?" · "+esc(state.lastModel.effort)+" effort":""}</span></div>`:""}
      ${busy?thinking():`<p class="muted sm" style="margin:0">Reviews each section when you move on: adds follow-up questions at the end, sorts your notes, adds action items to the tracker and flags what is missing.</p>`}
      <div class="row">${aiButton("ai-update",reviewLabel(),false)}</div>
      ${aiErr?`<div class="err">${esc(aiErr)}</div>`:""}
      ${lastReview?`<div class="sm"><strong>Last review:</strong> ${esc(lastReview)}${modelUsed?` <span class="muted">(${esc(modelUsed)})</span>`:""}</div>`:""}
      ${riskSummary()}${freshHTML}
    </div>`:riskSummary()||freshHTML?`<div class="card stack"><h2>This Call</h2>${riskSummary()}${freshHTML}</div>`:""}
    <div class="card stack">
      <h2>Side Notes</h2>
      <p class="muted sm" style="margin:0">Anything that comes up outside the question. Press Enter to add. ${sample?"Decisions Claude records, and notes you mark as a decision, are on the Decisions & Risks tab.":"Notes you mark as a decision are on the Decisions & Risks tab."}</p>
      <textarea id="noteIn" placeholder="Type a note" aria-label="Side note"></textarea>
      <div class="row"><button class="btn" data-act="add-note">Add Note</button>${older?`<span class="muted sm">${plural(older,"note")} from other calls are in the workbook.</span>`:""}</div>
      <div>${notes.map(n=>`<div class="note"><p>${esc(n.text)}</p><select id="nk-${n.id}" data-kind="${n.id}" aria-label="Note type">${Object.keys(KINDS).map(k=>`<option value="${k}" ${n.kind===k?"selected":""}>${KINDS[k]}</option>`).join("")}</select><button class="btn small ghost" data-act="del-note" data-id="${n.id}">Remove</button></div>`).join("")}</div>
    </div>
  </div>`;

  return `<div class="meet${fpDocked&&plans().length?" docked":""}"><div class="stack">${left}</div>${side}</div>`;
}

function subList(i){
  const sb=subs(i); if(!sb.length)return ""; const open=sb.filter(x=>!x.done), ex=expanded.has(i.id), show=ex?sb:open.slice(0,4), t=todayISO();
  return `<div class="subs"><span class="subhead"><span>${sb.length-open.length} of ${plural(sb.length,"step")} done</span><span class="pbar"><i style="width:${Math.round((sb.length-open.length)/sb.length*100)}%"></i></span></span>${show.map(x=>`<label class="sub ${x.done?"sdone":""}"><input type="checkbox" id="sb-${x.id}" data-sub="${i.id}:${x.id}" ${x.done?"checked":""}><span ${x.detail?`title="${esc(x.detail)}"`:""}>${esc(x.text)} <span class="m ${!x.done&&x.due&&x.due<t?"late":""}">${esc([x.owner||(x.done?"":"No owner"),x.due?fmtD(x.due):""].filter(Boolean).join(", "))}</span></span></label>`).join("")}${sb.length>show.length||ex?`<button class="btn small ghost" data-act="toggle-subs" data-id="${i.id}" style="align-self:flex-start">${ex?"Show Fewer":"Show All "+sb.length}</button>`:""}</div>`;
}
function dueLine(i){
  const nd=nextDue(i), hasSub=openSubs(i).length>0;
  if(!nd)return `<span class="muted sm">No due date</span>`;
  if(isOverdue(i))return `<span class="chip crit">Overdue, ${fmtD(nd)}</span>`;
  if(afterEvent(i))return `<span class="chip warn" title="A due date falls after the event on ${fmtD(eventDate())}">Due after the event, ${fmtD(i.due&&i.due>eventDate()?i.due:nd)}</span>`;
  return `<span class="muted sm duel">${ICON.cal}${hasSub&&nd!==i.due?"Next due ":"Due "}${fmtD(nd)}${hasSub&&i.due&&nd!==i.due?", all by "+fmtD(i.due):""}</span>`;
}
function ownerView(items){
  const m=ownerSteps(items), t=todayISO(), e=eventDate(), names=Object.keys(m).filter(Boolean).sort((a,b)=>m[b].length-m[a].length).concat(m[""]?[""]:[]);
  if(!names.length)return `<div class="card"><p class="muted" style="margin:0">Nothing is open.</p></div>`;
  return `<div class="owners">${names.map(o=>`<div class="card stack ownercard" style="gap:10px"><div class="row between">${o?who(o):`<span class="chip warn">No owner</span>`}<span class="row" style="gap:6px"><span class="chip">${m[o].length} open</span><button class="btn small" data-act="copy-owner" data-o="${esc(o)}">Copy List</button></span></div>
    ${m[o].map(x=>`<label class="sub"><input type="checkbox" id="ow-${esc(o).replace(/[^a-zA-Z0-9]/g,"")}-${x.key.replace(":","-")}" ${x.sub?`data-sub="${x.key}"`:`data-done="${x.key}"`}><span>${esc(x.text)}${x.parent?` <span class="m">${esc(x.parent)}</span>`:""}<br><span class="m ${x.due&&x.due<t?"late":""}">${x.due?(x.due<t?"Overdue, ":"Due ")+fmtD(x.due)+(e&&x.due>e?", after the event":""):"No due date"}${x.site?" · "+esc(x.site):""}</span></span></label>`).join("")}</div>`).join("")}</div>`;
}
function claudeMenu(){
  if(!sample)return "";
  const d=busy?"disabled":"";
  return `<details class="menu" id="clMenu"><summary class="btn">Claude</summary><div class="menu-pop">
    <button data-act="open-changes" ${d}>Log Changes<span>Type what changed; Claude updates the tasks</span></button>
    <button data-act="group" ${d}>Group Tasks<span>Cluster loose tasks into fewer cards, each with steps</span></button>
    <button data-act="cleanup" ${d}>Clean Up<span>Fix stale or wordy tasks and sort decisions</span></button>
    <button data-act="riskcheck" ${d}>Risk Check<span>Find gaps, add owners, close what is resolved</span></button></div></details>`;
}
let weekAll=false;
function stepsDueSoon(){ const t=todayISO(), out=[];
  liveItems().forEach(i=>{ if(i.status==="Done")return; const sb=subs(i), c=i.workstream||NOCAT;
    if(sb.length)sb.forEach(x=>{ if(!x.done&&x.due&&daysBetween(t,x.due)<=7)out.push({key:i.id+":"+x.id,sub:true,id:i.id,text:x.text,owner:x.owner||"",due:x.due,cat:c}); });
    else if(i.due&&daysBetween(t,i.due)<=7)out.push({key:i.id,sub:false,id:i.id,text:i.task,owner:i.owner||"",due:i.due,cat:c}); });
  return out.sort((a,b)=>a.due.localeCompare(b.due)); }
function unownedSteps(){ const out=[]; liveItems().forEach(i=>{ if(i.status==="Done")return; const c=i.workstream||NOCAT; if(!String(i.owner||"").trim())out.push({id:i.id,text:i.task,due:i.due,cat:c}); openSubs(i).forEach(x=>{ if(!String(x.owner||"").trim())out.push({id:i.id,text:x.text,due:x.due,cat:c}); }); }); return out.sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999")); }
const dow=iso=>{ const p=iso.split("-"); return new Date(+p[0],+p[1]-1,+p[2]).toLocaleDateString("en-US",{weekday:"short"}); };
function vBoard(){
  const all=liveItems(), t=todayISO();
  const owners=[...new Set(all.flatMap(i=>ownersOf(i.owner).concat(subs(i).flatMap(x=>ownersOf(x.owner)))))].sort();
  const items=all.filter(i=>(!filt.site||i.site===filt.site)&&(!filt.owner||(filt.owner==="__none"?noOwner(i)>0:(ownersOf(i.owner).includes(filt.owner)||subs(i).some(x=>ownersOf(x.owner).includes(filt.owner)))))&&(!filt.ws||i.workstream===filt.ws)&&(!filt.over||isOverdue(i)));
  const open=all.filter(i=>i.status!=="Done"), over=all.filter(isOverdue), soon=stepsDueSoon(), un=unownedSteps(), risks=openRisks(), hi=risks.filter(r=>r.severity==="high");
  const by=["status","owner"].includes(state.groupBy)?state.groupBy:"category", compact=!!state.compact, closed=state.collapsed||[], rd=readiness();
  const wsOrder=allWorkstreams(), cols=by==="status"?STATUSES:wsOrder.filter(w=>items.some(i=>i.workstream===w)).concat(items.some(i=>!i.workstream)?[NOCAT]:[]);
  const fsel=(k,label,arr,extra)=>`<select id="f-${k}" data-filt="${k}" aria-label="${label}"><option value="">${label}: all</option>${extra||""}${arr.map(o=>`<option ${filt[k]===o?"selected":""}>${esc(o)}</option>`).join("")}</select>`;
  const srt=(x,y)=>((x.status==="Done")-(y.status==="Done"))||(nextDue(x)||"9999").localeCompare(nextDue(y)||"9999");
  const sites=SITES.filter(s=>all.some(i=>i.site===s));
  const card=i=>{ const sb=subs(i), dn=sb.filter(x=>x.done).length, done=i.status==="Done", ex=expanded.has(i.id), nu=noOwner(i);
    const nx=openSubs(i).slice().sort((a,b)=>(a.due||"9999").localeCompare(b.due||"9999"))[0];
    return `<div class="item ${by!=="status"&&done?"isdone":""}" draggable="true" data-drag="${i.id}" style="--cat:${catColor(i.workstream||NOCAT)}">
      <div class="tags">${i.priority==="Urgent"&&!done?`<span class="chip crit">Urgent</span>`:""}${!compact&&i.priority==="Important"&&!done?`<span class="chip warn">Important</span>`:""}${i.site?`<span class="chip">${esc(i.site)}</span>`:""}${by==="status"&&i.workstream?`<span class="chip"><span class="cdot"></span>${esc(i.workstream)}</span>`:""}${done&&by!=="status"?`<span class="chip ok">Done</span>`:""}${i.isNew?`<span class="chip gold">New from Claude</span>`:""}${i.updated?`<span class="chip gold">Updated by Claude</span>`:""}
        <select class="stsel" id="bs-${i.id}" data-status="${i.id}" aria-label="Status of ${esc(i.task)}">${opt(STATUSES,i.status)}</select></div>
      <button class="t" data-act="edit-item" data-id="${i.id}">${esc(i.task)}</button>
      ${sb.length?`<div class="pips" role="img" aria-label="${dn} of ${plural(sb.length,"step")} done">${sb.map(x=>`<i class="${x.done?"on":""}"></i>`).join("")}</div><span class="pcount">${dn} of ${plural(sb.length,"step")} done</span>`:""}
      ${!compact&&nx&&!ex?`<div class="nextbox"><span class="nlab ${nx.due&&nx.due<t?"late":""}">${nx.due?(nx.due<t?"Overdue · ":"Next · ")+fmtD(nx.due):"Next"}</span><label class="sub"><input type="checkbox" id="nx-${nx.id}" data-sub="${i.id}:${nx.id}"><span ${nx.detail?`title="${esc(nx.detail)}"`:""}>${esc(nx.text)} <span class="m ${nx.owner?"":"late"}">${esc(nx.owner||"No owner")}</span></span></label></div>`:""}
      ${!compact&&ex?subList(i):""}
      ${!compact&&sb.length>1&&!ex?`<button class="btn small ghost more" data-act="toggle-subs" data-id="${i.id}">See All Steps (${sb.length})</button>`:""}
      <div class="foot">${i.owner?who(i.owner):nobody}${!compact&&nx&&!ex&&i.due&&!isOverdue(i)&&!afterEvent(i)?`<span class="muted sm duel">${ICON.cal}All by ${fmtD(i.due)}</span>`:dueLine(i)}</div>
      ${nu&&!done&&!compact&&(nu>1||i.owner)?`<div class="flagline">${plural(nu,"step")} without an owner</div>`:""}
    </div>`; };
  const shown=weekAll?soon:soon.slice(0,8);
  return `<div class="stack"><h2 class="sr-only">Tracker</h2>
    <div class="sumstrip">
      <button class="tile0" data-act="show-overdue" aria-pressed="${!!filt.over}"><b class="${over.length?"crit":""}">${over.length}</b><span>Overdue</span></button>
      <button class="tile0" data-act="show-unowned" aria-pressed="${filt.owner==="__none"}"><b class="${un.length?"warn":""}">${un.length}</b><span>Need an owner</span></button>
      <a class="tile0" href="#decisions"><b class="${hi.length?"crit":""}">${risks.length}</b><span>Open risks${hi.length?", "+hi.length+" high":""}${lateApprovals().length?`, ${plural(lateApprovals().length,"late approval")}`:""}</span></a>
    </div>
    <section class="card panel">
        <div class="row between"><h2>Due This Week</h2><span class="muted sm">Through ${fmtD(addDays(t,7))}</span></div>
        ${soon.length?shown.map(x=>`<div class="wk ${x.due<t?"late":""}"><div class="wkd"><small>${x.due<t?"Overdue":dow(x.due)}</small><b>${fmtD(x.due)}</b></div>
          <label class="wkt"><input type="checkbox" id="wk-${x.key.replace(":","-")}" ${x.sub?`data-sub="${x.key}"`:`data-done="${x.key}"`}><span><span class="wtxt">${esc(x.text)}</span><span class="wcat" style="--cat:${catColor(x.cat)}"><span class="cdot"></span>${esc(x.cat)}</span></span></label>
          <span class="wko">${x.owner?who(x.owner):nobody}</span></div>`).join("")+(soon.length>8?`<div class="wkmore"><button class="btn small ghost" data-act="week-all">${weekAll?"Show Fewer":"Show "+(soon.length-8)+" More"}</button></div>`:""):`<p class="muted" style="margin:6px 0 0">Nothing is due in the next seven days.</p>`}
      </section>
    <div class="boardbar">
      <h2>Tracker</h2>
      <div class="seg" role="group" aria-label="Group tasks by">${[["category","Category"],["status","Status"],["owner","Owner"]].map(g=>`<button data-act="set-group" data-g="${g[0]}" aria-pressed="${by===g[0]}">${g[1]}</button>`).join("")}</div>
      ${sites.length>1?`<div class="pills" role="group" aria-label="Site">${[["","All Sites"]].concat(sites.map(s=>[s,s])).map(s=>`<button data-act="set-site" data-s="${esc(s[0])}" aria-pressed="${filt.site===s[0]}">${esc(s[1])}</button>`).join("")}</div>`:""}
      <div class="filters">${fsel("owner","Owner",owners,`<option value="__none" ${filt.owner==="__none"?"selected":""}>Needs an owner</option>`)}${fsel("ws","Category",allWorkstreams())}</div>
      <span class="grow"></span>
      <button class="btn" data-act="toggle-compact" aria-pressed="${compact}">${compact?"Full Cards":"Compact Cards"}</button>
      ${claudeMenu()}<button class="btn primary" data-act="new-item">${MS("add")}Add Task</button>
    </div>
    ${busy==="group"||busy==="cleanup"||busy==="changes"?thinking():""}${aiErr?`<div class="err">${esc(aiErr)}</div>`:""}
    ${by==="owner"?ownerView(items):`${(()=>{ const hid=cols.filter(c=>closed.includes(c)); return hid.length?`<div class="row colbar"><span class="muted sm">Collapsed:</span>${hid.map(c=>{ const col=items.filter(i=>by==="status"?i.status===c:(i.workstream||NOCAT)===c), n=by==="status"?col.length:col.filter(i=>i.status!=="Done").length; return `<button class="btn small" style="--cat:${by==="status"?"var(--line)":catColor(c)}" data-act="toggle-col" data-c="${esc(c)}" aria-label="Expand ${esc(c)}, ${n} ${by==="status"?"cards":"open"}">${by==="status"?"":`<span class="cdot"></span>`}${esc(c)} <span class="chip">${n}</span></button>`; }).join("")}</div>`:""; })()}<div class="board">${cols.filter(c=>!closed.includes(c)).map(c=>{
      const col=items.filter(i=>by==="status"?i.status===c:(i.workstream||NOCAT)===c).sort(srt);
      const openN=col.filter(i=>i.status!=="Done").length, count=by==="status"?String(col.length):openN+" open", x=rd[c], pc=x&&x.total?Math.round(x.done/x.total*100):0;
      return `<div class="col" style="--cat:${by==="status"?"var(--muted)":catColor(c)}" data-col="${esc(c)}"><div class="col-h"><div class="ch1"><span class="cdot"></span><h3>${esc(c).replace(/\//g,"/<wbr>")}</h3><span class="cnt">${count}</span><button class="btn small ghost cx" data-act="toggle-col" data-c="${esc(c)}" aria-label="Collapse ${esc(c)}" title="Collapse this column">&minus;</button></div>${by!=="status"&&x?`<div class="cbar" title="${x.done} of ${plural(x.total,"step")} done"><span><i style="width:${pc}%"></i></span><small>${pc}%</small></div>`:""}</div>${col.map(card).join("")||`<p class="muted sm" style="margin:4px">Nothing here.</p>`}</div>`;}).join("")}</div>`}
    <p class="muted sm" style="margin:0">This is the live tracker. ${by==="owner"?"Each list shows what one person or vendor still owes; tick a line when it is done.":by==="status"?"Drag a card to change its status.":"Drag a card to move it to another category."} Select a title to edit it. The workbook download is a snapshot.</p>
  </div>`;
}
function vDecisions(){
  const all=state.notes.filter(n=>n.kind==="decision"), cur=all.filter(n=>!n.superseded), cats=allWorkstreams(), NS="Not sorted yet";
  const names=cats.filter(c=>all.some(n=>n.category===c)).concat(all.some(n=>!n.category||!cats.includes(n.category))?[NS]:[]);
  const rk=state.risks.slice().sort((a,b)=>((a.status==="Closed")-(b.status==="Closed"))||((a.severity==="high"?0:1)-(b.severity==="high"?0:1)));
  return `<div class="stack">
    ${pendingApprovals().length?`<div class="card stack" style="border-left:3px solid var(--warn)"><h2>Waiting on Approval <span class="chip warn">${pendingApprovals().length}</span>${lateApprovals().length?` <span class="chip crit">${lateApprovals().length} late</span>`:""}</h2><p class="muted sm" style="margin:0">Set the date each approval is needed by: on the decision below, or on the quote in Budget.</p><div>${pendingApprovals().map(x=>`<div class="note"><span class="chip">${x.kind}</span><p>${esc(x.what)}</p>${byChip(x)}${x.who?who(x.who):`<span class="chip warn">No approver named</span>`}${x.kind==="Quote"?`<a class="btn small ghost" href="#budget">Open in Budget</a>`:""}</div>`).join("")}</div></div>`:""}
    <div class="card stack"><div class="row between"><div><h2>Risk Log</h2><p class="muted" style="margin:4px 0 0">${plural(openRisks().length,"open risk")}${state.risks.length-openRisks().length?", "+(state.risks.length-openRisks().length)+" closed":""}.${sample?" Claude adds to this as it reviews; nothing is cleared between calls. Risk Check reviews the whole event, adds owners and next steps, and closes what is resolved.":" Nothing is cleared between calls."}</p></div>${sample?aiButton("riskcheck","Risk Check",true):""}</div>
      ${busy==="riskcheck"?thinking():riskCheckHTML()}
      <div class="row"><input type="text" id="riskIn" placeholder="Add a gap or risk" style="flex:1;min-width:220px" aria-label="New risk"><select id="riskSev" aria-label="Severity" style="width:auto"><option>Medium</option><option>High</option></select><button class="btn primary" data-act="add-risk">Add Risk</button></div>
      ${(()=>{ const rkRow=r=>`<tr class="${r.status==="Closed"?"dim":""}">
        <td><textarea class="rkta" rows="2" id="rk-${r.id}-text" data-risk="${r.id}" data-k="text" aria-label="Risk">${esc(r.text)}</textarea>${r.basis==="playbook"?`<span class="chip gold rkbasis">From past events</span>`:""}</td>
        <td><select id="rk-${r.id}-sev" data-risk="${r.id}" data-k="severity" aria-label="Severity"><option value="high" ${r.severity==="high"?"selected":""}>High</option><option value="medium" ${r.severity!=="high"?"selected":""}>Medium</option></select></td>
        <td><input type="text" id="rk-${r.id}-owner" data-risk="${r.id}" data-k="owner" value="${esc(r.owner)}" list="rkPeople" aria-label="Owner"></td>
        <td><select id="rk-${r.id}-st" data-risk="${r.id}" data-k="status" aria-label="Status">${opt(["Open","Mitigated","Closed"],r.status)}</select></td>
        <td><textarea class="rkta" rows="2" id="rk-${r.id}-mit" data-risk="${r.id}" data-k="mitigation" aria-label="Mitigation or next step">${esc(r.mitigation)}</textarea></td>
        <td><button class="btn small ghost" data-act="del-risk" data-id="${r.id}">Remove</button></td></tr>`, tbl=list=>`<div class="scroll-x"><table class="edit"><thead><tr><th>Risk</th><th style="width:120px">Severity</th><th style="width:170px">Owner</th><th style="width:140px">Status</th><th>Mitigation or Next Step</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${list.map(rkRow).join("")}</tbody></table></div>`, op=rk.filter(r=>r.status!=="Closed"), cl=rk.filter(r=>r.status==="Closed");
        return rk.length?`${op.length?tbl(op):`<p class="muted" style="margin:0">No open risks.</p>`}${cl.length?`<details class="fold" data-fold="risks" ${folds.has("risks")?"open":""}><summary class="muted">Show ${plural(cl.length,"closed risk")}</summary>${tbl(cl)}</details>`:""}<datalist id="rkPeople">${people().map(p=>`<option value="${esc(p)}">`).join("")}</datalist>`:`<p class="muted" style="margin:0">No risks logged.</p>`; })()}</div>
    <div class="card stack"><div class="row between"><div><h2>Decisions</h2><p class="muted" style="margin:4px 0 0">${plural(cur.length,"current decision")}${all.length-cur.length?", "+(all.length-cur.length)+" replaced by later ones":""}.</p></div>${sample?aiButton("cleanup","Clean Up With Claude",false):""}</div>
      ${busy==="cleanup"?thinking():""}${aiErr?`<div class="err">${esc(aiErr)}</div>`:""}
      <div class="row"><input type="text" id="decIn" placeholder="Add a decision" style="flex:1;min-width:220px" aria-label="New decision"><select id="decCat" aria-label="Category" style="width:auto">${opt(cats,cats[0])}</select><button class="btn primary" data-act="add-decision">Add Decision</button></div></div>
    ${names.map(c=>{ const rows=all.filter(n=>c===NS?(!n.category||!cats.includes(n.category)):n.category===c).sort((x,y)=>(!!x.superseded)-(!!y.superseded));
      return `<div class="card"><div class="row between"><div class="cathead" style="--cat:${catColor(c)}"><span class="cdot"></span><h3>${esc(c)}</h3></div><span class="chip">${rows.filter(n=>!n.superseded).length} current</span></div>${(()=>{ const decRow=n=>`<div class="dec ${n.superseded?"sup":""}"><p>${esc(n.text)}${n.superseded?` <span class="chip" style="text-decoration:none">Replaced</span>`:""}</p><span class="chip">${esc((state.meetings.find(m=>m.id===n.meetingId)||{}).label||"")}</span>
        ${n.approval==="Waiting on approval"?`<span class="chip warn">Waiting on approval</span>`:n.approval==="Approved"?`<span class="chip ok">Approved</span>`:""}${n.approval?`<input type="text" id="dp-${n.id}" data-dappr="${n.id}" value="${esc(n.approver||"")}" placeholder="Approver" list="rkPeople" aria-label="Approver" style="width:130px;padding:4px 8px;font-size:.85rem">`:""}${n.approval==="Waiting on approval"?`<label class="f inl needby" for="dn-${n.id}">Needed by<input type="date" id="dn-${n.id}" data-dneed="${n.id}" value="${esc(isoDate(n.needBy))}"></label>`:""}
        ${rowMenu("More options for this decision",[mHead("Category"),...cats.map(c=>mBtn(`data-act="dec-cat" data-id="${n.id}" data-c="${esc(c)}"`,esc(c),n.category===c)),...(!n.category||!cats.includes(n.category)?[mBtn(`data-act="dec-cat" data-id="${n.id}" data-c=""`,NS,true)]:[]),"<hr>",mHead("Approval"),...[["","No approval needed"],["Waiting on approval","Needs approval"],["Approved","Approved"]].map(([v,t])=>mBtn(`data-act="dec-app" data-id="${n.id}" data-v="${v}"`,t,(n.approval||"")===v)),"<hr>",mBtn(`data-act="toggle-sup" data-id="${n.id}"`,n.superseded?"Restore as current":"Mark as replaced")])}<button class="btn small ghost" data-act="del-note" data-id="${n.id}">Remove</button></div>`, cu=rows.filter(n=>!n.superseded), sp=rows.filter(n=>n.superseded), fk="dec-"+c; return cu.map(decRow).join("")+(sp.length?`<details class="fold" data-fold="${esc(fk)}" ${folds.has(fk)?"open":""}><summary class="muted">Show ${plural(sp.length,"replaced decision")}</summary>${sp.map(decRow).join("")}</details>`:""); })()}</div>`; }).join("")||`<div class="card"><p class="muted" style="margin:0">No decisions yet. ${sample?"Claude records them as it reviews each section, or add one above.":"Add one above."}</p></div>`}
  </div>`;
}
function vRos(){
  const rows=state.runOfShow;
  if(dayOf){
    const list=rows.map((r,i)=>({r,i})).filter(x=>(x.r.day||"Event day")===dayPick&&(!daySite||x.r.site===daySite||x.r.site==="All Offices"||!x.r.site)).sort((a,b)=>tmin(a.r.time)-tmin(b.r.time));
    const dn=list.filter(x=>x.r.done).length;
    return `<div class="stack dayof"><div class="card stack"><div class="row between"><div><h3>Day-of Mode</h3><h2>${esc(dayPick)}</h2></div><div class="row"><select id="dayPick" data-daypick aria-label="Day" style="width:auto">${opt(ROSDAYS,dayPick)}</select><select id="daySite" data-daysite aria-label="Site" style="width:auto"><option value="">All sites</option>${opt(SITES.slice(0,4),daySite)}</select><button class="btn" data-act="toggle-dayof">Back to Editing</button></div></div>
      <div class="row"><strong>${dn} of ${list.length} done</strong><div class="progress"><i style="width:${list.length?Math.round(dn/list.length*100):0}%"></i></div></div>
      <div>${list.map(x=>`<label class="line ${x.r.done?"done":""}"><input type="checkbox" id="rd-${x.r.id}" data-rosdone="${x.i}" ${x.r.done?"checked":""}><span class="tm">${esc(x.r.time||"")}</span><span style="flex:1"><span class="wh">${esc(x.r.item)}</span><br><span class="muted sm">${esc([x.r.owner,x.r.site,x.r.dur?x.r.dur+" min":"",x.r.notes].filter(Boolean).join(" · "))}</span></span></label>`).join("")||`<p class="muted">Nothing scheduled for this day.</p>`}</div></div>
      <div class="card stack"><h2>Issues Log</h2><p class="muted sm" style="margin:0">Note anything that goes wrong as it happens. Each entry is time-stamped and goes into the workbook.</p>
      <div class="row"><input type="text" id="issIn" placeholder="What happened?" style="flex:1;min-width:200px" aria-label="Issue"><button class="btn primary" data-act="add-issue">Log It</button></div>
      <div>${state.issues.slice().reverse().map(x=>`<div class="note"><span class="chip">${esc(x.time)}</span><p>${esc(x.text)}</p><button class="btn small ghost" data-act="del-issue" data-id="${x.id}">Remove</button></div>`).join("")}</div></div></div>`;
  }
  sortRos();
  const cols=7, row=(r,i)=>`<tr>
      <td><input type="text" id="r-${r.id}-time" data-row="runOfShow" data-i="${i}" data-k="time" value="${esc(r.time)}" placeholder="Add time" aria-label="Time"></td>
      <td><input type="text" inputmode="numeric" id="r-${r.id}-dur" data-row="runOfShow" data-i="${i}" data-k="dur" value="${esc(r.dur||"")}" aria-label="Minutes" style="min-width:0"></td>
      <td><textarea class="rkta nl" rows="1" id="r-${r.id}-item" data-row="runOfShow" data-i="${i}" data-k="item" aria-label="What happens">${esc(r.item)}</textarea></td>
      <td><input type="text" id="r-${r.id}-owner" data-row="runOfShow" data-i="${i}" data-k="owner" value="${esc(r.owner)}" list="peopleList" aria-label="Owner"></td>
      <td><select id="r-${r.id}-site" data-row="runOfShow" data-i="${i}" data-k="site" aria-label="Site"><option value=""></option>${opt(SITES,r.site)}</select></td>
      <td><textarea class="rkta nl" rows="1" id="r-${r.id}-notes" data-row="runOfShow" data-i="${i}" data-k="notes" aria-label="Notes">${esc(r.notes)}</textarea></td>
      <td><div class="row" style="flex-wrap:nowrap;gap:2px">${rowMenu("More options for this line",[mHead("Move to"),...ROSDAYS.map(d=>mBtn(`data-act="ros-day" data-i="${i}" data-day="${esc(d)}"`,esc(d),(r.day||"Event day")===d))])}<button class="btn small ghost" data-act="del-row" data-list="runOfShow" data-i="${i}">Remove</button></div></td></tr>`;
  const days=ROSDAYS.map(d=>({d,list:rows.map((r,i)=>({r,i})).filter(x=>(x.r.day||"Event day")===d)}));
  return `<div class="card stack"><div class="row between"><h2>Run of Show</h2><div class="row">${aiButton("ros",rows.length?"Suggest More With Claude":"Draft With Claude",false)}${rows.length?`<button class="btn" data-act="toggle-dayof">Day-of Mode</button>`:`<button class="btn primary" data-act="add-ros" data-day="Event day">Add Line</button>`}</div></div>
    <p class="muted" style="margin:0;max-width:65ch">Lines stay in time order under each day: load-in, AV test, doors, program, teardown. Day-of Mode turns it into a tick-off list with an issues log.</p>
    ${busy==="ros"?thinking():""}${aiErr?`<div class="err">${esc(aiErr)}</div>`:""}
    ${rows.length?`<div class="scroll-x"><table class="edit"><thead><tr><th>Time</th><th>Mins</th><th>What Happens</th><th>Owner</th><th>Site</th><th>Notes</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${days.map(g=>`<tr><td class="rosday" colspan="${cols}"><div class="row between"><h3>${esc(g.d)} <span class="chip">${plural(g.list.length,"line")}</span></h3><button class="btn small" data-act="add-ros" data-day="${esc(g.d)}">Add Line</button></div></td></tr>${g.list.map(x=>row(x.r,x.i)).join("")||`<tr><td class="rosnone" colspan="${cols}">Nothing on this day yet.</td></tr>`}`).join("")}</tbody></table></div><datalist id="peopleList">${people().map(p=>`<option value="${esc(p)}">`).join("")}</datalist>`:`<p class="muted" style="margin:0">Nothing scheduled yet.</p>`}
  </div>`;
}
function budgetSum(){
  const t=budgetTotals(), tg=num(state.budgetTarget), left=tg-t.total;
  return `<div><b>${usd0(t.amt)}</b><span>Vendor prices</span></div><div><b>${usd0(t.iwg)}</b><span>Service fees</span></div><div><b>${usd0(t.total)}</b><span>Total to client</span></div><div><b>${usd0(t.approved)}</b><span>Approved so far</span></div>${tg?`<div><b style="color:${left<0?"var(--crit)":"var(--ok)"}">${usd0(Math.abs(left))}</b><span>${left<0?"Over budget":"Left in budget"}</span></div>`:""}`;
}
function vBudget(){
  const QS=["Quote requested","Quote received","Sent for approval","Approved","Declined"];
  return `<div class="stack"><div class="card stack"><div class="row between"><div><h2>Budget and Quotes</h2><p class="muted" style="margin:4px 0 0;max-width:70ch">Enter each vendor price including tax. The service fee is added to every quote; a quote can skip it or use its own rate from its menu. Approved quotes keep the rate they were approved with.</p></div>
      <div class="row" style="align-items:flex-end"><label class="f" for="bgTarget" style="min-width:200px">Budget for this event<input type="text" inputmode="decimal" id="bgTarget" data-bgtarget value="${esc(state.budgetTarget)}" placeholder="15000"></label><label class="f" for="feePct" style="width:120px">Service fee %<input type="text" inputmode="decimal" id="feePct" data-feepct value="${esc(state.feePct)}" placeholder="10"></label></div></div>
      <hr class="rule"><div class="sum" id="bgSum">${budgetSum()}</div></div>
    <div class="card stack"><div class="row between"><h2>Quotes</h2><button class="btn primary" data-act="add-quote">Add Quote</button></div>
    ${state.quotes.length?`<div class="scroll-x"><table class="edit bgt"><thead><tr><th>Vendor</th><th>What For</th><th>Site</th><th>Price Incl. Tax</th><th>Total With Fee</th><th>Status</th><th>Approver and Date Needed</th><th><span class="sr-only">Actions</span></th></tr></thead><tbody>${state.quotes.map((q,i)=>{ const c=quoteCalc(q); return `<tr class="${q.status==="Declined"?"dim":""}">
      <td><input type="text" id="qt-${q.id}-vendor" data-row="quotes" data-i="${i}" data-k="vendor" value="${esc(q.vendor)}" list="bgPeople" aria-label="Vendor"></td>
      <td><textarea class="rkta nl" rows="1" id="qt-${q.id}-desc" data-row="quotes" data-i="${i}" data-k="desc" aria-label="What for">${esc(q.desc)}</textarea></td>
      <td><select id="qt-${q.id}-site" data-row="quotes" data-i="${i}" data-k="site" aria-label="Site"><option value=""></option>${opt(SITES,q.site)}</select></td>
      <td><input type="text" inputmode="decimal" id="qt-${q.id}-amount" data-row="quotes" data-i="${i}" data-k="amount" value="${esc(q.amount)}" aria-label="Price including tax"></td>
      <td><span class="money" id="bt-${q.id}">${usd(c.total)}</span>${q.feeMode==="custom"?`<span class="fee qfee"><input type="text" inputmode="decimal" id="qt-${q.id}-iwgPct" data-row="quotes" data-i="${i}" data-k="iwgPct" value="${esc(q.iwgPct)}" aria-label="Service fee percent for this quote">% fee</span>`:`<span class="muted sm qfee" id="bf-${q.id}">${q.feeMode==="none"?"No fee":feeOf(q)+"% fee"}</span>`}</td>
      <td><select id="qt-${q.id}-status" data-row="quotes" data-i="${i}" data-k="status" aria-label="Status">${opt(QS,q.status)}</select></td>
      <td><div class="apr"><input type="text" id="qt-${q.id}-approver" data-row="quotes" data-i="${i}" data-k="approver" value="${esc(q.approver)}" list="bgPeople" placeholder="Approver" aria-label="Approver"><input type="date" id="qt-${q.id}-needBy" data-row="quotes" data-i="${i}" data-k="needBy" value="${esc(isoDate(q.needBy))}" aria-label="Approval needed by">${q.status==="Sent for approval"?(!isoDate(q.needBy)?`<span class="chip warn">No date</span>`:q.needBy<todayISO()?`<span class="chip crit">Late</span>`:""):""}</div></td>
      <td><div class="row" style="flex-wrap:nowrap;gap:2px">${rowMenu("More options for this quote",[mHead("Service fee"),mBtn(`data-act="q-fee" data-i="${i}" data-m=""`,`Event rate (${esc(state.feePct||"0")}%)`,!q.feeMode),mBtn(`data-act="q-fee" data-i="${i}" data-m="custom"`,"Its own rate",q.feeMode==="custom"),mBtn(`data-act="q-fee" data-i="${i}" data-m="none"`,"No fee",q.feeMode==="none")])}<button class="btn small ghost" data-act="del-row" data-list="quotes" data-i="${i}">Remove</button></div></td></tr>`; }).join("")}</tbody></table></div><datalist id="bgPeople">${people().map(p=>`<option value="${esc(p)}">`).join("")}</datalist>`:`<p class="muted" style="margin:0">No quotes yet.</p>`}</div></div>`;
}
function vExport(){
  const r=state.recap;
  return `<div class="stack">
    <div class="card stack"><h2>Excel Event Workbook</h2>
      <p class="muted" style="margin:0">A snapshot of everything here, to attach to your invite reply. Formatted tabs: Event Overview, Q and A, Action Items, By Owner, Risks, Change Log, Run of Show, Budget, Issues Log, Wrap-Up, Contacts, Decisions, Open Questions, Notes, Meeting Log.</p>
      <div class="row">${downloads?`<button class="btn primary" data-act="xlsx">Download the Workbook</button>`:`<span class="muted sm">Downloads are not available in this view. Open the artifact in Claude to export.</span>`}<span class="err" id="xErr"></span></div></div>
    <div class="card stack recap"><h2>Recap for the Meeting Invite Reply</h2>
      ${busy==="recap"?thinking():""}
      ${sample?`<div class="row">${aiButton("recap",r.concise?"Redraft the Recap":"Draft the Recap",true)}${aiErr&&busy===""?`<span class="err">${esc(aiErr)}</span>`:""}</div>`:""}
      ${!sample||r.concise||r.detailed?`<label class="f" for="r-subject">Subject<input type="text" id="r-subject" data-recap="subject" value="${esc(r.subject)}"></label>
      <div class="grid2">
        <div class="stack"><div class="row between"><h3>Professional and Concise</h3><button class="btn small" data-act="copy" data-id="r-concise">Copy</button></div><textarea id="r-concise" data-recap="concise">${esc(r.concise)}</textarea></div>
        <div class="stack"><div class="row between"><h3>More Detailed</h3><button class="btn small" data-act="copy" data-id="r-detailed">Copy</button></div><textarea id="r-detailed" data-recap="detailed">${esc(r.detailed)}</textarea></div>
      </div>`:`<p class="muted" style="margin:0">Claude drafts two versions from this call's answers, decisions and action items.</p>`}</div>
    <details class="card hc" id="bkCard" ${bkOpen?"open":""}><summary><h2 class="hcT">Backup, Restore and Start Over</h2></summary><div class="stack">
      <p class="muted" style="margin:0;max-width:65ch">A restore point is kept automatically for each day you open this event, up to ten. You can also save a backup file.</p>
      <div class="row">${downloads?`<button class="btn" data-act="backup">Download a Backup File</button>`:""}<label class="btn" for="bkFile" style="cursor:pointer">Restore From a Backup File<input type="file" id="bkFile" accept=".json,application/json" style="position:absolute;width:1px;height:1px;opacity:0"></label></div>
      ${restorePoints.length?`<div><h3 style="margin-bottom:6px">Restore Points</h3>${restorePoints.map(id=>`<div class="note"><p>Start of ${fmtDate(id)}</p><button class="btn small" data-act="restore-point" data-id="${id}">Restore</button></div>`).join("")}</div>`:""}
      <h3>Start Over</h3><p class="muted" style="margin:0;max-width:65ch">Clears the calls, questions, notes, action items and changes, for example after a practice run. The brief and contacts are kept.</p><div class="row"><button class="btn" data-act="start-over">Start Over</button></div></div></details>
  </div>`;
}
function vWrapup(){
  return `<div class="stack">
    <div class="card stack"><div class="row between"><div><h2>After the Event</h2><p class="muted" style="margin:4px 0 0;max-width:65ch">${sample?"Capture what happened while it is fresh. Claude can turn this, the issues log, the risks and the budget into a wrap-up report.":"Capture what happened while it is fresh. It goes into the Wrap-Up tab of the workbook."}</p></div>${state.closed?`<button class="btn primary" data-act="reopen">Reopen the Event</button>`:`<button class="btn" data-act="close-event">Close the Event</button>`}</div>
      <div class="grid2">${[["well","What went well"],["change","What to change next time"],["feedback","Client and attendee feedback"],["attendance","Final attendance"]].map(k=>`<label class="f" for="w-${k[0]}">${k[1]}<textarea id="w-${k[0]}" data-wrap="${k[0]}">${esc(state.wrap[k[0]])}</textarea></label>`).join("")}</div>
      ${busy==="wrap"?thinking():""}
      ${sample||state.wrap.report?`<div class="row">${aiButton("wrap",state.wrap.report?"Redraft the Wrap-Up Report":"Draft the Wrap-Up Report",false)}${state.wrap.report?`<button class="btn small" data-act="copy" data-id="w-report">Copy</button>`:""}</div>`:""}
      ${state.wrap.report?`<textarea id="w-report" data-wrap="report" style="min-height:260px" aria-label="Wrap-up report">${esc(state.wrap.report)}</textarea>`:""}</div>
${sample||state.lessons||playbook.text?`
    <div class="card stack"><div><h2>Lessons for the Playbook</h2><p class="muted" style="margin:4px 0 0;max-width:70ch">The playbook is what Claude carries from one event to the next: lead times, questions worth always asking, who usually owns what, known risks. Draft this event's lessons, edit them until they are right, then tick the box. In a chat, ask Claude to "learn from this event" and it adds them to the playbook for every future event.</p></div>
      ${busy==="lessons"?thinking():""}
      <div class="row">${aiButton("lessons",state.lessons?"Redraft the Lessons":"Draft This Event's Lessons",false)}</div>
      ${state.lessons!==undefined&&state.lessons!==""?`<textarea id="lsText" data-lessons style="min-height:220px" aria-label="Lessons from this event">${esc(state.lessons)}</textarea>
      <label class="sub" style="font-size:1rem"><input type="checkbox" id="lsOk" data-lessonsok ${state.lessonsApproved?"checked":""}><span>These lessons are correct and ready to add to the playbook</span></label>`:""}
      <details><summary class="muted">${playbook.text?"What Claude has learned so far"+(playbook.updatedAt?", updated "+esc(fmtDate(playbook.updatedAt.slice(0,10))):""):"The playbook is empty for this event"}${playbook.text.length>PB_MAX?` <span class="chip crit pbflag">Too long</span>`:playbook.text.length>PB_MAX-1500?` <span class="chip warn pbflag">Nearly full</span>`:""}</summary>${playbook.text?`<p class="sm pbsize" style="margin:12px 0 0">${playbook.text.length>PB_MAX?`<span class="chip crit">Too long</span> Claude reads the first ${PB_MAX.toLocaleString("en-US")} characters. The last ${(playbook.text.length-PB_MAX).toLocaleString("en-US")} are not seen. Ask Claude in a chat to shorten the playbook.`:playbook.text.length>PB_MAX-1500?`<span class="chip warn">Nearly full</span> ${playbook.text.length.toLocaleString("en-US")} of ${PB_MAX.toLocaleString("en-US")} characters Claude can read. Ask Claude in a chat to tighten it before adding more.`:`<span class="muted">${playbook.text.length.toLocaleString("en-US")} of ${PB_MAX.toLocaleString("en-US")} characters Claude can read.</span>`}</p><pre style="white-space:pre-wrap;font-family:inherit;font-size:.95rem;margin:12px 0 0">${esc(playbook.text)}</pre>`:`<p class="muted sm">Nothing has been learned yet, or this copy was made before the playbook existed. Ask Claude in a chat to update this event's planner.</p>`}</details></div>
`:""}
    <div class="card stack"><h2>Save for Next Time</h2><p class="muted" style="margin:0;max-width:65ch">One file carries this event forward: its questions, tasks, run of show and contacts, plus what to change next time${sample?" and the lessons once you tick them as correct":""}. On a new event, load it from the Event Brief under Start From a Past Event. Due dates shift to the new date. Answers, decisions and notes stay with this event.</p>
      <div class="row">${downloads?`<button class="btn" data-act="template">Download for Next Time</button>`:`<span class="muted sm">Downloads are not available in this view.</span>`}</div></div>
  </div>`;
}

/* ---------- dialogs ---------- */
let draftSubs=[];
function drawSubs(){ const el=document.getElementById("dsList"); if(!el)return;
  el.innerHTML=draftSubs.map((x,k)=>`<div class="subrow"><input type="checkbox" id="ds-${k}-done" data-ds="${k}" data-k="done" ${x.done?"checked":""} aria-label="Done">
    <input type="text" id="ds-${k}-text" data-ds="${k}" data-k="text" value="${esc(x.text)}" placeholder="Step" aria-label="Step">
    <input type="text" id="ds-${k}-owner" data-ds="${k}" data-k="owner" value="${esc(x.owner)}" placeholder="Owner" list="ownList" aria-label="Step owner">
    <input type="date" id="ds-${k}-due" data-ds="${k}" data-k="due" value="${esc(x.due)}" aria-label="Step due date">
    <button class="btn small ghost" type="button" data-act="del-ds" data-i="${k}">Remove</button></div>`).join("")||`<p class="muted sm" style="margin:0">No steps yet.</p>`; }
function openItem(id){
  const isNew=!id; const i=isNew?{id:uid(),task:"",why:"",owner:"",site:"",workstream:"",priority:"Medium",due:"",status:"Not Started",notes:""}:state.items.find(x=>x.id===id);
  if(!i)return; const d=$("#dlg");
  d.innerHTML=`<form class="stack" id="itemForm" novalidate><h2>${isNew?"New Action Item":"Action Item"}</h2>
    <label class="f" for="i-task">Action item<input type="text" id="i-task" value="${esc(i.task)}" placeholder="Confirm catering headcount for the north office" aria-describedby="i-task-err"><span class="err" id="i-task-err"></span></label>
    <label class="f" for="i-why">What it is for<input type="text" id="i-why" value="${esc(i.why)}" placeholder="The caterer needs final numbers a week before the event"></label>
    <div class="grid2">
      <label class="f" for="i-owner">Owner<input type="text" id="i-owner" list="ownList" value="${esc(i.owner)}"><datalist id="ownList">${people().map(p=>`<option value="${esc(p)}">`).join("")}</datalist></label>
      <label class="f" for="i-site">Site<select id="i-site"><option value=""></option>${opt(SITES,i.site)}</select></label>
      <label class="f" for="i-ws">Category<input type="text" id="i-ws" list="wsList" value="${esc(i.workstream)}"><datalist id="wsList">${allWorkstreams().map(w=>`<option value="${esc(w)}">`).join("")}</datalist></label>
      <label class="f" for="i-pri">Priority<select id="i-pri">${opt(PRIORITIES,i.priority)}</select></label>
      <label class="f" for="i-due">Due date<input type="date" id="i-due" value="${esc(i.due)}"></label>
      <label class="f" for="i-status">Status<select id="i-status">${opt(STATUSES,i.status)}</select></label>
    </div>
    <div class="stack" style="gap:8px"><div class="row between"><h3>Steps</h3><button class="btn small" type="button" data-act="add-ds">Add Step</button></div><div class="stack" style="gap:6px" id="dsList"></div></div>
    <label class="f" for="i-notes">Running notes<textarea id="i-notes">${esc(i.notes)}</textarea></label>
    <div class="row between"><div class="row"><button class="btn primary" type="submit">${i.proposed?"Save and Approve":"Save"}</button><button class="btn" type="button" data-act="close-dlg">Cancel</button></div>${isNew?"":`<button class="btn ghost" type="button" data-act="del-item" data-id="${i.id}">Delete</button>`}</div></form>`;
  draftSubs=subs(i).map(x=>Object.assign({},x)); drawSubs();
  $("#itemForm").addEventListener("input",e=>{ const t=e.target; if(t.dataset.ds!==undefined){ const x=draftSubs[+t.dataset.ds]; if(x)x[t.dataset.k]=t.type==="checkbox"?t.checked:t.value; } });
  $("#itemForm").addEventListener("change",e=>{ const t=e.target; if(t.dataset.ds!==undefined&&t.type==="checkbox"){ const x=draftSubs[+t.dataset.ds]; if(x)x.done=t.checked; } });
  $("#itemForm").addEventListener("submit",e=>{e.preventDefault();
    const v=k=>$("#i-"+k).value.trim();
    if(!v("task")){ $("#i-task-err").textContent="Enter the action item."; $("#i-task").focus(); return; }
    Object.assign(i,{task:v("task"),why:v("why"),owner:v("owner"),site:v("site"),workstream:v("ws"),priority:v("pri"),due:v("due"),status:v("status"),notes:v("notes")});
    const hadSubs=JSON.stringify(subs(i).map(x=>x.done)); i.subtasks=draftSubs.filter(x=>x.text.trim()).map(x=>({id:x.id,text:x.text.trim(),owner:(x.owner||"").trim(),due:x.due||"",done:!!x.done}));
    if(JSON.stringify(i.subtasks.map(x=>x.done))!==hadSubs)syncStatus(i);
    delete i.proposed; delete i.isNew; delete i.updated; if(isNew)state.items.push(i);
    if(i.workstream&&!state.workstreams.includes(i.workstream))state.workstreams.push(i.workstream);
    d.close(); touch(); render(); });
  d.showModal();
}
function openReset(){
  const d=$("#dlg");
  d.innerHTML=`<div class="stack"><h2>Start over?</h2><p style="margin:0">This clears every question, answer, note, action item, change, call and the run of show for this event. The event brief and contacts stay. Download the workbook first if you want a record.</p>
    <div class="row"><button class="btn primary" type="button" id="resetGo">Clear and Start Over</button><button class="btn" type="button" data-act="close-dlg">Cancel</button></div></div>`;
  $("#resetGo").addEventListener("click",()=>{ d.close(); withUndo("Event cleared. The brief and contacts were kept.",()=>{ const b=blank(); b.brief=state.brief; b.contacts=state.contacts; b.contactsMoved=true; b.workstreams=DEFAULT_WS.slice(); b.groupBy=state.groupBy; b.compact=state.compact; b.rev=state.rev; state=b; pending.clear(); lastReview=""; }); location.hash="brief"; });
  d.showModal();
}
function openRestore(getState,label){
  const d=$("#dlg");
  d.innerHTML=`<div class="stack"><h2>Restore this event?</h2><p style="margin:0">Everything here will be replaced with ${esc(label)}. You can undo straight afterwards.</p><div class="err" id="rsErr"></div>
    <div class="row"><button class="btn primary" type="button" id="rsGo">Restore</button><button class="btn" type="button" data-act="close-dlg">Cancel</button></div></div>`;
  $("#rsGo").addEventListener("click",async()=>{ let st=null; try{ st=await getState(); }catch(e){} if(!st||!st.brief||!Array.isArray(st.meetings)){ $("#rsErr").textContent="That backup could not be read."; return; } d.close(); const rev=state.rev; withUndo("Event restored.",()=>{ adopt(st); state.rev=rev; }); });
  d.showModal();
}
function openQ(id){
  const q=state.questions.find(x=>x.id===id); if(!q)return; const d=$("#dlg");
  d.innerHTML=`<form class="stack" id="qForm" novalidate><h2>Edit Question</h2>
    <label class="f" for="e-text">Question<textarea id="e-text" aria-describedby="e-text-err">${esc(q.text)}</textarea><span class="err" id="e-text-err"></span></label>
    <div class="row"><button class="btn primary" type="submit">Save</button><button class="btn" type="button" data-act="close-dlg">Cancel</button></div></form>`;
  $("#qForm").addEventListener("submit",e=>{e.preventDefault(); const t=$("#e-text").value.trim(); if(!t){ $("#e-text-err").textContent="Enter the question."; return; } q.text=t; d.close(); touch(); render(); });
  d.showModal();
}

function openChanges(){
  const d=$("#dlg");
  d.innerHTML=`<form class="stack" id="chgForm" novalidate><h2>What changed?</h2>
    <p class="muted" style="margin:0">Type everything that has changed since the last call, in your own words. Claude Opus logs each change and updates the action items to match: owners, due dates, wording, status, plus anything new or no longer needed.</p>
    <label class="f" for="chgAll">Changes<textarea id="chgAll" style="min-height:200px" aria-describedby="chgAll-err" placeholder="Headcount for the north office is now 140. Invite goes out two weeks before instead of one. Catering is confirmed, so no need to chase the menu. Tom takes over signage.">${esc(changeDraft)}</textarea><span class="err" id="chgAll-err"></span></label>
    <div class="row"><button class="btn primary" type="submit">Update the Tracker</button><button class="btn" type="button" data-act="close-dlg">Cancel</button></div></form>`;
  $("#chgAll").addEventListener("input",e=>{changeDraft=e.target.value;});
  $("#chgForm").addEventListener("submit",e=>{e.preventDefault(); if(changeDraft.trim().length<5){ $("#chgAll-err").textContent="Type what changed first."; return; } d.close(); applyChanges(); });
  d.showModal();
}
/* ---------- Claude ---------- */
function context(){
  const m=curMeeting();
  return `You are the planning brain inside an event planning tool used by a workplace manager who plans events for a corporate client. The planner leads the planning call, shares this screen with the client and vendors, and types answers live. The client expects thorough planning. Everything you return appears on that shared screen, so word it professionally and neutrally, and never blame a person or vendor.
Site codes: HQ = Main office, NTH = North office, STH = South office, EST = East office, "All Offices" = every site.
Workstreams in use: ${allWorkstreams().join(", ")}.
Today is ${todayISO()}. This call: ${m.label} (call ${meetingIdx(m.id)+1} of ${state.meetings.length}), dated ${m.date}.
EVENT BRIEF: ${JSON.stringify(state.brief)}
CONTACTS AND VENDORS: ${JSON.stringify(state.contacts.map(c=>({name:c.name,org:c.org,role:c.role,site:c.site})))}
${eventDate()?"DAYS UNTIL THE EVENT: "+daysBetween(todayISO(),eventDate()):""}
BUDGET (from the Budget tab): ${budgetForClaude()}
RUN OF SHOW: ${state.runOfShow.length?JSON.stringify(state.runOfShow.map(r=>({day:r.day||"Event day",time:r.time,length:r.dur||"",item:r.item,owner:r.owner,site:r.site}))):"none drafted yet"}
${state.pastLessons?`LESSONS CARRIED FROM A PAST EVENT (the planner loaded these; use them like the playbook, and today's facts win):
"""
${String(state.pastLessons).slice(0,6000)}
"""
`:""}${playbook.text?`EVENT PLAYBOOK, built from earlier events. Use it to ask sharper questions, set realistic lead times, name the usual owners and spot known risks. Where today's brief, answers or notes differ, they win:
"""
${playbook.text.slice(0,PB_MAX)}
"""`:""}
Write plainly and do not use em dashes.`;
}
function parseJSON(text){ const a=text.indexOf("{"),b=text.lastIndexOf("}"); if(a<0||b<=a)throw new Error("Claude's reply could not be read. Try again."); return JSON.parse(text.slice(a,b+1)); }
/* Claude Opus 5.5 on every call: medium effort for the live section review (speed on a call), high effort for everything else. */
const EFFORT={"ai-update":"medium"};
async function ask(prompt){
  const effort=EFFORT[busy]||"high";
  const res=await sample(prompt,{model:MODEL,modelTier:"complex",effort:effort,cache:false});
  const ma=res&&res.modelApplied, name=ma?String(ma.model||ma.name||(typeof ma==="string"?ma:"")):"", eff=ma&&ma.effort?String(ma.effort):"";
  modelUsed=name?prettyModel(name)+(eff?" · "+eff+" effort":""):"";
  state.lastModel={model:name||"not reported",effort:eff||"not reported",asked:MODEL+", "+effort,task:busy,at:new Date().toISOString()};
  if(name&&!/opus/i.test(name))setTimeout(()=>toast("Heads up: this run used "+name+", not Claude Opus. Opus may not be available on your plan right now."),50);
  return parseJSON(res.text||"");
}
async function runAI(act,fn){
  if(!sample||busy)return false; busy=act; aiErr=""; tIdx=0; render(); let ok=true;
  try{ await fn(); touch(); }
  catch(e){ ok=false; const c=e&&e.code; aiErr=c==="rate_limited"?"Claude is busy. Wait a minute and try again.":c==="not_granted"?"Claude was not allowed to run in this view.":(e&&e.message)||"Claude could not finish. Try again."; }
  busy=""; render(); return ok;
}
const norm=t=>String(t||"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
function addDecision(d,m,src){ const t=d&&typeof d==="object"?d.text:d, c=d&&typeof d==="object"?d.category:""; if(!t||state.notes.some(n=>n.kind==="decision"&&norm(n.text)===norm(t)))return 0; state.notes.push({id:uid(),text:String(t),kind:"decision",category:c?String(c):"",meetingId:m.id,source:src}); return 1; }
function addProposed(a,m){ if(!a||!a.task||state.items.some(i=>norm(i.task)===norm(a.task)||subs(i).some(z=>norm(z.text)===norm(a.task))))return 0; state.items.push({id:uid(),task:String(a.task),why:a.why||"",owner:a.owner||"",site:SITES.includes(a.site)?a.site:"",workstream:a.workstream||"",priority:PRIORITIES.includes(a.priority)?a.priority:"Medium",due:/^\d{4}-\d{2}-\d{2}$/.test(a.due||"")?a.due:"",status:"Not Started",notes:"",isNew:true,meetingId:m.id}); addSubs(state.items[state.items.length-1],a.subtasks); return 1; }
const subs=i=>i.subtasks||[];
const okDate=d=>/^\d{4}-\d{2}-\d{2}$/.test(d||"");
function addSubs(i,arr){ let n=0; (arr||[]).forEach(x=>{ const t=typeof x==="string"?x:x&&x.text; if(!t||subs(i).some(z=>norm(z.text)===norm(t)))return; (i.subtasks=subs(i)).push({id:uid(),text:String(t),owner:(x&&x.owner)||"",due:okDate(x&&x.due)?x.due:"",done:false}); n++; }); if(n&&i.status==="Done")i.status="In Progress"; return n; }
function addToExisting(list){ let n=0; (list||[]).forEach(u=>{ const i=u&&state.items.find(x=>x.id===u.id); if(i){ const k=addSubs(i,u.subtasks); if(k){ n+=k; i.updated=true; } } }); return n; }
function syncStatus(i){ const sb=subs(i); if(!sb.length)return; const d=sb.filter(x=>x.done).length; if(d===sb.length)i.status="Done"; else if(d>0&&i.status==="Not Started")i.status="In Progress"; else if(d<sb.length&&i.status==="Done")i.status="In Progress"; }
const trackerForClaude=()=>liveItems().map(i=>({id:i.id,task:i.task,owner:i.owner,site:i.site,workstream:i.workstream,due:i.due,status:i.status,subtasks:subs(i).map(x=>({sid:x.id,text:x.text,owner:x.owner,due:x.due,done:x.done}))}));
function addChange(t,src){ if(!t||state.changes.some(c=>norm(c.text)===norm(t)))return 0; state.changes.push({id:uid(),text:String(t),meetingId:state.currentMeeting,date:todayISO(),source:src||"manual"}); return 1; }
const ITEM_RULES=`Keep the tracker short: prefer a few broad tasks, each with a checklist of subtasks, over many small tasks. A new action item may carry "subtasks":[{"text":"","owner":"","due":""}] for its steps. If a step belongs under a task already on the tracker, do not create a new item; put it in "add_subtasks":[{"id":"existing task id","subtasks":[{"text":"","owner":"","due":""}]}] instead. Each action item: task is short and starts with a verb. "why" is one short line saying what it is for. Owner is a person or vendor named in the answers, notes, contacts or brief; leave it empty if nobody was named. Site is one of HQ, NTH, STH, EST, All Offices, or empty. Workstream from the list in use, or a new short one if none fits. Priority is Urgent, Important, Medium or Low. Due is YYYY-MM-DD, set sensibly before the event date; empty if there is no basis.`;
const buildQuestions=()=>{
  const b=state.brief;
  if(!b.name.trim()||(!b.date&&!b.sites.length)){ briefErr="Add the event name, and either the date or at least one site, so the questions fit this event."; render(); const e=$("#b-name"); if(e&&!b.name.trim())e.focus(); return; }
  briefErr="";
  return runAI("build-questions",async()=>{
    const existing=state.questions.map(q=>q.text);
    const j=await ask(`${context()}
${existing.length?"QUESTIONS ALREADY ON THE LIST (do not repeat): "+JSON.stringify(existing):""}
Write the questions the planner should ask on the planning call for this specific event. Tailor them to the event type, sites, headcount, contacts and what is already known. Do not ask what the brief already answers. Cover only what applies, for example: goals and format, run of show, per-site headcount, rooms and space, AV, production and broadcast, catering, decor, comms and invites, security and badging, budget and approvals, vendors, day-of staffing, contingency. Each question is one clear thing the planner can read aloud. Group them into 5 to 8 sections with short names; the call goes through one section at a time, in order. Aim for 15 to 25 questions in total.
Return only JSON: {"questions":[{"section":"short section name","text":"the question"}]}`);
    let n=0; (j.questions||[]).forEach(q=>{ if(q&&q.text){ n++; state.questions.push({id:uid(),section:q.section&&q.section!==FU?String(q.section):"General",text:String(q.text),answer:"",status:"open",source:"ai",createdIn:state.currentMeeting,answeredIn:""}); } });
    tab="meeting"; state.stepKey=""; try{history.replaceState(null,"","#meeting")}catch(e){}
    toast("Claude Opus wrote "+plural(n,"question")+".");
  });
};
const aiUpdate=(sectionTitle)=>{
  const held=[...pending]; pending.clear();
  return runAI("ai-update",async()=>{
  const m=curMeeting(), follow=meetingIdx(m.id)>0, lite=!!sectionTitle&&!follow; /* a kickoff section review sends only what that section needs, so it stays quick as the event grows */
  const j=await ask(`${context()}
${sectionTitle?`The planner has just finished the section "${sectionTitle}". Concentrate on it, but use everything below.`:""}
QUESTIONS${lite?" (answers are shown only for the section just finished; the rest are listed so you do not repeat them)":""}: ${JSON.stringify(state.questions.map(q=>lite&&q.section!==sectionTitle?{id:q.id,section:q.section,text:q.text,status:ans(q)?"answered":q.status}:{id:q.id,section:q.section,text:q.text,answer:q.answer,status:q.status}))}
SIDE NOTES (typed during calls, outside the questions): ${JSON.stringify(state.notes.filter(n=>!lite||(n.kind!=="decision"&&n.meetingId===m.id)).map(n=>({id:n.id,text:n.text,kind:n.kind,this_call:n.meetingId===m.id})))}
${lite?"DECISIONS ALREADY RECORDED (do not repeat): "+JSON.stringify(state.notes.filter(n=>n.kind==="decision"&&!n.superseded).map(n=>n.text)):""}
TASKS ALREADY ON THE TRACKER, WITH THEIR SUBTASKS (do not duplicate): ${JSON.stringify(lite?liveItems().map(i=>({id:i.id,task:i.task,subtasks:subs(i).map(x=>x.text)})):trackerForClaude())}
Do five things.
1. new_questions: follow-up questions the answers and notes now make necessary, or important gaps nobody has covered. They are asked at the end of the call, so each must make sense on its own; give "topic" as the section it relates to. ${follow?"This is a follow-up call, so focus on what must be settled given the time left before the event.":""} At most 4 per review. Never repeat an existing question.
2. skip_question_ids: ids of unanswered questions that the answers or notes have already covered or made irrelevant.
3. note_filing: for every side note whose kind is "unsorted", choose one kind: "action", "decision", "question" (an open question still to resolve) or "info".
4. action_items: concrete next steps someone must take, including one for each note filed as "action". They go straight onto the tracker, so be selective: at most 3 new tasks per review, never one that an existing item already covers, and never one that only restates an answer. ${ITEM_RULES}
5. flags: NEW gaps and risks the group should address, such as missing headcounts, no AV test date, a vendor not booked, approvals with no owner, deadlines that are too tight given the days left, quotes or approvals missing from the budget, or anything the playbook says has gone wrong at past events of this type. Severity "high" or "medium". ${RISK_OWNER} At most 3 per review, and never one already in the risk log below. Also give "resolved_risk_ids": ids from the risk log that the answers, notes or tracker now clearly resolve.
RISK LOG (open): ${JSON.stringify(openRisks().map(r=>({id:r.id,text:r.text})))}
Also list decisions: at most 3 per review, only firm decisions that shape the plan and are not already captured in a note of kind "decision". Do not turn every answer into a decision. Give each a category from the workstream list.
${follow?`Also list changes: anything in this call's answers or notes that differs from what an earlier call recorded (a number, date, place, vendor or owner). Write each as one sentence giving the new value and the old one. CHANGES ALREADY LOGGED (do not repeat): ${JSON.stringify(state.changes.map(c=>c.text))}`:""}
Return only JSON: {"new_questions":[{"topic":"","text":""}],"skip_question_ids":[],"note_filing":[{"id":"","kind":""}],"action_items":[{"task":"","why":"","owner":"","site":"","workstream":"","priority":"","due":"","subtasks":[]}],"add_subtasks":[],"decisions":[{"text":"","category":""}],"changes":[""],"flags":[{"text":"","severity":"","owner":"","mitigation":""}],"resolved_risk_ids":[]}`);
  let nq=0,ni=0,ns=0,nc=0;
  if(follow)(j.changes||[]).forEach(t=>{ nc+=addChange(t,"ai"); });
  (j.new_questions||[]).forEach(q=>{ if(q&&q.text&&!state.questions.some(x=>norm(x.text)===norm(q.text))){ nq++; state.questions.push({id:uid(),section:follow?(q.topic||"Follow-up"):FU,topic:q.topic||"",text:String(q.text),answer:"",status:"open",source:"ai-live",createdIn:m.id,answeredIn:""}); } });
  (j.skip_question_ids||[]).forEach(id=>{ const q=state.questions.find(x=>x.id===id); if(q&&!ans(q)&&q.status!=="skipped"){q.status="skipped";q.skippedBy="ai";ns++;} });
  (j.note_filing||[]).forEach(f=>{ const n=state.notes.find(x=>x.id===f.id); if(n&&n.kind==="unsorted"&&KINDS[f.kind]&&f.kind!=="unsorted")n.kind=f.kind; });
  (j.action_items||[]).forEach(a=>{ ni+=addProposed(a,m); });
  const nsub=addToExisting(j.add_subtasks);
  (j.decisions||[]).forEach(t=>{ addDecision(t,m,"ai"); });
  let nr=0, nres=0; (j.flags||[]).forEach(f=>{ nr+=addRisk(f,"ai"); });
  (j.resolved_risk_ids||[]).forEach(id=>{ const r=state.risks.find(x=>x.id===id); if(r&&r.status!=="Closed"){ r.status="Closed"; r.mitigation=(r.mitigation?r.mitigation+" ":"")+"Resolved on "+curMeeting().label+"."; nres++; } });
  const parts=[]; if(nq)parts.push(plural(nq,"follow-up question")+" added at the end"); if(ni)parts.push(plural(ni,"task")+" added to the tracker"); if(nsub)parts.push(plural(nsub,"step")+" added to existing tasks"); if(nc)parts.push(plural(nc,"change")+" logged"); if(ns)parts.push(plural(ns,"question")+" skipped as covered"); if(nr)parts.push(plural(nr,"new risk")+" logged"); if(nres)parts.push(plural(nres,"risk")+" closed");
  lastReview=(sectionTitle?sectionTitle+": ":"")+(parts.join(", ")||"nothing new to add")+".";
  toast("Claude Opus reviewed "+(sectionTitle||"the call")+". "+(parts.join(", ")||"Nothing new to add")+".");
  }).then(ok=>{ if(ok===false){ held.forEach(x=>pending.add(x)); render(); } });
};
const draftRecap=()=>runAI("recap",async()=>{
  const m=curMeeting();
  const j=await ask(`${context()}
ANSWERS FROM THIS CALL: ${JSON.stringify(state.questions.filter(q=>q.answeredIn===m.id&&ans(q)).map(q=>({question:q.text,answer:q.answer})))}
NOTES FROM THIS CALL: ${JSON.stringify(state.notes.filter(n=>n.meetingId===m.id&&!n.superseded).map(n=>({text:n.text,kind:n.kind})))}
ALL OPEN ACTION ITEMS (each may have open subtasks; list those as indented sub-points under their task): ${JSON.stringify(liveItems().filter(i=>i.status!=="Done").map(i=>({task:i.task,why:i.why,owner:i.owner,site:i.site,due:i.due,status:i.status,open_subtasks:subs(i).filter(x=>!x.done).map(x=>({text:x.text,owner:x.owner,due:x.due}))})))}
STILL UNANSWERED QUESTIONS: ${JSON.stringify(state.questions.filter(q=>q.status==="open"&&!ans(q)).map(q=>q.text))}
ON THE CALL: ${JSON.stringify(m.attendees||"")}
OPEN RISKS: ${JSON.stringify(openRisks().map(r=>({text:r.text,severity:r.severity,owner:r.owner,mitigation:r.mitigation})))}
WAITING ON APPROVAL: ${JSON.stringify(pendingApprovals())}
CHANGES RECORDED ON THIS CALL (different from what earlier calls agreed): ${JSON.stringify(state.changes.filter(c=>c.meetingId===m.id).map(c=>c.text))}
Draft the recap email the planner sends by replying to the meeting invite, with the event workbook attached. Write two versions: "concise" (professional and short) and "detailed" (thorough). Both use these formal section headings, each followed by a blank line: Decisions, Action items, Open questions. If any changes were recorded on this call, add a first section headed "What changed" listing them, so readers see the differences from the last recap. If attendees are given, open with one line naming who was on the call. If there are open risks, add a section headed "Risks" after Action items, most serious first, with the owner where one is named. If anything is waiting on approval, add a section headed "Approvals needed" naming the approver for each. Each action item shows the owner, the due date written out, and a short line on what it is for; group them by site code when more than one site is involved. Ask recipients to reply on the thread with any changes or corrections so communication stays in one place, and thank the team. Use only facts given above. Do not invent names, dates or details; leave out anything unknown. End each version with "Warm regards," and nothing after it. The subject line has every word capitalized.
Return only JSON: {"subject":"","concise":"","detailed":""}`);
  state.recap={subject:j.subject||"",concise:j.concise||"",detailed:j.detailed||""};
});
const checkTranscript=()=>{
  if(transcript.trim().length<40){ aiErr="Paste the transcript text first."; render(); return; }
  return runAI("transcript",async()=>{
  const m=curMeeting(), text=transcript.length>90000?transcript.slice(0,90000):transcript;
  const j=await ask(`${context()}
QUESTIONS AND ANSWERS TYPED SO FAR: ${JSON.stringify(state.questions.map(q=>({id:q.id,text:q.text,answer:q.answer,status:q.status})))}
NOTES ALREADY CAPTURED: ${JSON.stringify(state.notes.map(n=>({text:n.text,kind:n.kind})))}
TASKS ALREADY ON THE TRACKER, WITH THEIR SUBTASKS: ${JSON.stringify(trackerForClaude())}
Below is the meeting transcript. Find only what is NOT already captured above:
- answers: for questions that are still unanswered, the answer the transcript gives (id and a concise answer). Skip any the transcript does not clearly answer.
- decisions: firm decisions made on the call.
- action_items: commitments someone made. ${ITEM_RULES}
- open_questions: questions raised and left unresolved.
Use only what the transcript says. Do not guess.
Return only JSON: {"answers":[{"id":"","answer":""}],"decisions":[""],"action_items":[{"task":"","why":"","owner":"","site":"","workstream":"","priority":"","due":"","subtasks":[]}],"add_subtasks":[],"open_questions":[""]}
TRANSCRIPT:
${text}`);
  let na=0,nd=0,ni=0,no=0;
  (j.answers||[]).forEach(a=>{ const q=state.questions.find(x=>x.id===a.id); if(q&&!ans(q)&&a.answer){ q.answer=String(a.answer)+" (from the transcript)"; q.answeredIn=m.id; if(q.status==="skipped")q.status="open"; na++; } });
  (j.decisions||[]).forEach(t=>{ nd+=addDecision(t,m,"transcript"); });
  (j.open_questions||[]).forEach(t=>{ if(t){state.notes.push({id:uid(),text:String(t),kind:"question",meetingId:m.id,source:"transcript"});no++;} });
  (j.action_items||[]).forEach(a=>{ ni+=addProposed(a,m); });
  ni+=addToExisting(j.add_subtasks);
  toast("From the transcript: "+[plural(na,"answer"),plural(nd,"decision"),plural(ni,"task or step")+" added to the tracker",plural(no,"open question")].join(", ")+"."+(transcript.length>90000?" Only the first part of the transcript was read.":""));
  });
};
const applyChanges=()=>{
  const snap=JSON.stringify(state), text=changeDraft;
  return runAI("changes",async()=>{
  const m=curMeeting();
  const j=await ask(`${context()}
TASKS ON THE TRACKER, WITH THEIR SUBTASKS: ${JSON.stringify(trackerForClaude())}
CHANGES ALREADY LOGGED (do not repeat): ${JSON.stringify(state.changes.map(c=>c.text))}
The planner has typed what changed since the last call:
"""
${text}
"""
Work out what this means for the tracker.
- changes: each distinct change as one clear sentence, giving the new value and the old one where it is known.
- item_updates: existing items that must change. Give the id, "set" with only the fields that change (task, why, owner, site, workstream, priority, due as YYYY-MM-DD, status as one of Not Started, In Progress, Waiting On Others, Done), and "reason" as one short sentence. To tick off finished subtasks, add "subtasks_done":["sid"] to that update. Mark an item Done only if the change says it is finished or no longer needed, and say which in the reason.
- new_items: action items the changes now require that nothing on the tracker covers. ${ITEM_RULES}
Change only what the typed changes justify. Do not guess, and leave unrelated items alone.
Return only JSON: {"changes":[""],"item_updates":[{"id":"","set":{},"reason":""}],"add_subtasks":[],"new_items":[{"task":"","why":"","owner":"","site":"","workstream":"","priority":"","due":"","subtasks":[]}]}`);
  const log=[]; let nc=0; clearTags();
  (j.changes||[]).forEach(t=>{ nc+=addChange(t,"manual"); });
  (j.item_updates||[]).forEach(u=>{ const i=state.items.find(x=>x.id===u.id); if(!i)return; const st=u.set||{}, done=[];
    let ticked=0; (u.subtasks_done||[]).forEach(sid=>{ const z=subs(i).find(x=>x.id===sid); if(z&&!z.done){ z.done=true; ticked++; } }); if(ticked){ done.push(plural(ticked,"subtask")+" ticked off"); syncStatus(i); }
    const put=(k,v,okv)=>{ if(v===undefined||v===null||!okv||String(i[k]||"")===String(v))return; done.push(k==="due"?"due date":k); i[k]=v; };
    put("task",st.task&&String(st.task),!!st.task); put("why",st.why!==undefined?String(st.why):undefined,true); put("owner",st.owner!==undefined?String(st.owner):undefined,true);
    put("site",st.site,st.site===""||SITES.includes(st.site)); put("workstream",st.workstream&&String(st.workstream),!!st.workstream); put("priority",st.priority,PRIORITIES.includes(st.priority));
    put("due",st.due,st.due===""||/^\d{4}-\d{2}-\d{2}$/.test(st.due||"")); put("status",st.status,STATUSES.includes(st.status));
    if(!done.length)return; i.updated=true; delete i.isNew;
    i.notes=(i.notes?i.notes+"\n":"")+fmtDate(todayISO())+": "+(u.reason||"Updated after changes")+" (changed: "+done.join(", ")+")";
    log.push(i.task+": "+(u.reason||done.join(", ")+" updated")); });
  const added=addToExisting(j.add_subtasks); if(added)log.push(plural(added,"subtask")+" added to existing tasks");
  let ni=0; (j.new_items||[]).forEach(a=>{ if(addProposed(a,m)){ ni++; log.push("New: "+a.task); } });
  state.lastUpdate=log.slice(0,40); changeDraft="";
  const n=log.filter(x=>!x.startsWith("New: ")).length;
  toast("Claude Opus logged "+plural(nc,"change")+", updated "+plural(n,"task")+" and added "+plural(ni,"new one")+".",()=>{ state=JSON.parse(snap); changeDraft=text; touch(); render(); });
  });
};

/* ---------- risk check (v6.6) ---------- */
function budgetForClaude(){ const qs=state.quotes.filter(q=>(q.vendor||"").trim()||num(q.amount)), t=budgetTotals();
  return JSON.stringify({event_budget:String(state.budgetTarget||"").trim()||"not set",quotes:qs.map(q=>{ const c=quoteCalc(q); return {vendor:q.vendor||"",site:q.site||"",what:q.desc||"",status:q.status||"",approver:q.approver||"",approval_needed_by:isoDate(q.needBy)||"not set",vendor_price:Math.round(c.amt),total_with_fees:Math.round(c.total)}; }),total_with_fees_excluding_declined:Math.round(t.total),approved_total:Math.round(t.approved)}); }
const RISK_OWNER=`Owner: a person or vendor named in the contacts, answers, notes or tracker who can act on it; leave it empty if nobody fits. Mitigation: one next step, under 15 words.`;
const riskCheck=()=>{
  const snap=JSON.stringify(state);
  return runAI("riskcheck",async()=>{
  const open=state.risks.filter(r=>r.status!=="Closed");
  const j=await ask(`${context()}
QUESTIONS AND ANSWERS: ${JSON.stringify(state.questions.map(q=>({section:q.section,question:q.text,answer:q.answer||"",status:ans(q)?"answered":q.status})))}
SIDE NOTES: ${JSON.stringify(state.notes.filter(n=>n.kind!=="decision").map(n=>({text:n.text,kind:n.kind})))}
CURRENT DECISIONS: ${JSON.stringify(state.notes.filter(n=>n.kind==="decision"&&!n.superseded).map(n=>({text:n.text,category:n.category||"",approval:n.approval||""})))}
CHANGES LOGGED: ${JSON.stringify(state.changes.map(c=>c.text))}
TRACKER, WITH SUBTASKS, OWNERS AND DUE DATES: ${JSON.stringify(trackerForClaude())}
FILES ATTACHED: ${JSON.stringify(state.files.map(f=>({name:f.name,floor_plan:!!f.plan,site:f.site||""})))}
OPEN RISKS IN THE LOG: ${JSON.stringify(open.map(r=>({id:r.id,text:r.text,severity:r.severity,owner:r.owner||"",mitigation:r.mitigation||"",raised:r.date||"",by:r.source&&String(r.source).indexOf("ai")===0?"Claude":"Planner"})))}
RISKS ALREADY CLOSED (do not raise again unless something new reopens them): ${JSON.stringify(state.risks.filter(r=>r.status==="Closed").map(r=>r.text))}
Run a full risk check of this event, the way an experienced corporate event planner would before the next call. The playbook's known risks, lead times and notes on this event type are your best guide to what goes wrong at these events; use them. Compare today's date and the days left with every due date.
1. "update": for each open risk in the log, decide:
   - "close" when the answers, decisions, changes or tracker now resolve it, with a short "reason".
   - "update" when it is still open but its facts are out of date: give the rewritten "text" with current facts, and "severity" if it should change. Only reword or re-rate risks raised by Claude.
   - In either "update" or "keep", give "owner" when the risk has none and "mitigation" when it has none. ${RISK_OWNER} Never replace an owner or mitigation that is already filled in.
   - "keep" when nothing changes. Leave out risks that need nothing.
2. "new_risks": the most important gaps and risks not already in the log, at most 6, most important first. Look for: lead times that will be missed given the days left; tasks or steps overdue, due after the event, or with no owner; approvals or bookings nobody owns; budget gaps (no event budget, vendors in use with no quote, totals over budget, quotes still waiting on approval close to the event); run of show gaps or clashes; room capacity against headcount and catering counts; sites lagging behind the main site; safety, egress and access; and anything the playbook says has gone wrong before. Each has "text" (one specific sentence), "severity" ("high" or "medium"), "owner", "mitigation" and "basis": "playbook" when it comes mainly from the playbook's experience of past events, otherwise "this event". ${RISK_OWNER}
Be specific to this event. Skip generic risks the answers already cover, and never repeat a risk already in the log in other words. Everything you write is shown on a shared screen with the client and vendors, so word it neutrally and never blame a person or vendor.
Return only JSON: {"update":[{"id":"","action":"close|update|keep","text":"","severity":"","owner":"","mitigation":"","reason":""}],"new_risks":[{"text":"","severity":"","owner":"","mitigation":"","basis":""}]}`);
  const log=[]; let nn=0,nc=0,nu=0;
  (j.update||[]).forEach(u=>{ const r=u&&state.risks.find(x=>x.id===u.id&&x.status!=="Closed"); if(!r)return;
    if(u.action==="close"){ r.status="Closed"; r.mitigation=(r.mitigation?r.mitigation+" ":"")+"Closed by the risk check on "+fmtDate(todayISO())+(u.reason?": "+String(u.reason).replace(/\.?$/,"."):"."); nc++; log.push("Closed: "+r.text+(u.reason?" ("+u.reason+")":"")); return; }
    const ch=[], byClaude=r.source&&String(r.source).indexOf("ai")===0;
    if(u.action==="update"&&byClaude&&u.text&&norm(u.text)!==norm(r.text)){ r.text=String(u.text); ch.push("brought up to date"); }
    if(u.action==="update"&&byClaude&&(u.severity==="high"||u.severity==="medium")&&u.severity!==r.severity){ r.severity=u.severity; ch.push("now "+u.severity); }
    if(!String(r.owner||"").trim()&&u.owner&&String(u.owner).trim()){ r.owner=String(u.owner).trim(); ch.push("owner: "+r.owner); }
    if(!String(r.mitigation||"").trim()&&u.mitigation&&String(u.mitigation).trim()){ r.mitigation=String(u.mitigation).trim(); ch.push("next step added"); }
    if(ch.length){ nu++; log.push("Updated: "+r.text+" ("+ch.join(", ")+")"); } });
  (j.new_risks||[]).slice(0,6).forEach(f=>{ if(addRisk(f,"ai-check")){ nn++; const r=state.risks[state.risks.length-1]; if(f.basis==="playbook")r.basis="playbook"; log.push("New"+(r.basis?" (from past events)":"")+": "+r.text); } });
  state.lastRiskCheck={at:todayISO(),log:log.slice(0,40),counts:{added:nn,closed:nc,updated:nu}};
  toast("Risk check: "+[plural(nn,"new risk"),nc+" closed",nu+" updated"].join(", ")+".",()=>{ state=JSON.parse(snap); touch(); render(); });
  });
};
function riskCheckHTML(){ const c=state.lastRiskCheck; if(!c)return "";
  const n=c.counts||{}, head=`<strong>Last risk check</strong> ${fmtDate(c.at)}: ${[plural(n.added||0,"new risk"),(n.closed||0)+" closed",(n.updated||0)+" updated"].join(", ")}`;
  return (c.log||[]).length?`<details class="prop rkcheck"><summary>${head}</summary><ul>${c.log.map(x=>`<li>${esc(x)}</li>`).join("")}</ul></details>`:`<div class="prop rkcheck">${head}. Nothing needed changing.</div>`; }

const cleanUp=()=>{
  const snap=JSON.stringify(state), decs=state.notes.filter(n=>n.kind==="decision");
  if(!liveItems().length&&!decs.length){ toast("There is nothing to clean up yet."); return; }
  return runAI("cleanup",async()=>{
  const j=await ask(`${context()}
TASKS ON THE TRACKER, WITH THEIR SUBTASKS: ${JSON.stringify(trackerForClaude())}
DECISIONS, OLDEST FIRST: ${JSON.stringify(decs.map(n=>({id:n.id,text:n.text,call:(state.meetings.find(m=>m.id===n.meetingId)||{}).label||"",category:n.category||""})))}
CHANGES LOGGED: ${JSON.stringify(state.changes.map(c=>c.text))}
Clean up the tracker and the decision list so they match the latest decisions and changes. Later calls override earlier ones.
- subtasks: for a subtask that is stale, give {"id": task id, "sid": subtask id, "action", "reason"}. Use action "remove" when a later decision or change makes it unnecessary, or when it duplicates another subtask. Use action "rewrite" with a new "text" (and "owner" or "due" as YYYY-MM-DD if they must change) when its numbers, dates, names or places are out of date, or when it is longer than 10 words; a rewrite is at most 8 words and keeps every name, number and date that is still correct.
- item_updates: for a task whose own wording, owner, due date, priority or category is out of date, give {"id", "set": {only the fields that change}, "reason"}. Set status to Done only when the task is finished or no longer needed.
- decisions: for every decision, give {"id", "category", "superseded"}. Category comes from the workstream list. Superseded is true only when a later decision or logged change replaces it.
Be conservative. Leave anything alone that is still correct, and never invent work.
Return only JSON: {"subtasks":[{"id":"","sid":"","action":"","text":"","owner":"","due":"","reason":""}],"item_updates":[{"id":"","set":{},"reason":""}],"decisions":[{"id":"","category":"","superseded":false}]}`);
  const log=[]; let nr=0,nw=0,nu=0,nsup=0,ncat=0; clearTags(); const cats=allWorkstreams();
  (j.subtasks||[]).forEach(u=>{ const i=u&&state.items.find(x=>x.id===u.id), z=i&&subs(i).find(x=>x.id===u.sid); if(!z)return;
    if(u.action==="remove"){ i.subtasks=subs(i).filter(x=>x.id!==z.id); i.notes=(i.notes?i.notes+"\n":"")+fmtDate(todayISO())+": Removed step \""+z.text+"\". "+(u.reason||""); nr++; i.updated=true; log.push("Removed: "+z.text+(u.reason?" ("+u.reason+")":"")); syncStatus(i); }
    else if(u.action==="rewrite"&&u.text&&norm(u.text)!==norm(z.text)){ if(!z.detail)z.detail=z.text; const old=z.text; z.text=String(u.text); if(u.owner)z.owner=String(u.owner); if(okDate(u.due))z.due=u.due; nw++; if(u.reason&&!/short|word/i.test(u.reason)){ i.updated=true; log.push("Rewrote: "+old+" → "+z.text); } } });
  (j.item_updates||[]).forEach(u=>{ const i=u&&state.items.find(x=>x.id===u.id), st=u&&u.set; if(!i||!st)return; let ch=0;
    const put=(k,v,okv)=>{ if(v===undefined||v===null||!okv||String(i[k]||"")===String(v))return; i[k]=v; ch++; };
    put("task",st.task&&String(st.task),!!st.task); put("why",st.why!==undefined?String(st.why):undefined,true); put("owner",st.owner!==undefined?String(st.owner):undefined,true); put("workstream",st.workstream&&String(st.workstream),!!st.workstream);
    put("priority",st.priority,PRIORITIES.includes(st.priority)); put("due",st.due,okDate(st.due)); put("status",st.status,STATUSES.includes(st.status));
    if(ch){ nu++; i.updated=true; i.notes=(i.notes?i.notes+"\n":"")+fmtDate(todayISO())+": "+(u.reason||"Cleaned up"); log.push(i.task+": "+(u.reason||"updated")); } });
  (j.decisions||[]).forEach(u=>{ const n=u&&decs.find(x=>x.id===u.id); if(!n)return; if(u.category&&cats.includes(u.category)&&n.category!==u.category){ n.category=u.category; ncat++; } if(u.superseded===true&&!n.superseded){ n.superseded=true; nsup++; log.push("Decision replaced: "+n.text); } });
  state.lastUpdate=log.slice(0,40);
  toast("Clean up: "+[plural(nr,"stale step")+" removed",plural(nw,"step")+" reworded",plural(nu,"task")+" updated",plural(nsup,"decision")+" marked replaced",plural(ncat,"decision")+" sorted"].join(", ")+".",()=>{ state=JSON.parse(snap); touch(); render(); });
  });
};
const groupTasks=()=>{
  const snap=JSON.stringify(state), before=liveItems().length;
  if(before<4){ toast("There are too few tasks to group."); return; }
  return runAI("group",async()=>{
  const j=await ask(`${context()}
TASKS ON THE TRACKER: ${JSON.stringify(liveItems().map(i=>({id:i.id,task:i.task,owner:i.owner,site:i.site,workstream:i.workstream,priority:i.priority,due:i.due,status:i.status})))}
The tracker has too many separate tasks. Cluster them into fewer parent tasks, each with a checklist of subtasks, the way a Microsoft Planner card holds a checklist.
- A parent task is one deliverable or outcome within one category (for example "Secure and set up the main office rooms"), written short and starting with a verb. Give it a "why", the person or vendor accountable overall as owner (empty if unclear), site, workstream, priority (the highest among its members) and due (the latest due date among its members). For owner, name whoever does most of the subtasks; leave it empty when the work is split across several people or vendors.
- "members" lists the existing tasks that become its subtasks: the task id, plus "short", the task rewritten as a checklist line of at most 8 words that keeps every name, number and date. Each id may appear in only one group. Use 2 to 8 members per group.
- Aim for roughly one parent for every 4 to 6 tasks. Place every task, finished ones included; leave a task out only if it relates to nothing else.
- Do not invent work, and do not drop or merge away any member.
Return only JSON: {"groups":[{"task":"","why":"","owner":"","site":"","workstream":"","priority":"","due":"","members":[{"id":"","short":""}]}]}`);
  clearTags();
  const used=new Set(), made=[];
  (j.groups||[]).forEach(g=>{ if(!g||!g.task)return; const short={}; const ids=(g.members||[]).map(x=>{ if(x&&typeof x==="object"){ if(x.short)short[x.id]=String(x.short); return x.id; } return x; }).concat(g.member_ids||[]);
    const mem=[...new Set(ids)].map(id=>state.items.find(x=>x.id===id&&!x.proposed)).filter(x=>x&&!used.has(x.id)); if(mem.length<2)return;
    mem.forEach(x=>used.add(x.id));
    const sb=[]; mem.forEach(x=>{ const sh=short[x.id]; sb.push(Object.assign({id:uid(),text:sh||x.task,owner:x.owner||"",due:x.due||"",done:x.status==="Done"},sh&&norm(sh)!==norm(x.task)?{detail:x.task}:{})); subs(x).forEach(z=>sb.push(z)); });
    const dues=mem.map(x=>x.due).filter(Boolean).sort(), allDone=sb.every(z=>z.done), any=sb.some(z=>z.done)||mem.some(x=>x.status==="In Progress"||x.status==="Waiting On Others");
    const pr=PRIORITIES.find(p=>mem.some(x=>x.priority===p))||"Medium";
    made.push({id:uid(),task:String(g.task),why:g.why||"",owner:g.owner||"",site:SITES.includes(g.site)?g.site:(mem.every(x=>x.site===mem[0].site)?mem[0].site:"All Offices"),workstream:g.workstream||mem[0].workstream||"",priority:PRIORITIES.includes(g.priority)?g.priority:pr,due:okDate(g.due)?g.due:(dues[dues.length-1]||""),status:allDone?"Done":any?"In Progress":"Not Started",notes:mem.map(x=>x.notes).filter(Boolean).join("\n"),subtasks:sb,meetingId:state.currentMeeting}); });
  if(!made.length)throw new Error("Claude did not find tasks to group. Try again.");
  state.items=state.items.filter(x=>!used.has(x.id)).concat(made);
  made.forEach(x=>{ if(x.workstream&&!state.workstreams.includes(x.workstream))state.workstreams.push(x.workstream); });
  toast(plural(before,"task")+" grouped into "+liveItems().length+", with the rest as subtasks.",()=>{ state=JSON.parse(snap); touch(); render(); });
  });
};
const draftLessons=()=>runAI("lessons",async()=>{
  const e=eventDate(), t=budgetTotals();
  const j=await ask(`${context()}
THIS EVENT'S RECORD
QUESTIONS AND ANSWERS: ${JSON.stringify(state.questions.filter(ans).map(q=>({section:q.section,question:q.text,answer:q.answer})))}
QUESTIONS CLAUDE HAD TO ADD AS FOLLOW-UPS (gaps in the first list): ${JSON.stringify(state.questions.filter(q=>q.source==="ai-live").map(q=>q.text))}
DECISIONS: ${JSON.stringify(state.notes.filter(n=>n.kind==="decision"&&!n.superseded).map(n=>n.text))}
CHANGES DURING PLANNING: ${JSON.stringify(state.changes.map(c=>c.text))}
TASKS, WITH DAYS BEFORE THE EVENT THEY WERE DUE: ${JSON.stringify(liveItems().map(i=>({task:i.task,owner:i.owner,category:i.workstream,days_before:e&&okDate(i.due)?daysBetween(i.due,e):null,subtasks:subs(i).map(x=>x.text)})))}
RISKS: ${JSON.stringify(state.risks.map(r=>({text:r.text,status:r.status,mitigation:r.mitigation})))}
ISSUES ON THE DAY: ${JSON.stringify(state.issues.map(x=>x.text))}
BUDGET: ${JSON.stringify({budget:num(state.budgetTarget),total:t.total,quotes:state.quotes.map(q=>({vendor:q.vendor,what:q.desc,total:quoteCalc(q).total,status:q.status}))})}
WRAP-UP NOTES: ${JSON.stringify(state.wrap)}
Draw out what this event teaches about planning events for this client, for use on FUTURE events. Keep only what will still be true next time: how this type of event runs, lead times that worked or were too tight, questions that should be on the list from the start, who usually owns or approves what, room and vendor facts, recurring risks, and what to do differently. Leave out anything specific only to this event's date or one-off details. Do not repeat what the playbook above already says; add to it or correct it. State each lesson as one plain sentence. If the record is too thin to support a lesson, leave it out.
Return only JSON: {"lessons":[{"area":"one of: This event type, Lead times, Questions to always ask, Owners and approvers, Rooms and sites, Vendors, Budget, Risks, Do differently","lesson":""}]}`);
  const by={}; (j.lessons||[]).forEach(l=>{ if(l&&l.lesson)(by[l.area||"General"]=by[l.area||"General"]||[]).push(String(l.lesson)); });
  state.lessons=Object.keys(by).map(a=>a+"\n"+by[a].map(x=>"- "+x).join("\n")).join("\n\n")||"No lessons could be drawn from this event yet.";
  state.lessonsApproved=false;
});
const draftWrap=()=>runAI("wrap",async()=>{
  const t=budgetTotals();
  const j=await ask(`${context()}
DON'S WRAP-UP NOTES: ${JSON.stringify(state.wrap)}
ISSUES LOGGED ON THE DAY: ${JSON.stringify(state.issues.map(x=>x.time+" "+x.text))}
RISKS (all): ${JSON.stringify(state.risks.map(r=>({text:r.text,status:r.status,mitigation:r.mitigation})))}
CHANGES DURING PLANNING: ${JSON.stringify(state.changes.map(c=>c.text))}
BUDGET: ${JSON.stringify({budget:num(state.budgetTarget),total_to_client:t.total,approved:t.approved})}
TASKS NOT FINISHED: ${JSON.stringify(liveItems().filter(i=>i.status!=="Done").map(i=>i.task))}
Write a post-event wrap-up report the planner can send to the client and keep for the next event. Use these formal headings, each followed by a blank line: Summary, What went well, Issues and how they were handled, Budget, Recommendations for next time, Open items. Use only the facts above; where a section has no information, say so in one line instead of inventing content. Plain text, no markdown symbols.
Return only JSON: {"report":""}`);
  state.wrap.report=String(j.report||"");
});
function makeTemplate(){ const e=eventDate(), off=d=>e&&okDate(d)?daysBetween(e,d):null;
  return {app:"event-planner-template",from:state.brief.name||"",type:state.brief.type,workstreams:allWorkstreams(),
    questions:state.questions.filter(q=>q.section!==FU).map(q=>({section:q.section,text:q.text})),
    tasks:liveItems().map(i=>({task:i.task,why:i.why,owner:i.owner,site:i.site,workstream:i.workstream,priority:i.priority,offset:off(i.due),subtasks:subs(i).map(x=>({text:x.text,owner:x.owner,offset:off(x.due)}))})),
    runOfShow:state.runOfShow.map(r=>({day:r.day||"Event day",time:r.time,dur:r.dur||"",item:r.item,owner:r.owner,site:r.site,notes:r.notes})),
    contacts:state.contacts.map(c=>({name:c.name,org:c.org,role:c.role,site:c.site,reach:c.reach})),
    lessons:[state.wrap.change?"What to change next time: "+state.wrap.change:"",state.lessonsApproved&&state.lessons?state.lessons:""].filter(Boolean).join("\n\n")}; }
function loadTemplate(t){
  if(!t||t.app!=="event-planner-template"){ toast("That file is not an Event Planner template."); return; }
  const e=eventDate(), due=o=>e&&typeof o==="number"?addDays(e,o):"";
  withUndo("Loaded"+(t.from?" from "+t.from:" the past event")+"."+(e?"":" No event date is set, so due dates were left blank."),()=>{
    (t.questions||[]).forEach(q=>{ if(q&&q.text)state.questions.push({id:uid(),section:q.section||"General",text:String(q.text),answer:"",status:"open",source:"template",createdIn:state.currentMeeting,answeredIn:""}); });
    (t.tasks||[]).forEach(a=>{ if(a&&a.task)state.items.push({id:uid(),task:String(a.task),why:a.why||"",owner:a.owner||"",site:SITES.includes(a.site)?a.site:"",workstream:a.workstream||"",priority:PRIORITIES.includes(a.priority)?a.priority:"Medium",due:due(a.offset),status:"Not Started",notes:"",subtasks:(a.subtasks||[]).filter(x=>x&&x.text).map(x=>({id:uid(),text:String(x.text),owner:x.owner||"",due:due(x.offset),done:false}))}); });
    (t.runOfShow||[]).forEach(r=>{ if(r&&r.item)state.runOfShow.push({id:uid(),day:ROSDAYS.includes(r.day)?r.day:"Event day",time:r.time||"",dur:r.dur||"",item:String(r.item),owner:r.owner||"",site:SITES.includes(r.site)?r.site:"",notes:r.notes||""}); });
    (t.contacts||[]).forEach(c=>{ if(c&&c.name&&!state.contacts.some(x=>x.name===c.name))state.contacts.push({id:uid(),name:String(c.name),org:c.org||"",role:c.role||"",site:c.site||"",reach:c.reach||""}); });
    (t.workstreams||[]).forEach(w=>{ if(w&&!state.workstreams.includes(w))state.workstreams.push(String(w)); });
    if(t.lessons){ const head="From "+(t.from||"a past event")+":\n"+String(t.lessons); state.pastLessons=state.pastLessons?state.pastLessons+"\n\n"+head:head; }
    state.contactsMoved=true; state.stepKey="";
  });
}
const TEXT_TYPES={csv:"text/csv",md:"text/markdown",json:"application/json",txt:"text/plain"};
async function attachFile(f){
  fileErr=""; const ext=(f.name.split(".").pop()||"").toLowerCase(), ok=/^(image\/(png|jpeg|gif|webp)|application\/pdf|video\/(mp4|webm))$/.test(f.type);
  if(!ok&&!TEXT_TYPES[ext]){ fileErr="Only images, PDFs, video, and text or CSV files can be attached. Save a Word, Excel or PowerPoint file as a PDF first."; render(); return; }
  if(f.size>20*1048576){ fileErr="That file is over 20 MB. Attach a smaller version."; render(); return; }
  setStatus("Uploading "+f.name,"busy");
  try{ const r=await assets.upload(f,ok?undefined:{type:TEXT_TYPES[ext]}); state.files.push({id:r.id,name:f.name,size:r.sizeBytes||f.size,type:r.contentType||f.type,note:"",date:todayISO()}); touch(); toast("Attached "+f.name+"."); }
  catch(e){ const c=e&&e.code; fileErr=c==="too_large"?"That file is too large to attach.":c==="unsupported_type"?"That type of file cannot be attached. Save it as a PDF first.":c==="quota_or_state"?"This event's file storage is full. Delete a file you no longer need.":c==="rate_limited"?"Too many uploads at once. Wait a moment and try again.":"The file could not be attached. Try again."; setStatus("Saved"); }
  render();
}
/* ---------- floor plans (view-only) ---------- */
const PLAN_ACCEPT="image/png,image/jpeg,image/gif,image/webp,application/pdf,.pdf";
const PLAN_EXT={png:"image/png",jpg:"image/jpeg",jpeg:"image/jpeg",gif:"image/gif",webp:"image/webp",pdf:"application/pdf"};
const extOf=n=>(String(n||"").split(".").pop()||"").toLowerCase();
const isPlanType=f=>/^(image\/(png|jpeg|gif|webp)|application\/pdf)$/.test((f&&f.type)||"")||!!PLAN_EXT[extOf(f&&f.name)];
const isPdf=f=>/pdf/i.test((f&&f.type)||"")||extOf(f&&f.name)==="pdf";
const plans=()=>state.files.filter(f=>f.plan);
const planName=n=>String(n||"").replace(/\.[^.]+$/,"").replace(/[_]+/g," ").trim();
const planTitle=f=>[f.site,(f.label||"").trim()||planName(f.name)].filter(Boolean).join(", ");
const planAria=f=>"View floor plan: "+(planTitle(f)||f.name)+(isPdf(f)?" (PDF)":"");
const defaultSite=()=>{ const s=state.brief.sites||[]; return s.length===1?s[0]:""; };
const lastPlanId=()=>{ const ps=plans(); return (ps.find(p=>p.id===fpv.id)||ps[0]||{}).id||""; };
let planErr="";
async function saveFile(id){ const f=state.files.find(x=>x.id===id); if(!f)return; if(!downloads){ toast("Downloads are not available in this view."); return; }
  try{ const r=await fetch("/_blob/"+id); if(!r.ok)throw new Error("fetch"); const buf=await r.arrayBuffer(); await downloads.save({filename:f.name,data:buf}); }
  catch(e){ if(!(e&&e.code==="declined"))toast("The file could not be downloaded. Try again."); } }
function plansCard(){
  const ps=plans(); if(!assets&&!ps.length)return "";
  const up=`<input type="file" id="fpUp" accept="${PLAN_ACCEPT}" multiple class="fileinp">`;
  const thumb=f=>isPdf(f)?`<canvas data-pdfthumb="${esc(f.id)}" aria-hidden="true"></canvas>`:`<img src="/_blob/${esc(f.id)}" alt="" loading="lazy" decoding="async">`;
  const deco=f=>(isPdf(f)?`<span class="fpph" aria-hidden="true">${MS("picture_as_pdf")}</span><span class="fpkind" aria-hidden="true">PDF</span>`:"")+`<span class="fpzoom" aria-hidden="true">${MS("open_in_full")}</span>`;
  return `<div class="card stack" style="grid-column:1" data-fpdrop><div class="row between"><div><h2>Floor Plans</h2><p class="muted" style="margin:4px 0 0">Open a plan full screen to share it on a call. Images or PDFs up to 20 MB.</p></div>${assets&&ps.length?`<label class="btn" for="fpUp" style="cursor:pointer">${MS("add")}Add Floor Plan${up}</label>`:""}</div>
    ${planErr?`<div class="err" role="alert">${esc(planErr)}</div>`:""}
    ${ps.length?`<div class="fpgrid">${ps.map(f=>`<div class="fpc">
      <div class="fpthw"><button type="button" class="fpthumb" tabindex="-1" data-act="fp-open" data-id="${f.id}" data-fplabel="${f.id}" aria-label="${esc(planAria(f))}">${thumb(f)}</button>${deco(f)}</div>
      <div class="fpmeta"><div class="fpfields"><select id="fps-${f.id}" data-fp="${f.id}" data-k="site" aria-label="Site"><option value="">Site</option>${opt(SITES,f.site||"")}</select><input type="text" id="fpl-${f.id}" data-fp="${f.id}" data-k="label" value="${esc(f.label||"")}" placeholder="Floor or area" aria-label="Floor or area"></div>
      ${hasInk(f)?`<div class="fpink"><span class="chip fpchip">${MS("draw")}Drawing saved</span>${state.closed?"":`<button type="button" class="btn small ghost fpclear" data-act="fp-clearink" data-id="${f.id}" aria-label="Clear drawing on ${esc(planTitle(f)||planName(f.name))}">${MS("ink_eraser")}Clear Drawing</button>`}</div>`:""}<div class="fpacts"><button class="btn small" data-act="fp-open" data-id="${f.id}" data-fplabel="${f.id}" aria-label="${esc(planAria(f))}">${MS("open_in_full")}View</button>${assets?`<span class="fpicons"><button class="fpv-b sm" data-act="fp-unplan" data-id="${f.id}" aria-label="Move to Files" title="Move to Files">${MS("drive_file_move")}</button><button class="fpv-b sm" data-act="del-file" data-id="${f.id}" aria-label="Delete floor plan" title="Delete floor plan">${MS("delete")}</button></span>`:""}</div></div></div>`).join("")}</div>`
    :assets?`<label class="fpdrop" for="fpUp">${MS("map")}<span class="fpdt"><strong>Drop a floor plan here, or choose a file</strong><span class="muted sm">PNG, JPG, WebP, GIF or PDF. You can add several at once.</span></span>${up}</label>`:`<p class="muted sm" style="margin:0">No floor plans yet.</p>`}
  </div>`;
}
async function attachPlan(f){
  planErr="";
  if(!isPlanType(f)){ planErr="Floor plans can be images (PNG, JPG, WebP or GIF) or PDFs. Save other files as a PDF first."; render(); return; }
  if(f.size>20*1048576){ planErr="That plan is over 20 MB. Save a smaller version and try again."; render(); return; }
  setStatus("Uploading "+f.name,"busy");
  try{ const r=await assets.upload(f,f.type?undefined:{type:PLAN_EXT[extOf(f.name)]}); state.files.push({id:r.id,name:f.name,size:r.sizeBytes||f.size,type:r.contentType||f.type||PLAN_EXT[extOf(f.name)],note:"",date:todayISO(),plan:true,site:defaultSite(),label:planName(f.name)}); touch(); toast("Floor plan added: "+f.name+"."); }
  catch(e){ const c=e&&e.code; planErr=c==="too_large"?"That plan is too large to add.":c==="unsupported_type"?"That type of file cannot be added. Save it as a PDF or image first.":c==="quota_or_state"?"This event's file storage is full. Delete a file you no longer need.":c==="rate_limited"?"Too many uploads at once. Wait a moment and try again.":"The plan could not be added. Try again."; setStatus("Saved"); }
  render();
}
const hasFiles=e=>{ try{ return Array.from((e.dataTransfer&&e.dataTransfer.types)||[]).includes("Files"); }catch(x){ return false; } };
document.addEventListener("dragover",e=>{ const z=e.target.closest&&e.target.closest("[data-fpdrop]"); if(z&&!dragId&&assets&&hasFiles(e)){ e.preventDefault(); try{e.dataTransfer.dropEffect="copy";}catch(x){} z.classList.add("fpover"); } });
document.addEventListener("dragleave",e=>{ const z=e.target.closest&&e.target.closest("[data-fpdrop]"); if(z&&!z.contains(e.relatedTarget))z.classList.remove("fpover"); });
document.addEventListener("drop",async e=>{ const z=e.target.closest&&e.target.closest("[data-fpdrop]"); if(!z||dragId||!assets||!hasFiles(e))return; e.preventDefault(); z.classList.remove("fpover"); for(const f of Array.from(e.dataTransfer.files||[]))await attachPlan(f); });

/* PDF plans are drawn with PDF.js, loaded only when a PDF plan is shown. */
const PDFJS="https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/";
let pdfLibP=null; const pdfDocs={}, pdfPages={};
function pdfLib(){
  if(window.pdfjsLib)return Promise.resolve(window.pdfjsLib);
  if(!pdfLibP)pdfLibP=new Promise((res,rej)=>{ const sc=document.createElement("script"); sc.src=PDFJS+"pdf.min.js"; sc.onload=()=>{ const L=window.pdfjsLib; if(!L){ pdfLibP=null; rej(new Error("pdf.js missing")); return; } L.GlobalWorkerOptions.workerSrc=PDFJS+"pdf.worker.min.js"; res(L); }; sc.onerror=()=>{ pdfLibP=null; rej(new Error("pdf.js load")); }; document.head.appendChild(sc); });
  return pdfLibP;
}
function pdfDoc(id){ if(!pdfDocs[id])pdfDocs[id]=pdfLib().then(L=>L.getDocument({url:"/_blob/"+id,isEvalSupported:false}).promise).catch(e=>{ delete pdfDocs[id]; throw e; }); return pdfDocs[id]; }
function pdfCanvas(id,pageNo,maxSide){
  const k=id+":"+pageNo+":"+maxSide;
  if(!pdfPages[k])pdfPages[k]=pdfDoc(id).then(doc=>doc.getPage(pageNo)).then(pg=>{ const v=pg.getViewport({scale:1}), sc=Math.min(6,maxSide/Math.max(v.width,v.height)), vp=pg.getViewport({scale:sc}); const c=document.createElement("canvas"); c.width=Math.round(vp.width); c.height=Math.round(vp.height); const x=c.getContext("2d"); x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height); return pg.render({canvasContext:x,viewport:vp}).promise.then(()=>c); }).catch(e=>{ delete pdfPages[k]; throw e; });
  return pdfPages[k];
}
function fpThumbs(){
  document.querySelectorAll("canvas[data-pdfthumb]").forEach(cv=>{ if(cv.dataset.done)return; cv.dataset.done="1"; const w=cv.closest(".fpthw");
    pdfCanvas(cv.dataset.pdfthumb,1,520).then(s=>{ cv.width=s.width; cv.height=s.height; cv.getContext("2d").drawImage(s,0,0); if(w)w.classList.add("ready"); },()=>{ if(w)w.classList.add("nopv"); }); });
}

/* Plan viewer: full screen (dialog) or docked beside the Meeting questions. One viewer state, two possible hosts.
   Every drag has a button or key alternative (WCAG 2.2 dragging movements); freehand drawing is the essential exception. */
const fpv={host:null,id:null,page:1,pages:1,z:1,x:0,y:0,fitZ:1,w:0,h:0,fit:true,el:null,svg:null,tok:0,ptrs:new Map(),opener:null,draw:false,color:"#d93025",stroke:null,tool:"pen",pend:null};
const PENS=[["#d93025","Red"],["#1a73e8","Blue"],["#188038","Green"]];
const TOOLS=[["pen","draw","Pen"],["arrow","arrow_right_alt","Arrow"],["line","horizontal_rule","Line"],["rect","crop_square","Box"],["ellipse","circle","Circle"],["hl","ink_highlighter","Highlight"],["erase","ink_eraser","Eraser"]];
let fpDocked=false, fpDockEl=null;
const RM=()=>!!(window.matchMedia&&matchMedia("(prefers-reduced-motion: reduce)").matches);
const fq=s=>fpv.host?fpv.host.querySelector(s):null;
const isDock=()=>!!fpv.host&&fpv.host===fpDockEl;
function fpvDlg(){ let d=document.getElementById("fpv"); if(!d){ document.body.insertAdjacentHTML("beforeend",'<dialog id="fpv" aria-labelledby="fpvT"></dialog>'); d=document.getElementById("fpv"); wireFpv(d); } return d; }
function dockHost(){ if(!fpDockEl){ fpDockEl=document.createElement("section"); fpDockEl.id="fpDock"; fpDockEl.className="fpdock"; fpDockEl.setAttribute("aria-labelledby","fpdT"); wireFpv(fpDockEl); } return fpDockEl; }
function openPlan(id){
  const f=state.files.find(x=>x.id===id&&x.plan)||plans()[0]; if(!f)return;
  if(fpDocked)closeDock(true);
  const d=fpvDlg(); if(!d.open)fpv.opener=document.activeElement;
  if(fpv.id!==f.id)fpv.page=1; fpv.id=f.id; fpv.host=d; fpv.draw=false; drawFpv(); if(!d.open)d.showModal(); const st=fq(".fpv-stage"); if(st)st.focus({preventScroll:true}); loadFpv();
}
function dockPlan(){
  const d=document.getElementById("fpv"); fpDocked=true; fpv.opener=null;
  if(d&&d.open)d.close();
  const h=dockHost(); h.innerHTML=""; fpv.host=null;
  if(tab!=="meeting")location.hash="meeting"; else render();
}
function mountDock(){
  const slot=document.getElementById("fpDockSlot"); if(!slot)return; const h=dockHost(), fresh=fpv.host!==h||!h.firstChild;
  slot.replaceWith(h);
  if(fresh){ fpv.host=h; fpv.draw=false; drawFpv(); loadFpv(); }
  else { if(fpv.svg){ fpv.pend=null; drawInk(); } if(fpv.el&&fpv.fit)requestAnimationFrame(()=>fpvFit(false)); }
}
function closeDock(quiet){
  fpDocked=false; if(isDock()){ fpv.host=null; fpv.el=null; fpv.svg=null; fpv.tok=0; } if(fpDockEl){ fpDockEl.innerHTML=""; if(fpDockEl.parentNode)fpDockEl.remove(); }
  render();
  if(!quiet){ const b=document.querySelector('#evCall [data-act="fp-open"]'); if(b)b.focus({preventScroll:true}); }
}
function drawFpv(){
  const host=fpv.host, ps=plans(), f=state.files.find(x=>x.id===fpv.id&&x.plan)||ps[0]; if(!host||!f)return; fpv.id=f.id;
  const dock=isDock(), many=ps.length>1, t=planTitle(f)||f.name, tid=dock?"fpdT":"fpvT";
  const b=(a,ic,lab,key,cls)=>`<button type="button" class="fpv-b${cls?" "+cls:""}" data-fpv="${a}" aria-label="${lab}" title="${lab}${key?" ("+key+")":""}">${MS(ic)}</button>`;
  host.innerHTML=`<div class="fpv-bar">
    <div class="fpv-head">${MS("map")}<h2 id="${tid}" class="${many?"sr-only":""}">${esc(t)}</h2>${many?`<label class="fpv-pick"><span class="sr-only">Show floor plan</span><select class="fpv-sel">${ps.map(p=>`<option value="${p.id}" ${p.id===f.id?"selected":""}>${esc(planTitle(p)||p.name)}</option>`).join("")}</select></label>`:""}</div>
    <div class="fpv-tools" role="toolbar" aria-label="Floor plan view">
      ${many&&!dock?`<span class="fpv-nav">${b("prev","chevron_left","Previous plan")+b("next","chevron_right","Next plan")}<span class="fpv-sep" aria-hidden="true"></span></span>`:""}
      ${b("out","remove","Zoom out","−")}<span class="fpv-z" aria-live="polite">Fit</span>${b("in","add","Zoom in","+")}
      <button type="button" class="btn small" data-fpv="fit" title="Fit (0)">Fit</button>
      ${dock?"":`<button type="button" class="btn small fpv-act" data-fpv="actual" title="Actual size (1)">100%</button>`}
      <span class="fpv-sep" aria-hidden="true"></span>
      ${state.closed?"":`<button type="button" class="btn small fpv-draw" data-fpv="draw" aria-pressed="${fpv.draw}" aria-label="Draw" title="Draw on the plan (D)">${MS("draw")}<span class="fpv-lab">Draw</span></button>`}
      ${dock?b("full","open_in_full","Full screen"):(tab==="meeting"?`<button type="button" class="btn small fpv-dockbtn" data-fpv="dock" title="Show the plan beside the questions">${MS("vertical_split")}<span class="fpv-lab">Beside Questions</span></button>`:"")}
      ${downloads?`<button type="button" class="btn small fpv-exp" data-fpv="export" aria-label="Download with drawing" title="Download the plan with your drawing, as an image" ${hasInk(f)&&(f.ink[String(fpv.page||1)]||[]).length?"":"hidden"}>${MS("image")}<span class="fpv-lab">Download With Drawing</span></button>`:""}
      ${!dock&&downloads?`<button type="button" class="btn small fpv-new" data-fpv="download" aria-label="Download plan" title="Download the original file">${MS("download")}<span class="fpv-lab">Download Plan</span></button>`:""}
      ${dock?b("close","close","Close the floor plan"):`<button type="button" class="btn small primary fpv-close" data-fpv="close" aria-label="Close">${MS("close")}<span class="fpv-lab">Close</span></button>`}
    </div></div>
    <div class="fpv-inkbar" ${fpv.draw?"":"hidden"}>
      <span class="fpv-tools2" role="group" aria-label="Drawing tool">${TOOLS.map(([k,ic,n])=>`<button type="button" class="fpv-tool" data-tool="${k}" aria-pressed="${fpv.tool===k}" aria-label="${n}" title="${n}">${MS(ic)}<span class="fpv-lab">${n}</span></button>`).join("")}</span>
      <span class="fpv-pens" role="group" aria-label="Colour">${PENS.map(([c,n])=>`<button type="button" class="fpv-pen" data-pen="${c}" aria-label="${n}" title="${n}" aria-pressed="${fpv.color===c}" style="--pen:${c}"></button>`).join("")}</span>
      <button type="button" class="btn small" data-fpv="undo-ink">${MS("undo")}Undo</button>
      <button type="button" class="btn small" data-fpv="clear-ink">Clear</button>
      <span class="fpv-inknote">Saved with this plan.</span>
    </div>
    <div class="fpv-stage${fpv.draw?" drawing":""}" tabindex="0" role="region" aria-label="Floor plan, ${esc(t)}. Use the arrow keys to move around and plus or minus to zoom."></div>
    <div class="fpv-foot"></div>`;
  fpvFoot(); inkBtns();
  if(host.tagName==="DIALOG"){ const t=$("#toast"); if(t)host.appendChild(t); } /* keep messages and Undo above the full-screen plan */
}
function fpvFoot(){
  const el=fq(".fpv-foot"); if(!el)return;
  el.innerHTML=`<span class="fpv-hint">${fpv.draw?(fpv.pend?"Now click where it should end. Press Esc to cancel.":fpv.tool==="erase"?"Click or tap a line or shape to remove it, or drag across several. Undo brings it back.":fpv.tool==="pen"?"Draw with the mouse, a finger or a pen. Two fingers zoom. Turn Draw off to drag the plan.":"Drag to draw it, or click where it starts and then where it ends. Hold Shift to keep it straight or even."):"Drag or use the arrow keys to move. Scroll, pinch or press + and − to zoom."}</span>${fpv.pages>1?`<span class="fpv-pages"><button type="button" class="btn small" data-fpv="pgprev" ${fpv.page<=1?"disabled":""}>Previous Page</button><span>Page ${fpv.page} of ${fpv.pages}</span><button type="button" class="btn small" data-fpv="pgnext" ${fpv.page>=fpv.pages?"disabled":""}>Next Page</button></span>`:""}`;
}
function loadFpv(){
  const f=state.files.find(x=>x.id===fpv.id), st=fq(".fpv-stage"); if(!f||!st)return; const tok=fpv.tok=Math.random(), t=planTitle(f)||f.name;
  fpv.el=null; fpv.svg=null; st.innerHTML=`<div class="fpv-load" role="status"><div class="orb"></div>Opening the plan</div>`; fpvZoomTxt();
  const done=src=>{ if(tok!==fpv.tok)return; const w=src.naturalWidth||src.width, h=src.naturalHeight||src.height, wrap=document.createElement("div");
    wrap.className="fpv-img"; wrap.style.width=w+"px"; wrap.style.height=h+"px"; src.classList.add("fpv-src"); src.setAttribute("draggable","false"); wrap.appendChild(src);
    const svg=document.createElementNS("http://www.w3.org/2000/svg","svg"); svg.setAttribute("class","fpv-inklayer"); svg.setAttribute("viewBox","0 0 "+w+" "+h); svg.setAttribute("aria-hidden","true"); wrap.appendChild(svg);
    st.innerHTML=""; st.appendChild(wrap); fpv.el=wrap; fpv.svg=svg; fpv.w=w; fpv.h=h; drawInk(); fpvFit(false); };
  const fail=msg=>{ if(tok!==fpv.tok)return; fpv.el=null; st.innerHTML=`<div class="fpv-fail" role="alert"><p>${msg}</p>${downloads?`<button type="button" class="btn" data-fpv="download">${MS("download")}Download It Instead</button>`:""}</div>`; fpvZoomTxt(); };
  if(isPdf(f)){
    pdfDoc(f.id).then(doc=>{ fpv.pages=doc.numPages; if(fpv.page>fpv.pages)fpv.page=1; fpvFoot(); return pdfCanvas(f.id,fpv.page,3000); })
      .then(c=>{ c.setAttribute("role","img"); c.setAttribute("aria-label","Floor plan: "+t+(fpv.pages>1?", page "+fpv.page:"")); done(c); },()=>fail("This PDF can't be shown here."));
  } else { fpv.pages=1; const im=new Image(); im.alt="Floor plan: "+t; im.onload=()=>done(im); im.onerror=()=>fail("This plan can't be shown here."); im.src="/_blob/"+f.id; }
}
/* drawing: strokes live in plan coordinates, so they move and zoom with the plan */
/* drawings are saved with the plan (files[i].ink, by page) */
const curPlan=()=>state.files.find(x=>x.id===fpv.id);
const hasInk=f=>!!(f&&f.ink&&typeof f.ink==="object"&&Object.values(f.ink).some(a=>Array.isArray(a)&&a.length));
function inkList(){ const f=curPlan(); if(!f)return []; if(!f.ink||typeof f.ink!=="object"||Array.isArray(f.ink))f.ink={}; const k=String(fpv.page||1); if(!Array.isArray(f.ink[k]))f.ink[k]=[]; return f.ink[k]; }
const r1=n=>Math.round(n*10)/10;
function addInk(it){ it.pts=it.pts.map(p=>[r1(p[0]),r1(p[1])]); if(it.h)it.h=r1(it.h); if(it.z)it.z=Math.round(it.z*1000)/1000; inkList().push(it); touch(); }
const pathD=p=>p.length?"M"+p.map(q=>q[0].toFixed(1)+" "+q[1].toFixed(1)).join(" L"):"";
function inkSVG(s){ const a=s.pts[0], b=s.pts[s.pts.length-1], f=n=>n.toFixed(1);
  if(s.t==="line")return `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])}" stroke="${s.c}"/>`;
  if(s.t==="arrow"){ const th=Math.atan2(b[1]-a[1],b[0]-a[0]), h=s.h||20, p=d=>[b[0]-h*Math.cos(th+d),b[1]-h*Math.sin(th+d)], p1=p(-.45), p2=p(.45); return `<path d="M${f(a[0])} ${f(a[1])} L${f(b[0])} ${f(b[1])} M${f(p1[0])} ${f(p1[1])} L${f(b[0])} ${f(b[1])} L${f(p2[0])} ${f(p2[1])}" stroke="${s.c}"/>`; }
  if(s.t==="rect"||s.t==="hl"){ const x=Math.min(a[0],b[0]), y=Math.min(a[1],b[1]); return `<rect class="${s.t}" x="${f(x)}" y="${f(y)}" width="${f(Math.abs(b[0]-a[0]))}" height="${f(Math.abs(b[1]-a[1]))}" rx="${s.t==="hl"?f(6/(s.z||1)):0}" stroke="${s.c}" ${s.t==="hl"?`style="fill:${s.c}"`:""}/>`; }
  if(s.t==="ellipse")return `<ellipse cx="${f((a[0]+b[0])/2)}" cy="${f((a[1]+b[1])/2)}" rx="${f(Math.abs(b[0]-a[0])/2)}" ry="${f(Math.abs(b[1]-a[1])/2)}" stroke="${s.c}"/>`;
  return `<path d="${pathD(s.pts)}" stroke="${s.c}"/>`; }
function drawInk(){ if(fpv.svg)fpv.svg.innerHTML=inkList().map(inkSVG).join("")+(fpv.pend?`<circle class="pend" cx="${fpv.pend.a[0].toFixed(1)}" cy="${fpv.pend.a[1].toFixed(1)}" r="${(7/fpv.z).toFixed(1)}" stroke="${fpv.pend.c}" style="fill:${fpv.pend.c}"/>`:""); inkBtns(); }
/* Shift keeps lines at 45° steps and boxes and circles even */
function shapeEnd(a,b,t,shift){ if(!shift)return b; const dx=b[0]-a[0], dy=b[1]-a[1];
  if(t==="line"||t==="arrow"){ const th=Math.round(Math.atan2(dy,dx)/(Math.PI/4))*(Math.PI/4), r=Math.hypot(dx,dy); return [a[0]+r*Math.cos(th),a[1]+r*Math.sin(th)]; }
  const m=Math.max(Math.abs(dx),Math.abs(dy)); return [a[0]+Math.sign(dx||1)*m,a[1]+Math.sign(dy||1)*m]; }
function newShape(a,b){ return {t:fpv.tool,c:fpv.color,pts:[a,b],h:20/fpv.z,z:fpv.z}; }
function setTool(t){ fpv.tool=t; fpv.pend=null; fpv.erase=null; if(fpv.host)fpv.host.querySelectorAll(".fpv-tool").forEach(x=>x.setAttribute("aria-pressed",String(x.dataset.tool===t))); drawInk(); fpvFoot(); }
function inkBtns(){ const n=curPlan()?inkList().length:0; ["undo-ink","clear-ink"].forEach(a=>{ const b=fq(`[data-fpv="${a}"]`); if(b)b.disabled=!n; }); if(fpv.host)fpv.host.querySelectorAll('[data-fpv="export"]').forEach(b=>{ b.hidden=!n; }); }
function setDraw(on){ fpv.draw=on; const b=fq('[data-fpv="draw"]'), bar=fq(".fpv-inkbar"), st=fq(".fpv-stage"), top0=st?st.getBoundingClientRect().top:0; if(b)b.setAttribute("aria-pressed",String(on)); if(bar)bar.hidden=!on; if(st)st.classList.toggle("drawing",on); fpvFoot(); inkBtns();
  if(st&&fpv.el){ if(fpv.fit)fpvFit(false); else { fpv.y-=st.getBoundingClientRect().top-top0; fpvClamp(); fpvApply(false); } } /* the tool bar takes space: keep the plan where it was */ if(!on&&(fpv.stroke||fpv.pend)){ fpv.stroke=null; fpv.pend=null; drawInk(); } }
function planPt(e){ const st=fq(".fpv-stage"), r=st.getBoundingClientRect(); return [(e.clientX-r.left-fpv.x)/fpv.z,(e.clientY-r.top-fpv.y)/fpv.z]; }
function fpvZoomTxt(){ const z=fq(".fpv-z"); if(z)z.textContent=fpv.el?Math.round(fpv.z*100)+"%":"–"; }
function fpvApply(anim){ const el=fpv.el; if(!el)return; el.classList.toggle("anim",!!anim&&!RM()); el.style.transform=`translate(${fpv.x}px,${fpv.y}px) scale(${fpv.z})`; if(fpv.svg)fpv.svg.style.setProperty("--sw",(4/fpv.z).toFixed(2)+"px"); fpvZoomTxt(); }
function fpvBox(){ const st=fq(".fpv-stage"); return st?{w:st.clientWidth,h:st.clientHeight}:{w:0,h:0}; }
function fpvFit(anim){ if(!fpv.el)return; const s=fpvBox(); if(!s.w||!s.h)return; const z=Math.min(s.w/fpv.w,s.h/fpv.h)*.96; fpv.fitZ=z; fpv.z=z; fpv.x=(s.w-fpv.w*z)/2; fpv.y=(s.h-fpv.h*z)/2; fpv.fit=true; fpvApply(anim); }
function fpvClamp(){ const s=fpvBox(), w=fpv.w*fpv.z, h=fpv.h*fpv.z, m=Math.min(120,s.w/3,s.h/3); fpv.x=Math.min(s.w-m,Math.max(m-w,fpv.x)); fpv.y=Math.min(s.h-m,Math.max(m-h,fpv.y)); }
function fpvZoom(k,cx,cy,anim){ if(!fpv.el)return; const s=fpvBox(); if(cx==null){ cx=s.w/2; cy=s.h/2; } const nz=Math.min(Math.max(fpv.z*k,Math.min(fpv.fitZ,1)*.5),8), r=nz/fpv.z; fpv.x=cx-(cx-fpv.x)*r; fpv.y=cy-(cy-fpv.y)*r; fpv.z=nz; fpv.fit=false; fpvClamp(); fpvApply(anim); }
function fpvPan(dx,dy,anim){ if(!fpv.el)return; fpv.x+=dx; fpv.y+=dy; fpv.fit=false; fpvClamp(); fpvApply(anim); }
function fpvShow(id,focusSel){ fpv.id=id; fpv.page=1; fpv.pages=1; fpv.stroke=null; fpv.pend=null; drawFpv(); const b=focusSel&&fq(focusSel); if(b)b.focus(); loadFpv(); }
function fpvStep(dir,focusSel){ const ps=plans(), i=ps.findIndex(p=>p.id===fpv.id); if(ps.length<2)return; fpvShow(ps[(i+dir+ps.length)%ps.length].id,focusSel); }
/* eraser: remove one mark at a time by clicking it, or several by dragging across them */
function segD(p,a,b){ const dx=b[0]-a[0], dy=b[1]-a[1], L=dx*dx+dy*dy; let t=L?((p[0]-a[0])*dx+(p[1]-a[1])*dy)/L:0; t=Math.max(0,Math.min(1,t)); return Math.hypot(p[0]-a[0]-t*dx,p[1]-a[1]-t*dy); }
function inkHit(s,p,tol){ const a=s.pts[0], b=s.pts[s.pts.length-1];
  if(s.t==="rect"||s.t==="hl"){ const x0=Math.min(a[0],b[0]), x1=Math.max(a[0],b[0]), y0=Math.min(a[1],b[1]), y1=Math.max(a[1],b[1]);
    if(s.t==="hl"&&p[0]>=x0&&p[0]<=x1&&p[1]>=y0&&p[1]<=y1)return true;
    return segD(p,[x0,y0],[x1,y0])<tol||segD(p,[x1,y0],[x1,y1])<tol||segD(p,[x1,y1],[x0,y1])<tol||segD(p,[x0,y1],[x0,y0])<tol; }
  if(s.t==="ellipse"){ const cx=(a[0]+b[0])/2, cy=(a[1]+b[1])/2, rx=Math.max(Math.abs(b[0]-a[0])/2,.001), ry=Math.max(Math.abs(b[1]-a[1])/2,.001); return Math.abs(Math.hypot((p[0]-cx)/rx,(p[1]-cy)/ry)-1)*Math.min(rx,ry)<tol; }
  if(s.t==="line"||s.t==="arrow")return segD(p,a,b)<tol;
  for(let i=1;i<s.pts.length;i++)if(segD(p,s.pts[i-1],s.pts[i])<tol)return true; return false; }
function inkAt(p){ const l=inkList(), tol=12/fpv.z; for(let i=l.length-1;i>=0;i--)if(inkHit(l[i],p,tol))return i; return -1; }
function inkHot(i){ if(!fpv.svg)return; Array.from(fpv.svg.children).forEach((el,k)=>el.classList.toggle("hot",k===i)); const st=fq(".fpv-stage"); if(st)st.classList.toggle("erasing",i>-1); }
function eraseAt(p){ const i=inkAt(p); if(i<0)return; const l=inkList(); fpv.erase.list.push({i,it:l[i]}); l.splice(i,1); drawInk(); }
function eraseDone(){ const er=fpv.erase; fpv.erase=null; if(!er||!er.list.length)return; touch(); fpvFoot();
  toast(er.list.length===1?"Removed.":"Removed "+er.list.length+" marks.",()=>{ const g=state.files.find(x=>x.id===er.id); if(!g)return; if(!g.ink||typeof g.ink!=="object")g.ink={}; const l=Array.isArray(g.ink[er.k])?g.ink[er.k]:(g.ink[er.k]=[]);
    er.list.slice().reverse().forEach(r=>l.splice(Math.min(r.i,l.length),0,r.it)); touch(); if(fpv.id===er.id&&String(fpv.page||1)===er.k)drawInk(); }); }
function paintInk(x,items,lw){
  items.forEach(s=>{ const a=s.pts[0], b=s.pts[s.pts.length-1]; x.save(); x.strokeStyle=s.c; x.fillStyle=s.c; x.lineWidth=lw; x.lineCap="round"; x.lineJoin="round"; x.beginPath();
    if(s.t==="rect"||s.t==="hl"){ x.rect(Math.min(a[0],b[0]),Math.min(a[1],b[1]),Math.abs(b[0]-a[0]),Math.abs(b[1]-a[1])); if(s.t==="hl"){ x.globalAlpha=.24; x.fill(); x.globalAlpha=.8; x.lineWidth=lw/2; } x.stroke(); }
    else if(s.t==="ellipse"){ x.ellipse((a[0]+b[0])/2,(a[1]+b[1])/2,Math.abs(b[0]-a[0])/2,Math.abs(b[1]-a[1])/2,0,0,Math.PI*2); x.stroke(); }
    else if(s.t==="line"||s.t==="arrow"){ x.moveTo(a[0],a[1]); x.lineTo(b[0],b[1]); if(s.t==="arrow"){ const th=Math.atan2(b[1]-a[1],b[0]-a[0]), hh=Math.max(s.h||20,lw*4); [-.45,.45].forEach(q=>{ x.moveTo(b[0]-hh*Math.cos(th+q),b[1]-hh*Math.sin(th+q)); x.lineTo(b[0],b[1]); }); } x.stroke(); }
    else { s.pts.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); }
    x.restore(); });
}
async function exportPlan(){
  const f=curPlan(), src=fpv.el&&fpv.el.querySelector(".fpv-src"); if(!f||!src||!downloads)return;
  try{
    const w=fpv.w, h=fpv.h, band=Math.round(Math.max(64,Math.max(w,h)/30)), c=document.createElement("canvas"); c.width=w; c.height=h+band; const x=c.getContext("2d");
    x.fillStyle="#fff"; x.fillRect(0,0,c.width,c.height);
    const title=[state.brief.name,planTitle(f)||planName(f.name),fpv.pages>1?"Page "+fpv.page:"",state.brief.date?fmtDate(state.brief.date):""].filter(Boolean).join("   ·   ");
    x.fillStyle="#1b1b1b"; x.font=`600 ${Math.round(band*.4)}px "Google Sans Flex", Arial, sans-serif`; x.textBaseline="middle"; x.fillText(title,Math.round(band*.4),band/2,w-band*.8);
    x.fillStyle="#d4d4d4"; x.fillRect(0,band-2,w,2);
    x.drawImage(src,0,band,w,h); x.translate(0,band); paintInk(x,inkList(),Math.max(3,Math.round(Math.max(w,h)/500)));
    const blob=await new Promise(r=>c.toBlob(r,"image/png")); if(!blob)throw new Error("png");
    const name=(((state.brief.name||"Event")+" - "+(planTitle(f)||planName(f.name))+(fpv.pages>1?" p"+fpv.page:"")).replace(/[^\w\- ,]+/g,"").trim()||"Floor plan")+" (marked up).png";
    await downloads.save({filename:name,data:await blob.arrayBuffer()});
  }catch(e){ if(!(e&&e.code==="declined"))toast("The marked-up plan could not be downloaded. Try again."); }
}
function wireFpv(d){
  const mine=()=>fpv.host===d;
  d.addEventListener("click",e=>{ if(!mine())return; const tl=e.target.closest(".fpv-tool"); if(tl){ setTool(tl.dataset.tool); return; }
    const pen=e.target.closest("[data-pen]"); if(pen){ fpv.color=pen.dataset.pen; d.querySelectorAll("[data-pen]").forEach(x=>x.setAttribute("aria-pressed",String(x===pen))); return; }
    const b=e.target.closest("[data-fpv]"); if(!b||b.disabled)return; const a=b.dataset.fpv;
    if(a==="close"){ if(d===fpDockEl)closeDock(); else d.close(); }
    else if(a==="download")saveFile(fpv.id);
    else if(a==="dock")dockPlan();
    else if(a==="full"){ const id=fpv.id; openPlan(id); }
    else if(a==="draw")setDraw(!fpv.draw);
    else if(a==="undo-ink"){ if(fpv.pend)fpv.pend=null; else { inkList().pop(); touch(); } drawInk(); fpvFoot(); }
    else if(a==="clear-ink"){ const f=curPlan(), k=String(fpv.page||1), was=inkList().slice(); fpv.pend=null; f.ink[k]=[]; touch(); drawInk(); fpvFoot(); toast("Drawing cleared.",()=>{ const g=state.files.find(x=>x.id===f.id); if(!g)return; if(!g.ink||typeof g.ink!=="object")g.ink={}; g.ink[k]=was; touch(); if(fpv.id===g.id)drawInk(); }); }
    else if(a==="export")exportPlan();
    else if(a==="in")fpvZoom(1.25,null,null,true); else if(a==="out")fpvZoom(.8,null,null,true); else if(a==="fit")fpvFit(true); else if(a==="actual")fpvZoom(1/fpv.z,null,null,true);
    else if(a==="prev"||a==="next")fpvStep(a==="next"?1:-1,`[data-fpv="${a}"]`);
    else if(a==="pgprev"||a==="pgnext"){ fpv.page=Math.min(fpv.pages,Math.max(1,fpv.page+(a==="pgnext"?1:-1))); fpvFoot(); const nb=fq(`[data-fpv="${a}"]`); if(nb&&!nb.disabled)nb.focus(); else { const o=fq(`[data-fpv="${a==="pgnext"?"pgprev":"pgnext"}"]`); if(o)o.focus(); } loadFpv(); } });
  d.addEventListener("change",e=>{ if(mine()&&e.target.classList.contains("fpv-sel"))fpvShow(e.target.value,".fpv-sel"); });
  d.addEventListener("keydown",e=>{ if(!mine())return; const tg=e.target.tagName; if(tg==="SELECT"||tg==="INPUT"||tg==="TEXTAREA"||e.ctrlKey||e.metaKey||e.altKey)return; const k=e.key, step=e.shiftKey?240:80;
    if(k==="+"||k==="="){ fpvZoom(1.25,null,null,true); e.preventDefault(); }
    else if(k==="-"||k==="_"){ fpvZoom(.8,null,null,true); e.preventDefault(); }
    else if(k==="0"){ fpvFit(true); e.preventDefault(); }
    else if(k==="1"&&d!==fpDockEl){ if(fpv.el)fpvZoom(1/fpv.z,null,null,true); e.preventDefault(); }
    else if(k==="d"||k==="D"){ setDraw(!fpv.draw); e.preventDefault(); }
    else if(e.target.classList&&e.target.classList.contains("fpv-stage")&&/^Arrow/.test(k)){ fpvPan(k==="ArrowLeft"?step:k==="ArrowRight"?-step:0,k==="ArrowUp"?step:k==="ArrowDown"?-step:0,true); e.preventDefault(); } });
  d.addEventListener("pointerdown",e=>{ if(!mine())return; const st=e.target.closest(".fpv-stage"); if(!st||!fpv.el||e.button>0)return; try{ st.setPointerCapture(e.pointerId); }catch(x){} fpv.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY});
    if(fpv.draw&&fpv.ptrs.size===1){ const p=planPt(e);
      if(fpv.tool==="erase"){ fpv.erase={id:fpv.id,k:String(fpv.page||1),list:[]}; eraseAt(p); }
      else if(fpv.tool==="pen"){ fpv.stroke={t:"pen",c:fpv.color,pts:[p]}; const path=document.createElementNS("http://www.w3.org/2000/svg","path"); path.setAttribute("stroke",fpv.color); path.setAttribute("d",pathD([p,[p[0]+.01,p[1]+.01]])); fpv.svg.appendChild(path); fpv.stroke.el=path; }
      else if(fpv.pend){ const sh=newShape(fpv.pend.a,shapeEnd(fpv.pend.a,p,fpv.tool,e.shiftKey)); sh.c=fpv.pend.c; fpv.pend=null; addInk(sh); drawInk(); fpvFoot(); fpv.ptrs.delete(e.pointerId); }
      else { fpv.stroke=Object.assign(newShape(p,p),{sx:e.clientX,sy:e.clientY}); const g=document.createElementNS("http://www.w3.org/2000/svg","g"); fpv.svg.appendChild(g); fpv.stroke.el=g; } }
    else if(fpv.stroke){ fpv.stroke.el.remove(); fpv.stroke=null; }
    else if(fpv.erase)eraseDone();
    else if(!fpv.draw)st.classList.add("grab"); });
  d.addEventListener("pointermove",e=>{ if(!mine())return; const p=fpv.ptrs.get(e.pointerId);
    if(!p){ if(fpv.draw&&fpv.tool==="erase"&&fpv.svg&&e.target.closest(".fpv-stage"))inkHot(inkAt(planPt(e))); return; }
    const st=fq(".fpv-stage"); if(!st)return; const r=st.getBoundingClientRect();
    if(fpv.ptrs.size===1&&fpv.erase)eraseAt(planPt(e));
    else if(fpv.ptrs.size===1){ if(fpv.stroke&&fpv.stroke.t==="pen"){ const q=planPt(e), l=fpv.stroke.pts[fpv.stroke.pts.length-1]; if(Math.hypot(q[0]-l[0],q[1]-l[1])*fpv.z>1.5){ fpv.stroke.pts.push(q); fpv.stroke.el.setAttribute("d",pathD(fpv.stroke.pts)); } }
      else if(fpv.stroke){ const s=fpv.stroke; s.pts[1]=shapeEnd(s.pts[0],planPt(e),s.t,e.shiftKey); s.el.innerHTML=inkSVG(s); } else if(!fpv.draw)fpvPan(e.clientX-p.x,e.clientY-p.y,false); }
    else { const o=Array.from(fpv.ptrs.entries()).find(([k])=>k!==e.pointerId)[1], d0=Math.hypot(p.x-o.x,p.y-o.y), d1=Math.hypot(e.clientX-o.x,e.clientY-o.y); if(d0>0)fpvZoom(d1/d0,(e.clientX+o.x)/2-r.left,(e.clientY+o.y)/2-r.top,false); }
    fpv.ptrs.set(e.pointerId,{x:e.clientX,y:e.clientY}); });
  const up=e=>{ if(!fpv.ptrs.has(e.pointerId))return; fpv.ptrs.delete(e.pointerId);
    if(fpv.erase&&!fpv.ptrs.size)eraseDone();
    if(fpv.stroke&&!fpv.ptrs.size){ const s=fpv.stroke; fpv.stroke=null;
      if(s.t==="pen"){ if(s.pts.length<2)s.pts.push([s.pts[0][0]+.01,s.pts[0][1]+.01]); addInk({t:"pen",c:s.c,pts:s.pts}); }
      else if(Math.hypot(e.clientX-s.sx,e.clientY-s.sy)<6)fpv.pend={a:s.pts[0],c:s.c}; /* a click: wait for the end point */
      else addInk({t:s.t,c:s.c,pts:s.pts,h:s.h,z:s.z});
      drawInk(); fpvFoot(); }
    if(!fpv.ptrs.size){ const st=fq(".fpv-stage"); if(st)st.classList.remove("grab"); } };
  d.addEventListener("pointerup",up); d.addEventListener("pointercancel",up);
  d.addEventListener("pointerout",e=>{ if(mine()&&e.target.classList&&e.target.classList.contains("fpv-stage")&&!e.target.contains(e.relatedTarget))inkHot(-1); });
  d.addEventListener("wheel",e=>{ if(!mine())return; const st=e.target.closest(".fpv-stage"); if(!st||!fpv.el)return; e.preventDefault(); const r=st.getBoundingClientRect(); fpvZoom(Math.exp(-e.deltaY*(e.ctrlKey?.01:.0015)),e.clientX-r.left,e.clientY-r.top,false); },{passive:false});
  d.addEventListener("dblclick",e=>{ if(!mine()||fpv.draw)return; const st=e.target.closest(".fpv-stage"); if(!st||!fpv.el)return; const r=st.getBoundingClientRect(); if(fpv.z>fpv.fitZ*1.05)fpvFit(true); else fpvZoom(2.5,e.clientX-r.left,e.clientY-r.top,true); });
  if(d.tagName==="DIALOG")d.addEventListener("cancel",e=>{ if(fpv.host===d&&fpv.pend){ e.preventDefault(); fpv.pend=null; drawInk(); fpvFoot(); } });
  d.addEventListener("keydown",e=>{ if(e.key==="Escape"&&fpv.host===d&&d===fpDockEl&&fpv.pend){ fpv.pend=null; drawInk(); fpvFoot(); } });
  if(d.tagName==="DIALOG")d.addEventListener("close",()=>{ const o=fpv.opener; fpv.opener=null; const t=$("#toast"); if(t&&t.parentNode===d)document.body.appendChild(t); d.innerHTML=""; fpv.ptrs.clear(); fpv.stroke=null; fpv.pend=null;
    if(fpv.host===d){ fpv.host=null; fpv.el=null; fpv.svg=null; fpv.tok=0; }
    if(!fpDocked){ if(tab==="brief")render(); const f=o&&o.dataset&&o.dataset.id?document.querySelector(`.fpacts [data-act="fp-open"][data-id="${o.dataset.id}"]`):o; const t=f&&document.contains(f)?f:(o&&document.contains(o)?o:null); if(t)t.focus({preventScroll:true}); } });
  window.addEventListener("resize",()=>{ if(!mine()||!fpv.el||!d.isConnected)return; if(fpv.fit)fpvFit(false); else { fpvClamp(); fpvApply(false); } });
}
function openDeleteFile(id){
  const f=state.files.find(x=>x.id===id); if(!f)return; const d=$("#dlg");
  d.innerHTML=`<div class="stack"><h2>Delete this ${f.plan?"floor plan":"file"}?</h2><p style="margin:0">"${esc(f.name)}" will be deleted for good. This cannot be undone.</p><div class="row"><button class="btn primary" type="button" id="dfGo">Delete the ${f.plan?"Floor Plan":"File"}</button><button class="btn" type="button" data-act="close-dlg">Cancel</button></div></div>`;
  $("#dfGo").addEventListener("click",async()=>{ d.close(); try{ if(assets)await assets.delete(id); }catch(e){} state.files=state.files.filter(x=>x.id!==id); touch(); render(); toast(f.plan?"Floor plan deleted.":"File deleted."); });
  d.showModal();
}
const draftRos=()=>runAI("ros",async()=>{
  const j=await ask(`${context()}
ANSWERS SO FAR: ${JSON.stringify(state.questions.filter(ans).map(q=>({question:q.text,answer:q.answer})))}
NOTES: ${JSON.stringify(state.notes.map(n=>n.text))}
RUN OF SHOW LINES ALREADY ENTERED (do not repeat): ${JSON.stringify(state.runOfShow.map(r=>({day:r.day||"Event day",time:r.time,item:r.item})))}
For each line give "day" as one of "Setup day", "Event day" or "After the event", and "dur" as minutes when a length was stated (otherwise empty).
Draft the run of show for the event day, in time order: setup and load-in, AV test, catering delivery, doors, each program segment, teardown. Use times stated in the brief, answers or notes. Where no time was given, leave "time" empty instead of guessing. Owner only if a person or vendor was named. Site is one of HQ, NTH, STH, EST, All Offices, or empty.
Return only JSON: {"rows":[{"day":"","time":"","dur":"","item":"","owner":"","site":"","notes":""}]}`);
  let n=0; (j.rows||[]).forEach(r=>{ if(r&&r.item){ n++; state.runOfShow.push({id:uid(),day:ROSDAYS.includes(r.day)?r.day:"Event day",dur:r.dur?String(r.dur):"",time:r.time||"",item:String(r.item),owner:r.owner||"",site:SITES.includes(r.site)?r.site:"",notes:r.notes||""}); } });
  toast("Claude Opus added "+plural(n,"line")+" to the run of show.");
});

/* ---------- export ---------- */
function sheets(){
  const b=state.brief, order=i=>STATUSES.indexOf(i.status);
  return [
    {name:"Event Overview",kv:true,widths:[26,90],rows:[["Event",b.name],["Type",b.type],["Date",fmtDate(b.date)],["Time",b.time],["Sites",b.sites.join(", ")],["Expected headcount",b.headcount],["Budget notes",b.budget],["What we know so far",b.known],["Exported",fmtDate(todayISO())],["Open action items",liveItems().filter(i=>i.status!=="Done").length],["Overdue action items",liveItems().filter(isOverdue).length]]},
    {name:"Q and A",widths:[22,60,70,12,26],head:["Section","Question","Answer","Status","Answered In"],rows:state.questions.map(q=>[q.section,q.text,q.answer,q.status==="skipped"?"Skipped":ans(q)?"Answered":"Open",meetingName(q.answeredIn)])},
    {name:"Action Items",widths:[46,46,20,12,18,11,14,19,50],head:["Action Item","What It Is For","Owner","Site","Workstream","Priority","Due Date","Status","Notes"],items:true,rows:liveItems().slice().sort((x,y)=>(x.workstream||"zz").localeCompare(y.workstream||"zz")||order(x)-order(y)||(x.due||"9999").localeCompare(y.due||"9999")).flatMap(i=>[{cells:[i.task,i.why,i.owner,i.site,i.workstream,i.priority,fmtDate(i.due),i.status,i.notes],status:i.status,overdue:isOverdue(i),parent:subs(i).length>0}].concat(subs(i).map(x=>({cells:["      - "+x.text,"",x.owner,"","","",fmtDate(x.due),x.done?"Done":"Open",""],status:x.done?"Done":"Not Started",overdue:!x.done&&x.due&&x.due<todayISO(),sub:true}))))},
    {name:"By Owner",widths:[24,60,46,12,14],head:["Owner","Open Step","Part Of","Site","Due Date"],rows:(()=>{ const m=ownerSteps(liveItems()); return Object.keys(m).sort((a,b)=>(a||"zzz").localeCompare(b||"zzz")).flatMap(o=>m[o].map(x=>[o||"No owner",x.text,x.parent,x.site,fmtDate(x.due)])); })()},
    {name:"Risks",widths:[80,12,22,14,60,22],head:["Risk","Severity","Owner","Status","Mitigation Or Next Step","Raised"],rows:state.risks.slice().sort((a,b)=>((a.status==="Closed")-(b.status==="Closed"))||((a.severity==="high"?0:1)-(b.severity==="high"?0:1))).map(r=>[r.text,r.severity==="high"?"High":"Medium",r.owner,r.status,r.mitigation,meetingName(r.meetingId)])},
    {name:"Change Log",widths:[14,24,90,22],head:["Date","Call","What Changed","Source"],rows:state.changes.map(c=>[fmtDate(c.date),meetingName(c.meetingId),c.text,c.source==="manual"?"Recorded on the call":c.source==="answer"?"Edited answer":c.source==="field"?"Logged automatically":"Found by Claude"])},
    {name:"Run of Show",widths:[16,14,8,56,22,12,44,8],head:["Day","Time","Mins","What Happens","Owner","Site","Notes","Done"],rows:sortRos().map(r=>[r.day||"Event day",r.time,r.dur||"",r.item,r.owner,r.site,r.notes,r.done?"Yes":""])},
    {name:"Budget",widths:[26,40,12,16,14,16,20,20,18],head:["Vendor","What For","Site","Price Incl. Tax","Service Fee","Total To Client","Status","Approver","Approval Needed By"],rows:state.quotes.map(q=>{ const c=quoteCalc(q); return [q.vendor,q.desc,q.site,c.amt,c.iwg,c.total,q.status,q.approver,isoDate(q.needBy)?fmtDate(q.needBy):""]; }).concat(state.quotes.length?[(()=>{ const t=budgetTotals(); return ["Total (excluding declined)","","",t.amt,t.iwg,t.total,"","",""]; })()].concat(num(state.budgetTarget)?[["Budget","","","","",num(state.budgetTarget),"","",""]]:[]):[])},
    {name:"Issues Log",widths:[14,12,90],head:["Date","Time","Issue"],rows:state.issues.map(x=>[fmtDate(x.date),x.time,x.text])},
    {name:"Contacts",widths:[26,28,36,12,34],head:["Name","Company Or Team","Role In This Event","Site","Email Or Phone"],rows:state.contacts.map(c=>[c.name,c.org,c.role,c.site,c.reach])},
    {name:"Decisions",widths:[90,22,14,26,22,20],head:["Decision","Category","Status","Call","Approval","Approver"],rows:state.notes.filter(n=>n.kind==="decision").sort((x,y)=>(x.category||"zz").localeCompare(y.category||"zz")||(!!x.superseded)-(!!y.superseded)).map(n=>[n.text,n.category||"",n.superseded?"Replaced":"Current",meetingName(n.meetingId),n.approval||"",n.approver||""])},
    {name:"Open Questions",widths:[90,36],head:["Open Question","Source"],rows:state.questions.filter(q=>q.status==="open"&&!ans(q)).map(q=>[q.text,"Question list"]).concat(state.notes.filter(n=>n.kind==="question").map(n=>[n.text,"Note, "+meetingName(n.meetingId)]))},
    {name:"Notes",widths:[90,18,26],head:["Note","Type","Call"],rows:state.notes.filter(n=>n.kind!=="decision"&&n.kind!=="question").map(n=>[n.text,KINDS[n.kind],meetingName(n.meetingId)])},
    {name:"Meeting Log",widths:[20,16,70],head:["Call","Date","On The Call"],rows:state.meetings.map(m=>[m.label,fmtDate(m.date),m.attendees||""])},
    {name:"Wrap-Up",widths:[30,110],head:["Topic","Notes"],rows:[["What went well",state.wrap.well],["What to change next time",state.wrap.change],["Client and attendee feedback",state.wrap.feedback],["Final attendance",state.wrap.attendance],["Wrap-up report",state.wrap.report],["Lessons for the playbook",state.lessons||""],["Files attached",state.files.map(f=>f.name+(f.plan?" (floor plan"+(planTitle(f)?": "+planTitle(f):"")+(hasInk(f)?", marked up":"")+")":f.note?" ("+f.note+")":"")).join("; ")]].filter(r=>r[1])}
  ];
}
async function buildFormatted(){
  const wb=new ExcelJS.Workbook(); wb.creator="Event Planner";
  const NAVY="FF151D2E", GOLD="FFD3B06A", LINE="FFD9D2C5";
  const STF={"Done":"FFDDF0DF","In Progress":"FFFBEED3","Waiting On Others":"FFE4EAF6","Not Started":"FFF1EEE8"};
  const border={bottom:{style:"thin",color:{argb:LINE}}};
  sheets().forEach(s=>{
    const ws=wb.addWorksheet(s.name,s.kv?{}:{views:[{state:"frozen",ySplit:1}]});
    ws.columns=s.widths.map(w=>({width:w}));
    if(s.kv){
      const t=ws.addRow([state.brief.name||"Event",""]); t.font={bold:true,size:18,color:{argb:"FFFFFFFF"}}; t.height=32;
      t.eachCell({includeEmpty:true},c=>{c.fill={type:"pattern",pattern:"solid",fgColor:{argb:NAVY}};c.alignment={vertical:"middle"};c.border={bottom:{style:"medium",color:{argb:GOLD}}};});
      s.rows.forEach(r=>{ const row=ws.addRow(r); row.getCell(1).font={bold:true}; row.eachCell({includeEmpty:true},c=>{c.alignment={wrapText:true,vertical:"top",horizontal:"left"};c.border=border;}); });
      return;
    }
    const h=ws.addRow(s.head); h.height=24;
    h.eachCell(c=>{c.font={bold:true,color:{argb:"FFFFFFFF"}};c.fill={type:"pattern",pattern:"solid",fgColor:{argb:NAVY}};c.alignment={vertical:"middle",wrapText:true};c.border={bottom:{style:"medium",color:{argb:GOLD}}};});
    s.rows.forEach(r=>{
      const cells=s.items?r.cells:r, row=ws.addRow(cells);
      for(let c=1;c<=s.head.length;c++){ const cell=row.getCell(c); cell.alignment={wrapText:true,vertical:"top"}; cell.border=border; }
      if(s.items&&r.parent)row.getCell(1).font={bold:true}; if(s.items&&r.sub)row.getCell(1).font={color:{argb:"FF596070"}};
      if(s.items){ row.getCell(8).fill={type:"pattern",pattern:"solid",fgColor:{argb:STF[r.status]||STF["Not Started"]}}; if(r.overdue)row.getCell(7).font={bold:true,color:{argb:"FFA3271F"}}; if(cells[5]==="Urgent")row.getCell(6).font={bold:true,color:{argb:"FFA3271F"}}; }
    });
    if(s.name==="Budget"){ [4,5,6].forEach(c=>{ ws.getColumn(c).numFmt='"$"#,##0.00'; }); ws.eachRow((row,ri)=>{ if(ri>1&&/^(Total|Budget)/.test(String(row.getCell(1).value||"")))row.font={bold:true}; }); }
    ws.autoFilter={from:{row:1,column:1},to:{row:1,column:s.head.length}};
  });
  return await wb.xlsx.writeBuffer();
}
function buildPlain(){
  const wb=XLSX.utils.book_new();
  sheets().forEach(s=>{ const rows=s.kv?s.rows:[s.head].concat(s.rows.map(r=>s.items?r.cells:r)); const ws=XLSX.utils.aoa_to_sheet(rows); ws["!cols"]=s.widths.map(w=>({wch:w})); XLSX.utils.book_append_sheet(wb,ws,s.name); });
  return XLSX.write(wb,{type:"array",bookType:"xlsx"});
}
async function exportXlsx(){
  const err=$("#xErr"); if(err)err.textContent="";
  let buf=null, plain=false;
  try{ if(typeof ExcelJS!=="undefined")buf=await buildFormatted(); }catch(e){ buf=null; }
  if(!buf){ try{ if(typeof XLSX!=="undefined"){ buf=buildPlain(); plain=true; } }catch(e){} }
  if(!buf){ if(err)err.textContent="The Excel library did not load. Reload the page and try again."; return; }
  const name=((state.brief.name||"Event").replace(/[^\w\- ]+/g,"").trim()||"Event")+" Workbook "+todayISO()+".xlsx";
  try{ await downloads.save({filename:name,data:buf}); if(plain)toast("The formatted version could not be built here, so a plain workbook was saved."); }
  catch(e){ if(err&&e&&e.code!=="declined")err.textContent=e.code==="rate_limited"?"A save prompt is already open.":"The workbook could not be saved here."; }
}

/* ---------- events ---------- */
function addNote(){ const el=$("#noteIn"); const t=el.value.trim(); if(!t)return; const n={id:uid(),text:t,kind:"unsorted",meetingId:state.currentMeeting}; state.notes.unshift(n); pending.add(n.id); el.value=""; touch(); render(); const x=$("#noteIn"); if(x)x.focus(); }
function addQ(){ const el=$("#newQ"); const t=el.value.trim(); if(!t)return; const st=steps(), cur=st[stepIndex(st)], follow=meetingIdx(state.currentMeeting)>0;
  state.questions.push({id:uid(),section:follow?"Added on the call":(cur&&cur.type==="q"?cur.title:"General"),text:t,answer:"",status:"open",source:"manual",createdIn:state.currentMeeting,answeredIn:""});
  if(follow)state.stepKey="fresh"; el.value=""; touch(); render(); }
function goStep(i){ const st=steps(); if(i<0||i>=st.length)return; stepSince=Date.now(); state.stepKey=st[i].key; touch(); render(); window.scrollTo(0,0); }
document.addEventListener("click",e=>{
  const a=e.target.closest("[data-act]"); if(!a||a.disabled)return; const act=a.dataset.act, id=a.dataset.id;
  if(act==="build-questions")buildQuestions();
  else if(act==="ai-update"){ const st=steps(), cur=st[stepIndex(st)]; aiUpdate(cur&&cur.type==="q"?cur.title:""); }
  else if(act==="recap")draftRecap();
  else if(act==="transcript")checkTranscript();
  else if(act==="ros")draftRos();
  else if(act==="open-changes")openChanges();
  else if(act==="add-quote"){ const q={id:uid(),vendor:"",desc:"",site:"",amount:"",status:"Quote requested",approver:""}; state.quotes.push(q); touch(); render(); const el=document.getElementById("qt-"+q.id+"-vendor"); if(el)el.focus(); }
  else if(act==="toggle-dayof"){ dayOf=!dayOf; render(); window.scrollTo(0,0); }
  else if(act==="add-issue"){ const el=$("#issIn"), t=el.value.trim(); if(!t)return; state.issues.push({id:uid(),time:new Date().toLocaleTimeString("en-US",{hour:"numeric",minute:"2-digit"}),date:todayISO(),text:t}); el.value=""; touch(); render(); const x=$("#issIn"); if(x)x.focus(); }
  else if(act==="del-issue")withUndo("Issue removed.",()=>{ state.issues=state.issues.filter(x=>x.id!==id); });
  else if(act==="clear-search"){ searchQ=""; $("#q").value=""; render(); }
  else if(act==="goto"){ const k=a.dataset.kind; searchQ=""; $("#q").value="";
    if(k==="Answer"){ const qq=state.questions.find(x=>x.id===id); if(qq){ if(qq.createdIn&&state.meetings.some(m=>m.id===qq.createdIn))state.currentMeeting=qq.createdIn; const st=steps().find(z=>z.qs.includes(qq)); if(st)state.stepKey=st.key; } }
    if(location.hash==="#"+a.dataset.tab){ render(); } else location.hash=a.dataset.tab;
    if((k==="Task"||k==="Step")&&id)setTimeout(()=>openItem(id),60); }
  else if(act==="group")groupTasks();
  else if(act==="cleanup")cleanUp();
  else if(act==="riskcheck"){ const m=document.getElementById("clMenu"); if(m)m.open=false; riskCheck(); }
  else if(act==="toggle-subs"){ if(expanded.has(id))expanded.delete(id); else expanded.add(id); render(); }
  else if(act==="set-group"){ state.groupBy=a.dataset.g; touch(); render(); }
  else if(act==="set-site"){ filt.site=a.dataset.s||""; render(); }
  else if(act==="week-all"){ weekAll=!weekAll; render(); }
  else if(act==="toggle-compact"){ state.compact=!state.compact; touch(); render(); }
  else if(act==="toggle-col"){ const c=a.dataset.c, arr=state.collapsed||[]; state.collapsed=arr.includes(c)?arr.filter(x=>x!==c):arr.concat([c]); touch(); render(); }
  else if(act==="q-fee"){ const q=state.quotes[+a.dataset.i]; if(q){ const m=a.dataset.m; if(m)q.feeMode=m; else delete q.feeMode; if(m==="custom"&&!q.iwgPct)q.iwgPct=state.feePct||"10"; touch(); render(); if(m==="custom"){ const el=document.getElementById("qt-"+q.id+"-iwgPct"); if(el){ el.focus(); el.select(); } } } }
  else if(act==="clear-past"){ withUndo("Lessons removed.",()=>{ state.pastLessons=""; }); }
  else if(act==="show-overdue"){ filt.over=!filt.over; render(); }
  else if(act==="show-unowned"){ filt.owner=filt.owner==="__none"?"":"__none"; render(); }
  else if(act==="add-decision"){ const el=$("#decIn"), t=el.value.trim(); if(!t)return; addDecision({text:t,category:$("#decCat").value},curMeeting(),"manual"); el.value=""; touch(); render(); const x=$("#decIn"); if(x)x.focus(); }
  else if(act==="dec-cat"){ const n=state.notes.find(x=>x.id===id); if(n){ n.category=a.dataset.c||""; touch(); render(); toast(a.dataset.c?"Moved to "+a.dataset.c+".":"Moved to Not sorted yet."); } }
  else if(act==="dec-app"){ const n=state.notes.find(x=>x.id===id); if(n){ n.approval=a.dataset.v||""; const set=n.approval==="Waiting on approval"&&!isoDate(n.needBy); if(set)n.needBy=defNeed(); touch(); render(); if(set)toast("Needed by "+fmtD(n.needBy)+". Change the date if it should be sooner."); } }
  else if(act==="toggle-sup"){ const n=state.notes.find(x=>x.id===id); if(n){ n.superseded=!n.superseded; touch(); render(); } }
  else if(act==="add-ds"){ draftSubs.push({id:uid(),text:"",owner:"",due:"",done:false}); drawSubs(); const el=document.getElementById("ds-"+(draftSubs.length-1)+"-text"); if(el)el.focus(); }
  else if(act==="del-ds"){ draftSubs.splice(+a.dataset.i,1); drawSubs(); }
  else if(act==="start-over")openReset();
  else if(act==="add-note")addNote();
  else if(act==="add-q")addQ();
  else if(act==="step")goStep(+a.dataset.to);
  else if(act==="next-step"){ const st=steps(), si=stepIndex(st), cur=st[si];
    if(cur&&cur.type==="q"&&sample&&!busy&&pending.size)aiUpdate(cur.title);
    if(si<st.length-1)goStep(si+1); else location.hash="export"; }
  else if(act==="toggle-skip"){ const q=state.questions.find(x=>x.id===id); if(q){ const was=q.status==="skipped"; withUndo(was?"Question brought back.":"Question skipped.",()=>{ q.status=was?"open":"skipped"; delete q.skippedBy; }); } }
  else if(act==="edit-q")openQ(id);
  else if(act==="move-q"){ const st=steps(), cur=st[stepIndex(st)], q=state.questions.find(x=>x.id===id); if(!q||!cur)return; const li=cur.qs.indexOf(q), other=cur.qs[li+ +a.dataset.dir]; if(!other)return; const i1=state.questions.indexOf(q), i2=state.questions.indexOf(other); state.questions[i1]=other; state.questions[i2]=q; touch(); render(); }
  else if(act==="del-note")withUndo("Note removed.",()=>{ state.notes=state.notes.filter(n=>n.id!==id); });
  else if(act==="add-change"){ const el=$("#chgIn"); const t=el.value.trim(); if(!t)return; addChange(t,"manual"); el.value=""; touch(); render(); const x=$("#chgIn"); if(x)x.focus(); }
  else if(act==="del-change")withUndo("Change removed.",()=>{ state.changes=state.changes.filter(c=>c.id!==id); });
  else if(act==="close-risk")withUndo("Risk closed. It stays in the log.",()=>{ const r=state.risks.find(x=>x.id===id); if(r)r.status="Closed"; });
  else if(act==="del-risk")withUndo("Risk removed.",()=>{ state.risks=state.risks.filter(x=>x.id!==id); });
  else if(act==="add-risk"){ const el=$("#riskIn"), t=el.value.trim(); if(!t)return; addRisk({text:t,severity:$("#riskSev").value==="High"?"high":"medium"},"manual"); el.value=""; touch(); render(); }
  else if(act==="take-remote"){ if(conflict){ adopt(conflict); conflict=null; dirty=false; setStatus("Saved"); render(); } }
  else if(act==="keep-mine"){ if(conflict){ state.rev=conflict.rev||state.rev; conflict=null; touch(); render(); } }
  else if(act==="copy-owner"){ const o=a.dataset.o, st=ownerSteps(liveItems())[o]||[]; const text=(o||"No owner")+", "+(state.brief.name||"event")+"\n"+st.map(x=>"- "+x.text+(x.parent?" ("+x.parent+")":"")+(x.due?", due "+fmtDate(x.due):"")).join("\n"); const done=()=>{a.textContent="Copied"; setTimeout(()=>{a.textContent="Copy List"},1500)}; try{ navigator.clipboard.writeText(text).then(done,()=>{}); }catch(x){} }
  else if(act==="wrap")draftWrap();
  else if(act==="lessons")draftLessons();
  else if(act==="close-event")withUndo("Event closed. It is now a read-only record.",()=>{ state.closed=true; });
  else if(act==="reopen"){ state.closed=false; touch(); render(); toast("Event reopened."); }
  else if(act==="template"){ if(!downloads)return; const name=((state.brief.name||"Event").replace(/[^\w\- ]+/g,"").trim()||"Event")+" Template.json"; downloads.save({filename:name,data:JSON.stringify(makeTemplate())}).then(()=>toast("Template saved."),()=>{}); }
  else if(act==="del-file")openDeleteFile(id);
  else if(act==="fp-open")openPlan(id);
  else if(act==="file-dl")saveFile(id);
  else if(act==="fp-plan"){ const f=state.files.find(x=>x.id===id); if(f)withUndo("Moved to Floor plans.",()=>{ f.plan=true; if(!f.label)f.label=f.note||planName(f.name); if(!f.site)f.site=defaultSite(); }); }
  else if(act==="fp-clearink"){ const f=state.files.find(x=>x.id===id); if(f&&hasInk(f)){ const pages=Object.values(f.ink).filter(a=>Array.isArray(a)&&a.length).length; withUndo("Drawing cleared"+(pages>1?" from all "+pages+" pages":"")+".",()=>{ f.ink={}; }); const b=document.querySelector(`[data-act="fp-open"][data-id="${f.id}"].btn`); if(b)b.focus({preventScroll:true}); } }
  else if(act==="fp-unplan"){ const f=state.files.find(x=>x.id===id); if(f)withUndo("Moved to Files.",()=>{ f.plan=false; if(!f.note)f.note=f.label||""; }); }
  else if(act==="backup"){ if(!downloads)return; const name=((state.brief.name||"Event").replace(/[^\w\- ]+/g,"").trim()||"Event")+" Backup "+todayISO()+".json"; downloads.save({filename:name,data:JSON.stringify({app:"event-planner",savedAt:new Date().toISOString(),state:state})}).then(()=>toast("Backup saved."),()=>{}); }
  else if(act==="restore-point")openRestore(async()=>{ const sn=await db.doc("backups/"+id).get(); return sn.exists?sn.data().state:null; },"the restore point from "+fmtDate(id));
  else if(act==="del-item"){ const it=state.items.find(i=>i.id===id); if($("#dlg").open)$("#dlg").close(); withUndo("Action item deleted.",()=>{ state.items=state.items.filter(i=>i.id!==id); }); }
  else if(act==="edit-item")openItem(id);
  else if(act==="new-item")openItem();
  else if(act==="close-dlg")$("#dlg").close();
  else if(act==="new-meeting")withUndo("Follow-up call started.",()=>{ const m={id:uid(),date:todayISO(),label:"Follow-up "+state.meetings.length}; state.meetings.push(m); state.currentMeeting=m.id; state.stepKey=""; state.items.forEach(i=>{ delete i.isNew; delete i.updated; }); });
  else if(act==="add-contact"){ const c={id:uid(),name:"",org:"",role:"",site:"",reach:""}; state.contacts.push(c); touch(); render(); const el=document.getElementById("c-"+c.id+"-name"); if(el)el.focus(); }
  else if(act==="add-ros"){ const r={id:uid(),day:ROSDAYS.includes(a.dataset.day)?a.dataset.day:"Event day",dur:"",time:"",item:"",owner:"",site:"",notes:""}; state.runOfShow.push(r); touch(); render(); const el=document.getElementById("r-"+r.id+"-time"); if(el)el.focus(); }
  else if(act==="del-row"){ const list=a.dataset.list, i=+a.dataset.i; withUndo("Line removed.",()=>{ state[list].splice(i,1); }); }
  else if(act==="ros-day"){ const r=state.runOfShow[+a.dataset.i]; if(r&&ROSDAYS.includes(a.dataset.day)){ r.day=a.dataset.day; touch(); render(); toast("Moved to "+a.dataset.day+"."); } }
  else if(act==="xlsx")exportXlsx();
  else if(act==="copy"){ const el=document.getElementById(id); if(!el)return; const done=()=>{a.textContent="Copied"; setTimeout(()=>{a.textContent="Copy"},1500)}; try{ navigator.clipboard.writeText(el.value).then(done,()=>{el.select()}); }catch(x){ el.select(); } }
});
document.addEventListener("input",e=>{
  const t=e.target;
  if(t.classList&&t.classList.contains("nl")&&/[\r\n]/.test(t.value)){ const p=t.selectionStart; t.value=t.value.replace(/\s*[\r\n]+\s*/g," "); try{ t.setSelectionRange(p,p); }catch(x){} }
  if(t.dataset.brief){ state.brief[t.dataset.brief]=t.value; touch(); if(t.dataset.brief==="name")$("#evName").textContent=t.value||"New Event"; const ps=$("#pass"); if(ps)ps.innerHTML=passHTML(); }
  else if(t.dataset.q){ const q=state.questions.find(x=>x.id===t.dataset.q); if(q){ const was=ans(q); q.answer=t.value; if(!was&&t.value.trim())q.answeredIn=state.currentMeeting; if(!t.value.trim())q.answeredIn=""; pending.add(q.id); t.closest(".q").classList.toggle("answered",!!t.value.trim()); touch(); updateProgress(); } }
  else if(t.dataset.recap){ state.recap[t.dataset.recap]=t.value; touch(); }
  else if(t.dataset.risk){ const r=state.risks.find(x=>x.id===t.dataset.risk); if(r){ r[t.dataset.k]=t.value; touch(); } }
  else if(t.dataset.row){ const r=state[t.dataset.row][+t.dataset.i]; if(r){ r[t.dataset.k]=t.type==="checkbox"?t.checked:t.value; touch(); recalc(); } }
  else if(t.dataset.wrap){ state.wrap[t.dataset.wrap]=t.value; touch(); }
  else if("lessons" in t.dataset){ state.lessons=t.value; if(state.lessonsApproved){ state.lessonsApproved=false; const c=document.getElementById("lsOk"); if(c)c.checked=false; } touch(); }
  else if(t.dataset.filenote){ const f=state.files.find(x=>x.id===t.dataset.filenote); if(f){ f.note=t.value; touch(); } }
  else if(t.dataset.fp){ const f=state.files.find(x=>x.id===t.dataset.fp); if(f){ f[t.dataset.k]=t.value; touch(); document.querySelectorAll(`[data-fplabel="${f.id}"]`).forEach(b=>b.setAttribute("aria-label",planAria(f))); } }
  else if("bgtarget" in t.dataset){ state.budgetTarget=t.value; touch(); recalc(); }
  else if("feepct" in t.dataset){ let kept=0; state.quotes.forEach(q=>{ if(q.status==="Approved"&&!q.feeMode){ q.feeMode="custom"; q.iwgPct=state.feePct; kept++; } }); state.feePct=t.value; touch(); recalc(); if(kept){ render(); const el=document.getElementById("feePct"); if(el){ el.focus(); const n=el.value.length; el.setSelectionRange(n,n); } toast(plural(kept,"approved quote")+" kept at the rate it was approved with."); } } /* approved totals never move */
  else if(t.dataset.dappr){ const n=state.notes.find(x=>x.id===t.dataset.dappr); if(n){ n.approver=t.value; touch(); } }
  else if(t.dataset.dneed){ const n=state.notes.find(x=>x.id===t.dataset.dneed); if(n){ n.needBy=t.value; touch(); } }
  else if(t.id==="q"){ searchQ=t.value; render(); }
  else if("transcript" in t.dataset){ transcript=t.value; }
});
function recalc(){ const b=document.getElementById("bgSum"); if(b)b.innerHTML=budgetSum(); state.quotes.forEach(q=>{ const el=document.getElementById("bt-"+q.id); if(el)el.textContent=usd(quoteCalc(q).total); const f=document.getElementById("bf-"+q.id); if(f&&!q.feeMode)f.textContent=feeOf(q)+"% fee"; }); }
document.addEventListener("change",e=>{
  const t=e.target;
  if(t.dataset.row&&t.type==="checkbox"){ const r=state[t.dataset.row][+t.dataset.i]; if(r){ r[t.dataset.k]=t.checked; touch(); recalc(); } return; }
  if(t.dataset.rosdone!==undefined){ const r=state.runOfShow[+t.dataset.rosdone]; if(r){ r.done=t.checked; touch(); render(); } return; }
  if("lessonsok" in t.dataset){ state.lessonsApproved=t.checked; touch(); return; }
  if("daypick" in t.dataset){ dayPick=t.value; render(); return; }
  if("daysite" in t.dataset){ daySite=t.value; render(); return; }
  if(t.dataset.row==="quotes"&&t.dataset.k==="status"){ const q=state.quotes[+t.dataset.i], set=q&&q.status==="Sent for approval"&&!isoDate(q.needBy); if(set){ q.needBy=defNeed(); touch(); } render(); if(set)toast("Approval needed by "+fmtD(q.needBy)+". Change the date if it should be sooner."); return; }
  if(t.dataset.site){ const s=t.dataset.site, arr=state.brief.sites; if(t.checked&&!arr.includes(s))arr.push(s); if(!t.checked)state.brief.sites=arr.filter(x=>x!==s); touch(); render(); }
  else if(t.dataset.brief){ renderHeader(); }
  else if(t.dataset.q){ answerEdited(t); }
  else if(t.dataset.kind){ const n=state.notes.find(x=>x.id===t.dataset.kind); if(n){n.kind=t.value; touch();} }
  else if(t.dataset.sub){ const [iid,sid]=t.dataset.sub.split(":"), i=state.items.find(x=>x.id===iid), z=i&&subs(i).find(x=>x.id===sid); if(z){ z.done=t.checked; syncStatus(i); touch(); render(); } }
  else if(t.dataset.status){ const i=state.items.find(x=>x.id===t.dataset.status); if(i){i.status=t.value; touch(); render();} }
  else if(t.dataset.filt){ filt[t.dataset.filt]=t.value; render(); }
  else if(t.dataset.risk&&t.tagName==="SELECT"){ render(); }
  else if(t.id==="tplFile"){ const f=t.files&&t.files[0]; if(f){ const rd=new FileReader(); rd.onload=()=>{ let d=null; try{ d=JSON.parse(String(rd.result)); }catch(e){} loadTemplate(d); }; rd.readAsText(f); } t.value=""; }
  else if(t.id==="fileUp"){ const f=t.files&&t.files[0]; if(f&&assets)attachFile(f); t.value=""; }
  else if(t.id==="fpUp"){ const fs=[...(t.files||[])]; t.value=""; if(assets)(async()=>{ for(const f of fs)await attachPlan(f); })(); }
  else if(t.id==="bkFile"){ const f=t.files&&t.files[0]; if(f){ const rd=new FileReader(); rd.onload=()=>{ let d=null; try{ d=JSON.parse(String(rd.result)); }catch(e){} openRestore(async()=>d&&(d.state||d),"the file "+f.name); }; rd.readAsText(f); } t.value=""; }
  else if(t.dataset.done){ const i=state.items.find(x=>x.id===t.dataset.done); if(i){ i.status=t.checked?"Done":"Not Started"; touch(); render(); } }
  else if("meetsel" in t.dataset){ state.currentMeeting=t.value; state.stepKey=""; touch(); render(); }
});
document.addEventListener("focusin",e=>{ const t=e.target; if(t&&t.dataset&&t.dataset.q){ const q=state.questions.find(x=>x.id===t.dataset.q); if(q)orig.set(q.id,{answer:q.answer||"",answeredIn:q.answeredIn||""}); } });
document.addEventListener("toggle",e=>{ if(e.target&&e.target.id==="oldQ")oldOpen=e.target.open; },true);
function answerEdited(t){ /* an answer from an earlier call was changed on this call: keep the old one and log the change */
  const q=state.questions.find(x=>x.id===t.dataset.q), o=q&&orig.get(q.id); if(!q||!o)return; orig.delete(q.id);
  const was=o.answer.trim(), now=(q.answer||"").trim();
  if(!was||was===now||!o.answeredIn||o.answeredIn===state.currentMeeting)return;
  (q.history=q.history||[]).push({answer:o.answer,meetingId:o.answeredIn,date:todayISO()});
  q.answeredIn=now?state.currentMeeting:"";
  addChange(`Answer updated for "${q.text.length>90?q.text.slice(0,90)+"...":q.text}" Now: ${now||"(cleared)"} Was: ${was}`,"answer");
  touch(); toast("Change logged. The earlier answer is kept.");
}
document.addEventListener("keydown",e=>{
  if(e.key==="Enter"&&e.target.classList&&e.target.classList.contains("nl")){ e.preventDefault(); return; }
  if(e.key==="Enter"&&e.target.id==="chgIn"){ e.preventDefault(); const b=document.querySelector('[data-act="add-change"]'); if(b)b.click(); }
  if(e.key==="Enter"&&!e.shiftKey&&e.target.id==="noteIn"){ e.preventDefault(); addNote(); }
  if(e.key==="Enter"&&e.target.id==="newQ"){ e.preventDefault(); addQ(); }
  if(e.key==="Enter"&&e.target.id==="issIn"){ e.preventDefault(); const b=document.querySelector('[data-act="add-issue"]'); if(b)b.click(); }
  if(e.key==="Enter"&&e.target.id==="decIn"){ e.preventDefault(); const b=document.querySelector('[data-act="add-decision"]'); if(b)b.click(); }
});
let dragId=null;
document.addEventListener("dragstart",e=>{ const c=e.target.closest&&e.target.closest("[data-drag]"); if(c){ dragId=c.dataset.drag; try{e.dataTransfer.setData("text/plain",dragId); e.dataTransfer.effectAllowed="move";}catch(x){} } });
document.addEventListener("dragover",e=>{ const c=e.target.closest&&e.target.closest("[data-col]"); if(c&&dragId){ e.preventDefault(); c.classList.add("over"); } });
document.addEventListener("dragleave",e=>{ const c=e.target.closest&&e.target.closest("[data-col]"); if(c&&!c.contains(e.relatedTarget))c.classList.remove("over"); });
document.addEventListener("drop",e=>{ const c=e.target.closest&&e.target.closest("[data-col]"); if(c&&dragId){ e.preventDefault(); const i=state.items.find(x=>x.id===dragId); if(i){ const v=c.dataset.col; if(state.groupBy==="status"){ if(i.status!==v){ i.status=v; touch(); } } else { const w=v===NOCAT?"":v; if(i.workstream!==w){ i.workstream=w; touch(); } } } dragId=null; render(); } });
document.addEventListener("dragend",()=>{ dragId=null; document.querySelectorAll(".col.over").forEach(c=>c.classList.remove("over")); });
window.addEventListener("beforeunload",()=>{ if(dirty)flush(); });
boot();

/* change log: edits to the facts everyone planned around are logged on their own, so the log and the fields never disagree */
const TRACKED={date:["Event date",v=>fmtDate(v)],time:["Event time"],headcount:["Expected headcount"],type:["Event type"]};
function logField(key,label,from,to){ from=String(from||"").trim(); to=String(to||"").trim(); if(!from||from===to)return;
  const ex=state.changes.find(c=>c.source==="field"&&c.key===key&&c.meetingId===state.currentMeeting), orig=ex?ex.from:from;
  if(ex&&orig===to){ state.changes=state.changes.filter(c=>c!==ex); }
  else{ const text=`${label} changed from ${orig} to ${to||"blank"}.`; if(ex){ ex.text=text; ex.date=todayISO(); } else state.changes.push({id:uid(),text,meetingId:state.currentMeeting,date:todayISO(),source:"field",key,from:orig}); }
  touch(); }
const trackOf=t=>{ if(!t||!t.dataset)return null; const d=t.dataset;
  if(d.brief&&TRACKED[d.brief]){ const [l,f]=TRACKED[d.brief]; return {key:"brief."+d.brief,label:l,fmt:f||(v=>v),old:()=>state.brief[d.brief]}; }
  if("bgtarget" in d)return {key:"budget",label:"Event budget",fmt:v=>v&&num(v)?usd0(num(v)):v,old:()=>state.budgetTarget};
  if("feepct" in d)return {key:"fee",label:"Service fee",fmt:v=>v?v+"%":v,old:()=>state.feePct};
  if(d.row==="quotes"&&(d.k==="amount"||d.k==="status")){ const q=state.quotes[+d.i]; if(!q)return null; const nm=(q.vendor||"Vendor")+" quote"+(q.desc?" ("+q.desc+")":"");
    return d.k==="amount"?{key:"q."+q.id+".amount",label:nm+" price",fmt:v=>v&&num(v)?usd(num(v)):v,old:()=>q.amount}:{key:"q."+q.id+".status",label:nm+" status",fmt:v=>v,old:()=>q.status}; }
  return null; };
document.addEventListener("input",e=>{ const t=e.target, k=trackOf(t); if(k&&t.dataset.was===undefined)t.dataset.was=String(k.old()||""); },true); /* runs before the field is saved, so it still sees the old value */
document.addEventListener("change",e=>{ const t=e.target;
  if(t&&t.dataset&&t.dataset.site){ const before=state.brief.sites.join(", "); setTimeout(()=>logField("brief.sites","Sites",before,state.brief.sites.join(", ")),0); return; }
  const k=trackOf(t); if(!k||t.dataset.was===undefined)return; const was=t.dataset.was; delete t.dataset.was; logField(k.key,k.label,k.fmt(was),k.fmt(t.value)); },true);
/* owner check: names that match a contact take the contact's spelling; a new name offers to add the contact */
const OWNER_LISTS=["rkPeople","peopleList","bgPeople","ownList"];
function checkOwner(t){ if(!t||t.tagName!=="INPUT"||!OWNER_LISTS.includes(t.getAttribute("list"))||t.dataset.k==="vendor")return;
  const names=ownersOf(t.value); if(!names.length||!state.contacts.some(c=>c.name))return;
  const key=x=>x.toLowerCase().replace(/\s+/g," ").trim(), byKey={}; state.contacts.forEach(c=>{ if(c.name)byKey[key(c.name)]=c.name; });
  let v=t.value; const unknown=[]; names.forEach(n=>{ const c=byKey[key(n)]; if(c){ if(c!==n)v=v.replace(n,c); } else unknown.push(n); });
  if(v!==t.value){ t.value=v; t.dispatchEvent(new Event("input",{bubbles:true})); }
  if(unknown.length)toast((unknown.length>1?unknown.join(" and ")+" are":unknown[0]+" is")+" not in Contacts yet.",()=>{ unknown.forEach(n=>state.contacts.push({id:uid(),name:n,org:"",role:"",site:"",reach:""})); touch(); render(); toast("Added to Contacts: "+unknown.join(", ")+"."); },"Add to Contacts"); }
document.addEventListener("change",e=>checkOwner(e.target),true);
/* row "More" menus open in the top layer so table scroll areas and glass cards never clip them */
function placeMenu(d){ const p=d.querySelector(".menu-pop"); if(!p)return; if(p.showPopover&&!p.matches(":popover-open")){ try{ p.showPopover(); }catch(e){} } const r=d.querySelector("summary").getBoundingClientRect(); p.style.left="0px"; p.style.top="0px"; const w=p.offsetWidth, h=p.offsetHeight; let x=Math.min(r.right-w,innerWidth-w-12), y=r.bottom+6; if(x<12)x=12; if(y+h>innerHeight-12)y=Math.max(12,r.top-h-6); p.style.left=x+"px"; p.style.top=y+"px"; }
function closeMenus(except){ document.querySelectorAll("details.rmenu[open]").forEach(d=>{ if(d!==except)d.open=false; }); }
document.addEventListener("toggle",e=>{ const d=e.target; if(!(d instanceof HTMLDetailsElement)||!d.classList.contains("rmenu"))return; const p=d.querySelector(".menu-pop");
  if(d.open){ closeMenus(d); placeMenu(d); const f=p&&p.querySelector("button,input"); if(f)f.focus({preventScroll:true}); } else if(p&&p.hidePopover&&p.matches(":popover-open")){ try{ p.hidePopover(); }catch(e){} } },true);
document.addEventListener("click",e=>{ document.querySelectorAll("details.rmenu[open]").forEach(d=>{ if(!d.contains(e.target))d.open=false; }); });
document.addEventListener("keydown",e=>{ if(e.key!=="Escape")return; const d=document.querySelector("details.rmenu[open]"); if(d){ d.open=false; const s=d.querySelector("summary"); if(s)s.focus(); e.stopPropagation(); } },true);
const followMenus=()=>document.querySelectorAll("details.rmenu[open]").forEach(d=>{ const r=d.querySelector("summary").getBoundingClientRect(); if(r.bottom<0||r.top>innerHeight)d.open=false; else placeMenu(d); }); /* an open menu stays with its row while the page scrolls */
addEventListener("scroll",followMenus,true); addEventListener("resize",followMenus);
document.addEventListener("toggle",e=>{ if(e.target&&e.target.dataset&&e.target.dataset.fold){ e.target.open?folds.add(e.target.dataset.fold):folds.delete(e.target.dataset.fold); } if(e.target&&e.target.id==="bkCard")bkOpen=e.target.open; },true);

/* v6.9: risk text boxes grow to show all their text where the browser cannot size them itself */
if(!(window.CSS&&CSS.supports&&CSS.supports("field-sizing","content"))){ const fit=()=>document.querySelectorAll("textarea.rkta").forEach(t=>{ t.style.height="auto"; t.style.height=(t.scrollHeight+2)+"px"; }); new MutationObserver(fit).observe(document.body,{childList:true,subtree:true}); document.addEventListener("input",e=>{ if(e.target&&e.target.classList&&e.target.classList.contains("rkta"))fit(); }); }
