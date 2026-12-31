# Changelog

## [Unreleased]

## [0.3.24] - 2026-12-30

- Added: Shift+click on a link to a note shows that note in the right panel, beside the one you are reading (Ctrl+Shift+click in the editor, ⌘+Shift+click on Mac). A link to a heading or a block shows just that part. The note follows its file, Shift+click on its links leads on in the same panel, and a button opens it in a tab.
- Added: In the preview, a block other notes point to shows how many times they do. Clicking the number lists them in the References panel.
- Fixed: Text typed just before you go to another tab or close the window is no longer lost. A tab you leave is saved at once, and the window closes after everything is saved, including snippets, changes made in a query view and a replacement in the whole vault. If something cannot be saved, or takes too long, Doku asks before closing without it.
- Fixed: "Close without saving" leaves the file as it was. Before, Doku could save the text while it waited for your answer.
- Fixed: A property being edited when another tab comes to the front goes to its own note. Before, it was lost or could end in the other note.
- Fixed: Escape in a property gives back the value it had. Before, it saved what you had typed.
- Fixed: Uninstall Preparation saves the open notes first, then deletes settings, automatic saves and logs. Before, some of them came back while Doku was closing.
- Fixed: A note that embeds a block with `{{embed ((id))}}` is now listed among the references of the block's note, and linked to it in the graph.
- Fixed: In split view, the mouse wheel over the preview scrolled it twice, so the text jumped ahead of the editor. It now scrolls once. Wide tables and other boxes with their own scrollbar scroll by themselves again.
- Fixed: Renaming a note that links to itself no longer sends the caret back to the first line.
- Fixed: Closing Doku within a few seconds of opening it no longer makes the next start think it had crashed. Before, that start could come up in safe mode, with the plain text editor.
- Fixed: Undo stays in its own note. Before, after you went to a note with the same text, it could bring back what you had typed in the other one.
- Fixed: A note opened for the first time starts at its top. Before, it could open at the height where the note before it had been left.
- Fixed: Typing with the cursor out of sight brings it back into view. Before, the words went in while the editor stayed where it was.
- Fixed: The mouse wheel scrolls the editor at its full speed. Before, each turn was cut short.
- Fixed: In outline mode, the blocks written `collapsed:: true` are closed when their note opens, and a block you opened stays open when you come back to it. Before, a written block could stay open or the same lines of the next note could close instead, and after a preview or a rename a block could close around the caret, so that what you typed went into its title.
- Fixed: In PDFs and in the website export, a formula on its own lines right after a quote or a list that ends with a formula is no longer printed inside it.
- Fixed: The typographic PDF no longer waits forever for a formula LaTeX cannot finish: after ten minutes, or more for a very long text, the formulas are printed as written and the export goes on.
- Fixed: In a tab whose file is missing, choosing a file that is already open with unsaved text goes to its tab. Before, that text was replaced by the file.
- Fixed: Two files chosen from the recent ones in quick succession both open. Before, the first tab could stay loading.
- Fixed: Going to a note by typing its name at once opens it. Before, if you pressed Enter before the list of notes was ready, Doku offered to create a note that was already there.
- Fixed: While a large vault is being indexed, links wait for the result. Before, a link to a note not read yet stayed marked as missing until you edited the text, and clicking it offered to create a note that was already there.
- Fixed: While the vault is being indexed, an empty list says so instead of saying that there is nothing: tags, cards, references, calendar, journal, agenda, graph, queries, templates and the notes to add to a canvas. The last two also say when they cannot be read.
- Fixed: Renaming a note, or replacing words in the whole vault, waits until the vault is fully indexed. Before, doing it while a large vault was being indexed left out the notes not read yet, and their links to the renamed note stayed broken.
- Fixed: Embedded notes and canvases, references and suggested titles are read again as soon as the vault is fully indexed. Before, an embed opened too early kept saying that its note was missing.
- Fixed: Opening today's journal right after the vault opens finds the one already there also when its name is written as in Logseq. Before, a second journal for the same day could appear.
- Fixed: Turning a mention into a link and starting a review ask you to try again when the vault is still being indexed, and scripts start once it is fully indexed. Before, the link could become ambiguous, a review could end early and a script could skip notes.
- Fixed: The review dates of flashcards are no longer set aside and put back each time a vault opens.
- Changed: Exporting a note, a book or the vault while Doku is still indexing asks you to try again in a moment. Before, links and embeds could be missing from the exported file without a word.
- Fixed: When the folder of the vault cannot be read, for example because its disk was removed, Doku says so and keeps the list of the notes. Before, the vault looked empty and the search found nothing.
- Changed: The Linux packages follow the current rules of Debian, Ubuntu, Fedora and Red Hat. Every system library Doku needs is declared, so a minimal system installs it with the package; before, on some systems Doku could not start for a missing `libgbm`. Software centers show a full card of the app, in six languages.
- Changed: The AppImage starts without FUSE 2, which recent distributions no longer install.
- Changed: In a narrow window the open tab keeps its name in view: quick actions, outline and PDF export move into the More menu. The guide keeps its list of sections beside the text.
- Changed: In a narrow window, the side panel closes when a note or a page opens from it. Before, it stayed over what you had just opened.
- Fixed: In the first setup, choosing a font no longer moves the page. The list and the preview keep their height with every font, and nothing runs off the side of the smallest window.
- Fixed: In split view and in exported PDFs, a table column gets the room its heading needs. A heading is broken in the middle of a word only when the table has no room for it.
- Fixed: With many tabs open, the arrow that scrolls them no longer stays hidden after a tab changes its width.
- Fixed: The toolbar of a canvas no longer shows through the journal, the graph and the other pages opened over it.
- Fixed: The file list of the vault panel is taller. Before, with every section open it could shrink to three rows.
- Fixed: Small controls, such as the task boxes and the numbers beside the blocks, are easier to click.
- Fixed: In the preferences, groups of choices no longer show the browser's own frame, and names of languages are no longer split over two lines.
- Fixed: In French, three texts about snippets and templates speak to you as the rest of the app does.
- Fixed: AI assistants can use the AppImage on Ubuntu 24.04 and later. Before, Doku did not start for them there. If you connected an assistant from the AppImage, copy the text from Preferences → AI assistants again.
- Fixed: The text to copy into an AI assistant names Doku also when another app that runs from an AppImage has opened it. Before, it could name that app.
- Fixed: An assistant's request whose text holds one of two rare line separators, as in text pasted from a web page, is no longer lost.
- Fixed: Updating the rpm keeps the `doku` command. Before, an update could remove it. Removing the rpm no longer leaves its empty folders behind.
- Fixed: In dialogs, the outline that shows where the keyboard is was cut on the left and at the top, for example on the first item of Preferences. It is now whole.
- Fixed: In a window up to 900 pixels wide, Split view showed only the preview. The text and the preview now have half of the height each.
- Fixed: In a low window, a long menu went past the bottom edge, so its last commands could not be clicked. It now scrolls.
- Fixed: In a narrow window, a long German title no longer makes the list of the guide's sections scroll sideways.
- Fixed: On Linux, once Doku had ticked a task in a note, or another program had saved the note through a temporary copy, later changes to that note no longer reached search, tags, tasks and links until the vault was opened again.
- Fixed: A canvas, a PDF, a picture or a folder that another program adds or removes appears in the list of files at once, and an open canvas changed elsewhere shows the new version. Before, only notes did.
- Fixed: The table of a query that fits no longer shows a sideways scrollbar.
- Fixed: In Spanish and Portuguese the calendar wrote “Dezembro De 2026”; only the first letter is a capital now.
- Fixed: In Journal, the preview of an empty day says that the note is empty. Before, it said there were no daily notes.
- Changed: French, Spanish and Portuguese use one word for the vault everywhere (coffre, bóveda, cofre), French and Portuguese one word for tags, Portuguese keeps to its European form, and the counts use the singular for one, also after an import or an export.
- Fixed: Some German, French, Spanish and Portuguese texts in Preferences had lost their accents, and the diagram example in the guide was in Italian in every language.
- Changed: The session log no longer holds the titles of your notes, nor the names and folders of your files. The end of this log goes into the problem report you can send from the About window. A file now appears as a short code.
- Changed: A colour picked for links is adjusted until it reads as well as the text around it (4.5:1). Before, it was adjusted only when it could hardly be seen.

## [0.3.23] - 2026-12-29

- Added: Formulas in the preview, in split view and on flashcards: `$E = mc^2$` in a line and `$$ … $$` on its own, the syntax GitHub and Obsidian use, or in a code block marked `math`. They are drawn by KaTeX, bundled with the app, with no network. A dollar in a price stays text, and a formula with a mistake shows its source in place of the formula.
- Changed: The front of a flashcard keeps its hard line breaks (a backslash at the end of a line), so a question can list its possible answers one under the other.
- Added: Formula and Formula block commands in the quick actions bar and in the `/` menu, beside the ones for tables, quotes and code.
- Added: Formulas are drawn in PDFs and in the website export too. In the typographic PDF, a formula that cannot be drawn is printed as you wrote it and no longer stops the export.
- Added: AI assistants (Preferences → AI assistants). An assistant on your computer that supports MCP, such as Claude Code, Claude Desktop, Codex or Gemini CLI, can search and read the notes of a vault, run queries, list tasks and tags and, if you allow it, create notes, add text, set properties and complete tasks. Every vault is off until you turn it on, reading and writing are separate choices, and the text a note had before their changes is kept in the history. Doku opens no port and sends nothing by itself; what an assistant reads goes to the company that runs it. The configuration to copy and a tutorial are in the app.
- Added: Content colors: you can pick the colours of the table header, of table text and of formulas. A colour too close to its background is made darker or lighter until it can be read.
- Changed: The Preview now looks like the preview of the Split view, in the light and dark themes, and so does the web/print PDF.
- Fixed: Table text, formulas and footnotes were hard to read in the Preview, above all in the dark theme. Tables and formulas now use the strongest text colour.
- Fixed: A document that does not start with a title can be exported to PDF. Before, the export failed with an error.
- Fixed: A note with several authors in its front matter can be exported to the typographic PDF. Before, the export failed with an error.
- Fixed: Canceling the dialog of Save As or of a PDF export is no longer shown as an error, and closing a tab whose text could not be saved asks first.
- Fixed: Opening again a file that is already open with unsaved text goes to its tab. Before, the unsaved text was replaced by the file.
- Fixed: Saves of the same note now follow one another. A tab closed while its note is being saved stays closed, unless the save fails: then it comes back with its text. Also, the tab you moved to stays in front.
- Fixed: A colour picked for quotes now applies to everything inside them, such as headings, lists, tables and formulas.
- Fixed: A note that changes outside the editor, because of another program, a sync or an assistant, is updated in its open tab, and the caret stays where it was. If you were writing in it, your text and the other changes are joined; where both changed the same lines, your text stays, the other version is kept in the history and a notice says so. Before, saving could overwrite the other changes.

## [0.3.22] - 2026-12-22


- Fixed: PDF export on Linux no longer fails on distributions whose system C library (glibc) differs from the one the package was built with. Before, both PDF profiles could fail to start there. The packages still need nothing installed beside them: they now use the system's own glibc, version 2.35 or newer (Ubuntu 22.04, Debian 12, Fedora 36 and later). On an older system the export dialog says so.
- Fixed: In the typographic PDF made by the Linux packages, a hyphen between digits or capital letters, as in a date like 2026-11-15, stays a hyphen when you copy the text or search for it. Before, it turned into an invisible soft hyphen.
- Fixed: In the New file and New folder dialogs, a name typed and confirmed right after the dialog opens is no longer ignored or cleared, even when you create several entries in a row.
- Fixed: Vaults with many open tasks use less memory: the index no longer keeps a whole copy of every note that has open tasks (about a quarter less with 10,000 notes).
- Fixed: In the command palette, a command typed and confirmed with Enter right away runs at once. Before, the palette could stay open and do nothing, mostly when recent commands were listed above.
- Fixed: In the template picker, Enter right after typing takes the first template the filter shows. Before, it could take the template at the position chosen with the arrows before typing.
- Fixed: In the PDF viewer, a new highlight no longer shows twice, on the page and in the list of highlights.
- Fixed: The session log always records the app quitting. Before, the last entries could be lost when the app closed quickly.
- Fixed: A file that takes a moment to open no longer takes you back to it when you have gone to another tab or file meanwhile: it opens in a tab beside it. Before, what you typed next could land in that file instead of the one you chose, as when you opened today's daily note and went straight to another note.

## [0.3.21] - 2026-12-20

- Changed: Doku starts like a desktop app: a small window with rounded corners, the Doku logo and a line in your language shows while the app loads, and the main window appears only once it is ready to use, instead of a full-size window with a loading screen. If something goes wrong while starting, the main window shows at once with the error.
- Fixed: The caret no longer jumps back to the first line of a note. Coming back to a tab, switching between Write, Split and Preview, or a note that gets a new text keeps the caret, the selection and the scroll where they were.
- Fixed: Enter at the end of a word no longer picks a word from a list of suggestions instead of starting a new line: the editor no longer offers the words of the note while you write. The menus that open after `[[`, `((`, `/` and `<` stay.
- Fixed: New file and New folder did nothing, in the vault panel and in the folder panel of a document opened without a vault. They now ask for the name in a dialog, then create the folder, or the note and open it; a name that cannot be used is explained in the dialog, and a note that is created but cannot be opened is reported.
- Added: Guide: every feature section starts with a step-by-step tutorial, in all six languages: vault and links, search and palette, properties and tags, outline, journal and tasks, queries, templates, graph, flashcards, canvas, PDF, history and trash, automations, import and export.
- Added: Guide: the Quick start lists the features that are off and turns one on with a click (or from Preferences → Preview features); its section opens at once, with its tutorial.

## [0.3.20] - 2026-12-19

- Added: Pictures embedded with ![[picture.png]] show in the preview, found anywhere in the vault by their name or path, as in Obsidian. ![[picture.png|A caption]] sets the text read aloud, ![[picture.png|300]] or ![[picture.png|300x200]] sets the size. A picture the vault does not have stays a link, and clicking it says so instead of creating a note.
- Fixed: The PDF of a single note left out its pictures: those written relative to the note's folder and those embedded with ![[picture.png]]. Both profiles now print what the preview shows. A picture a profile cannot print, a missing file or an SVG in the typographic profile, leaves its description in the PDF instead of stopping the export.
- Added: Guide: the Queries and views section runs its examples on your vault, so you see the table of your open tasks and the Logseq-style list beside the code to copy. Without an open vault it says why the examples stay as written.
- Added: Guide: examples to copy for outlines, daily notes, queries, templates, flashcards, properties and PDFs, in all six languages.
- Added: Guide: the Shortcuts section lists, in a table of its own, every command that has a keyboard shortcut, with the words of the command palette.
- Changed: The vault panel draws only the rows in view, so folders with thousands of notes open and scroll at once; the keyboard still moves through the whole tree and screen readers still hear each item's level and position.
- Changed: Notes with several query blocks open faster: queries read each note of the vault once and share what they read, and only notes that changed are read again. Moving to another note runs its queries at once.
- Changed: Large graphs (thousands of notes) appear in steps without freezing the window, and are marked as busy for screen readers while they load.
- Changed: Embedded notes far down a long note are drawn when they scroll into view.
- Fixed: Query tables are named by their title for screen readers.
- Fixed: In the command palette and the template picker, the secondary text of the selected row was hard to read.

## [0.3.19] - 2026-12-19

- Added: Import notes… in the command palette brings a vault or graph from Obsidian, Logseq or Notion (a Markdown & CSV export, as a .zip or unpacked) into a new folder, then opens it as your vault. The source is only read, never changed.
- Added: Before anything is written, the import shows what it found: notes, attachments, daily notes and databases, and what it will change or leave out, with the reasons.
- Added: Obsidian: links, embeds, properties, daily notes and bookmarks come across. Logseq: pages, journals with their date format, properties and block ids; advanced queries are kept as code. Notion: page names lose their ids, links are rewritten, and every database becomes a folder of notes with a table of its rows.
- Added: Export a book… prints several notes as one PDF: chosen by hand, from a folder, from a query or from the links of a contents note, in the order you set (drag, or Alt+arrow keys). The book has a title page, a table of contents with page numbers, each chapter on a new page, links between chapters that jump inside the PDF and, if you want, an index of tags.
- Added: Export the vault… writes a copy of every note as a website or as Markdown files into a new or empty folder. The vault itself does not change.
- Added: The website opens from the folder, with no server and no internet: one page per note with its tags and the notes that link to it, an index of all notes, search, light and dark themes, and diagrams, charts and canvases drawn as pictures. Pictures, videos and sounds that live on the web become links, so opening the site never contacts the network.
- Added: The Markdown export writes the links between notes in one style, as wiki links or as plain relative links that any editor follows.
- Fixed: Embedding a picture with ![[picture.png]] printed a missing-note notice in PDFs instead of the picture.
- Changed: Import and export are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Import and export", shown when import and export are on.

## [0.3.18] - 2026-12-19

- Added: Local automations. A script is a .js file in the .doku/scripts folder of a vault: it can add commands to the command palette, react when a note is saved, when a daily note is created or when the vault opens, read and write the notes of the vault, run queries, fill templates, show a message or ask for a line of text.
- Added: Scripts run in a sandbox built into Doku, with no access to the network, to other files or to your computer: only the small doku API described in the Guide. Nothing is downloaded or installed; sharing a script means copying its file.
- Added: No script runs until you allow it on this computer, from Manage scripts… in the command palette. The window shows what each script does (its first comment), whether it runs, its commands and its last error, and lists the notes scripts wrote recently.
- Added: When the text of an allowed script changes, it stops running until you allow the new version. A vault you open for the first time runs no scripts.
- Added: A script asks before it creates or changes a note, naming the note it will really write, unless you choose "Without asking" for it. Every write is logged, and with the note history on Doku keeps a version of the note before and after.
- Added: Once you cancel a script's question or refuse a write, it cannot ask again until its next run, and turning a script off ends the question it is waiting on.
- Added: A script that runs longer than 2 seconds or uses too much memory is stopped and says why, and a stopped script can be started again from the scripts window; errors in a script never block the app. Up to 16 scripts of a vault run at once.
- Changed: Messages shown over the editor are announced by screen readers.
- Changed: Local automations are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Automations" with the API and three examples, shown when automations are on.

## [0.3.17] - 2026-12-19

- Added: Note history. Each time a note changes on disk (when you save, when it saves on its own, or when another app edits it) Doku keeps the new text in the vault, in .doku/versions. Open History from the ⋯ menu of a note or from the command palette.
- Added: Pick a version to see it side by side with the note as it is now: changed lines and the words that changed are marked, unchanged stretches fold away, and a summary counts the lines that changed.
- Added: Restore a version, after a confirmation: what the note said just before stays in the history, so a restore can always be undone. Open as a new note saves an old version beside the note instead.
- Added: Doku keeps one version a minute for the last ten minutes, one every ten minutes for the last hour, one an hour for the last day and then one a day, up to 100 per note and 30 days. history.keep and history.days in .doku/config.json change those limits.
- Added: Trash. Delete in the vault panel (Cmd+Backspace on macOS), or Move to trash in the ⋯ menu, moves a note or a folder to the trash inside the vault, and closes its tabs. The Trash section of the vault panel restores an item to where it was (beside it, under a new name, when that place is taken) or deletes it for good, with its history.
- Added: When the vault is in a Git repository and Git is installed, the history also lists the commits that touched the note, even from before it was renamed, and shows the note as it was in each one. Git is never required, never reaches the network from Doku, and is used only for a repository whose data is all its own and whose settings are ordinary ones; any other repository is left alone.
- Added: A vault whose .doku/config.json sets git.autoCommitMinutes can have Doku commit it at that interval, once you allow it on this computer from the history. These commits skip the repository's hooks, never include .doku, and wait when you already have changes staged. They happen only in a plain repository whose .git folder is in the vault's folder and that holds no other repository inside it.
- Fixed: Reopening a note that another app had rewritten could show the text Doku had saved before instead of the file on disk.
- Fixed: Renaming or moving a note asks you to save first when an open tab it would update could not be saved, instead of writing over that tab's changes.
- Changed: The vault panel scrolls as a whole when its sections don't fit, and the Files section keeps a usable height.
- Changed: Note history and trash are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "History and trash", shown when the history is on.

## [0.3.16] - 2026-12-19

- Added: PDF viewer. Click a PDF in the vault panel, or follow a link to it, and it opens over the editor: pages drawn as you scroll, text you can select and copy, zoom, fit to width and a page box to jump to any page. PDFs up to 200 MB open.
- Added: Search inside a PDF (Ctrl+F) counts the matches across all pages and steps through them; the side panel shows the PDF's outline.
- Added: Highlights. Select text and choose Highlight (or press H), draw an area around a figure or a table, or find text and highlight the match from the keyboard; pick one of five colors.
- Added: Highlights are saved as a note next to the PDF (Paper.annotations.md): one line per highlight, with a link back to its page, so they show up in search, backlinks and the graph like any other note. Write your own thoughts under a highlight's line; removing the line from that note removes the highlight.
- Added: Removing a highlight from the viewer keeps a copy of the note in the vault history first, and the lines you wrote under it stay in the note.
- Added: Link to a page of a PDF with [[Paper.pdf#page=12]]: the viewer opens at that page. Such links read "Paper.pdf › Page 12" in the preview and in backlinks; a link to a PDF that is not in the vault says so instead of offering to create a note.
- Added: Invert colors makes a light PDF comfortable to read in a dark theme.
- Changed: Escape in a full-screen view first closes an open menu or color picker, and only then the view.
- Changed: The PDF viewer is on for everyone; it can be turned off in Preferences → Preview features.
- Added: Guide: new section "PDF", shown when the PDF viewer is on.

## [0.3.15] - 2026-12-18

- Added: Canvas. A canvas is a board where you lay out cards, notes, web pages and groups and join them with arrows. Create one with New canvas in the vault panel or from the command palette; it is saved as a .canvas file in the JSON Canvas format, so Obsidian opens it too.
- Added: On a canvas, double-click (or press N) to add a card written in Markdown, drag a note from the vault panel or pick one from the toolbar to show it, add a web page, and drag from the dot on the side of a card to another card to join them. Double-click a card, a group or an arrow to write in it; drop an arrow on an empty spot to start a new card there.
- Added: Move, resize, group, align and color cards; select several with a drag or with Shift; undo and redo every change. Zoom with Ctrl and the wheel, pan by dragging with Space or the middle button, and fit the whole board with 0.
- Added: Canvases work from the keyboard: Tab moves between cards and then the arrows that join them, the arrow keys move the selected cards and Shift with the arrow keys resizes one, C joins the two selected cards, Enter edits or opens and Delete removes.
- Added: A note that is shown or linked on a canvas lists the canvas among its backlinks, and renaming or moving the note updates the canvas. A canvas is renamed like a note, and the notes that show it follow.
- Added: ![[Board.canvas]] in a note shows the canvas as a picture, in the preview and in PDF exports.
- Added: Save a canvas as a PNG or SVG image.
- Added: A canvas file that cannot be read is kept aside as a .bak copy before anything is written over it.
- Changed: Canvases are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Canvas", shown when canvases are on.

## [0.3.14] - 2026-12-18

- Added: Flashcards. Add #card to a list item and it becomes a card: its text is the question, the items under it are the answer. Write {{cloze words}} to hide those words until the answer is shown.
- Added: Review flashcards, full screen: one card at a time, Space shows the answer, then answer Forgot, Hard, Good or Easy (keys 1 to 4). Each button shows in how many days the card comes back, and the session ends with a summary.
- Added: Spaced repetition with the SM-2 method. Progress is kept in .doku/cards.json in the vault, never in your notes; a card only gets a block id (^id) the first time you review it, so it keeps its progress when the note is moved or renamed.
- Added: Cards, a new section of the vault panel: cards due today, new cards and all of them, also for each tag, with a button to review them.
- Added: {{cards query}} in a note shows how many of the cards the query finds are due, with a button to review only those.
- Added: PDF exports print cards as ordinary blocks, with the hidden words in place.
- Changed: Flashcards are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Flashcards", shown when flashcards are on.

## [0.3.13] - 2026-12-18

- Added: Graph. Open Graph in the vault panel, or from the command palette, to see every note of the vault as a dot and every link between two notes as a line. A dot grows with the notes that link to it and takes the color of its folder or of its first tag; point at it to see how many notes link to it and from it, click it to open the note.
- Added: Graph filters: keep one folder or one tag, hide notes without links or daily notes, and show tags as nodes joined to their notes. Color by folder or by tag. The choices stay while the app is open.
- Added: Find in the graph: type to highlight the matching notes, press Enter to open the first one. The graph moves with the arrow keys, zooms with plus and minus, and fits the view with 0.
- Added: Save the graph as a PNG or an SVG image.
- Added: Local graph, a new tab of the right panel: the notes within one, two or three links of the note you are reading, with a button to open the full graph.
- Changed: The vault panel keeps its Journal, Views and Tags sections readable in short windows; only the file list shrinks and scrolls.
- Changed: The graph is on for everyone; it can be turned off in Preferences → Preview features.
- Added: Guide: new section "Graph", shown when the graph is on.

## [0.3.12] - 2026-12-18

- Added: Templates. Any note in the vault's `templates` (or `Templates`) folder is a template. Type `/template` in a note, or choose Insert template in the command palette, to pick one with a live preview; it goes where the caret is, in place of any selected text, after the note's own front matter, and its properties join that front matter (the note's values win). One undo takes it out.
- Added: Template variables, filled in when a template is used: `{{title}}`, `{{date}}` and `{{time}}` with an optional format such as `{{date:dddd D MMMM}}` (month and day names in the app's language), `{{today}}`, `{{yesterday}}` and `{{tomorrow}}` as links to those days, `{{vault}}`, `{{folder}}`, `{{selection}}`, `{{prop:key}}` for a property of the note, `{{uuid}}`, and `{{cursor}}` for where the caret lands. Logseq's `<% today %>`, `<% time %>` and `<% current page %>` work too.
- Added: New note from template, in the command palette: give the note a name, pick a template, and the note is created filled in and opened.
- Added: A template for daily notes and one for each folder, set in the vault's `.doku/config.json` under `templates` (`journal` and `byFolder`). A new daily note, or a new note in that folder, starts from it with its variables filled in.
- Added: Snippets, in Preferences → Snippets: short pieces of text with a name, an optional keyboard shortcut and the same variables as templates. Run one with its shortcut or from the command palette; Preferences warns when a shortcut is already taken, and keeps the editing keys (copy, paste, undo, word moves…) for the editor.
- Changed: The daily note template now fills in its variables instead of being copied as it is (when templates are turned off it is still copied as it is).
- Changed: Templates and snippets are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Templates and snippets", shown when templates are on.

## [0.3.11] - 2026-12-18

- Added: Queries. In a vault note, `{{query …}}` lists the blocks or notes that match, with the filters Logseq uses: `and`, `or`, `not`, `[[Page]]`, `#tag`, text in quotes, `page`, `namespace`, `task`, `priority`, `property`, `page-property`, `page-tags`, `all-page-tags`, `between`, `sort-by` and `sample`. The results appear in the preview in place of the query, under the note they come from, with the path of parent blocks.
- Added: `doku-query` blocks. A fenced block in YAML chooses what to find (`from: notes`, `blocks`, `tasks` or `cards`), the conditions (`where:` with `=`, `!=`, `<`, `<=`, `>`, `>=`, `contains`, `startswith`, `exists`, `between` and `in`, and dates such as `today`, `+7d` or `start-of-month`), the order, the grouping, the columns and the view.
- Added: Table view. Click a column title to sort by it, drag its edge to resize it, and switch to compact rows. Editing a cell, by double click or with Enter, writes that property into the note of the row, as text, number, date, checkbox or list; the arrow keys move between cells. Long results stay smooth: only the rows on screen are drawn.
- Added: Kanban view. One column for each value of the grouped property, plus one for notes without it, each with its count. Dragging a card to another column, or Alt+← and Alt+→ on it, changes that property in its note.
- Added: Calendar view, by month or by week. Notes and tasks sit on their date; dragging an item to another day, or Alt with the arrow keys, writes the new date, and a click on a day opens its daily note.
- Added: Gallery view. Cards with the first image of each note, its title and a few properties.
- Added: Mistakes in a query are explained in the preview, with the line and column of the note where they are.
- Added: Saved views. Open as note, in the header of a query, saves it as a note of its own in the `Views` folder. A note made of one query is listed under Views in the vault panel.
- Added: PDF exports print every query as its result: a table for table, kanban and gallery views, a list for list and calendar views.
- Changed: Logseq advanced queries (`#+BEGIN_QUERY`) are not run: the preview shows them as code with a note on how to rewrite them.
- Changed: Queries are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Queries and views", shown when queries are on.

## [0.3.10] - 2026-12-17

- Added: Daily notes. In a vault, Ctrl+Shift+D (⌘⇧D on Mac), or Today in the vault panel, opens today's note in the `journals` folder and creates it when it does not exist yet, from `templates/Journal.md` if the vault has one. The file name follows `"journal": { "format": "yyyy-MM-dd" }` in the vault's `.doku/config.json`; notes named the Logseq way (`yyyy_MM_dd`) are recognised too.
- Added: Journal view. The daily notes one under the other, newest first, read as previews: tasks can be ticked in place, a click on a day's title opens its note, and older days load as you scroll.
- Added: Calendar. The right panel has a Calendar tab with the month: a dot marks days with a daily note and another days with tasks due, red when they are overdue. A click opens that day's note, and the tasks due on the selected day are listed below. The arrow keys, Page Up and Page Down move through days and months.
- Added: Tasks. A block that starts with TODO, DOING, LATER, NOW, WAITING, DONE or CANCELED, or a `- [ ]` checkbox, is a task. Ctrl+Enter (⌘↩ on Mac) cycles the task under the caret: TODO, DOING, DONE, then no marker; with `"tasks": { "workflow": "now" }` in `.doku/config.json` it goes LATER, NOW, DONE. In the editor markers, priorities and dates get a quiet colour.
- Added: In the preview, tasks have a checkbox that marks them done or open again in the file, and priorities (`[#A]`, `[#B]`, `[#C]`) and `SCHEDULED:` / `DEADLINE:` dates are shown as labels, with how far away the date is; a past date of an open task is shown in red with a warning icon.
- Added: Typing `/scheduled` or `/deadline` opens a calendar under the caret; picking a day writes the date under the block, in the format Logseq uses, and Remove the date takes it away.
- Added: Agenda. Every open task of the vault in five groups: overdue, today, the next 7 days, later and without a date, each sorted by date and priority, optionally grouped by note, tag or priority. A click on a task opens its note at that line; the checkbox marks it done in its file. When that note has unsaved changes Doku opens it instead of writing over them.
- Added: Today's daily note ends with "Deadlines and scheduled": the open tasks of other notes that are due by today, shown under the note and never written into it.
- Fixed: A note that starts with a list item followed by an empty item no longer gets the first item as its tab title.
- Fixed: Text typed while a note is being saved automatically is no longer lost, and the caret no longer jumps to the start of the line.
- Changed: Journal and tasks are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Journal, tasks and agenda", shown when journal and tasks are on.

## [0.3.9] - 2026-12-17

- Added: Outline mode. A vault note can be edited as a tree of blocks, as in Logseq: each list item is a block, and the items indented under it are its children. The file stays a plain Markdown list. Notes in the `journals` folder open as outlines; `doku-mode: outline` in the front matter, or `"defaultMode": "outline"` in the vault's `.doku/config.json`, does the same for other notes. The list button in the toolbar switches mode for the session without changing the file.
- Added: In outline mode, Enter starts a new block, Tab and Shift+Tab indent and outdent a block with its children, Alt+↑/↓ move it among its siblings, and Ctrl+↑/↓ (⌘ on Mac) fold and unfold it. Escape selects the whole block and the arrow keys move the selection. Every change can be undone with Ctrl+Z.
- Added: Each block has a bullet: click it to zoom into the block, with a path above the editor to go back, or drag it to move the block with its children. Blocks that Logseq saved as `collapsed:: true` open folded.
- Added: Copy block reference, in the command palette, gives the block under the caret an id and copies its `((id))` reference. In outline mode, text outside the list stays as written, and a notice offers to convert it into blocks.
- Added: Insert menus. In a vault note, typing `/` at the start of a line or after a space lists tasks (TODO, DOING, LATER, NOW, DONE), the date of today, tomorrow or yesterday, the current time, scheduled and deadline dates, links and embeds, tables, queries, flashcards and every block of the formatting bar, filtered as you type. `<` at the start of a line inserts quotes, code blocks and callouts. The menus also work in document mode and stay closed inside code.
- Added: Block references and embeds in the preview. `((id))` shows the text of the block it points to. `{{embed ((id))}}` and `![[Note#^id]]` show a block with its children, `![[Note]]` and `![[Note#Heading]]` a whole note or a section, framed and headed by the note they come from; a click on the header opens that note. An embed that would contain itself is shown only once.
- Added: Callouts. In the preview of a vault note, quotes that start with `[!NOTE]`, `[!TIP]`, `[!IMPORTANT]`, `[!WARNING]` or `[!CAUTION]`, optionally followed by a title, are drawn as coloured boxes with an icon.
- Added: In PDF exports of a vault note, embeds are printed in full as quotes headed by their note, block references become the block's text with a footnote naming the note, and callouts are printed as quotes headed by their title.
- Fixed: The text shown after a block reference in the editor no longer includes the list marker and the block id.
- Fixed: The rows of the editor's suggestion menus, such as the one that opens after `[[`, are no longer underlined like links.
- Fixed: In windows narrower than 640 pixels the toolbar buttons are slightly narrower, so the More menu always stays inside the window.
- Changed: The outliner is on for everyone; it can be turned off in Preferences → Preview features.
- Added: Guide: new section "Outline and blocks" with the outline shortcuts, shown when the outliner is on.

## [0.3.8] - 2026-12-17

- Added: Properties pane. In a vault, the right panel has a Properties tab that shows the front matter of the open note as rows of names and values, each with an editor for its type: text, number, checkbox, date, date and time, list, link and list of links. Names and values already used in the vault are suggested as you type.
- Added: Editing a property rewrites only that line: the order of the other properties, comments, quotes and list style stay as you wrote them. Add property creates the front matter when the note has none, the bin removes a property, and Ctrl+Z undoes any change from the editor.
- Added: Block properties. With the caret in a block, the pane shows its `key:: value` lines, as Logseq writes them, and lets you edit them. In the preview they appear as a compact row under the block, and `id::` lines are hidden.
- Added: Optional property types for a vault in `.doku/config.json`, under "properties": a type for each name and, if you want, a list of allowed values. A value that does not fit gets a warning icon that says why; mistakes in the file itself are shown in the pane.
- Added: Tags. `#tag` in the text and `tags:` in the front matter are the same tag, and `#area/sub` is a child of `#area`. The vault panel has a Tags section with the tree of tags and how many notes carry each one; searching `tag:area` also finds its children.
- Added: Tag page. Clicking a tag, in the tree, in the preview or in the Properties pane, opens a page over the editor with every note and block that carries it, the tagged words highlighted. Parent and child tags are one click away, a block opens its note at that line, and Escape goes back to the editor. No file is created.
- Added: Namespaces. For a note inside folders, the pane shows the folders above it, linked when a note with the same name exists, and the notes in the folder named after the note.
- Changed: In the preview of a vault note, the front matter is shown as a card of names and values instead of raw text, and tags appear as chips.
- Added: The "Notes with warnings" count in the vault card opens a list of the notes whose front matter Doku cannot read, with the line; a click opens the note there.
- Changed: Properties and tags are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Properties, tags and namespaces", shown when properties are on.

## [0.3.7] - 2026-12-16

- Added: Command palette. Ctrl+K (⌘K on Mac), or the magnifier in the toolbar, lists every action of Doku by name with its shortcut: saving, exporting, views, panels, Markdown formatting, vault actions, Guide and Preferences. A few letters are enough, even scattered, and the commands you used last come first.
- Added: Quick switcher. Ctrl+O jumps to any note of the vault by title or alias; when no note has that name, the last row creates it.
- Added: Full-text search of the vault with Ctrl+Shift+F: words in any order, "exact phrases" in quotes, `-word` to leave notes out, and the operators `tag:`, `path:`, `prop:key=value`, `task:todo`/`task:done` and `has:link`/`has:image`/…, each of which can be negated. Results show the matching lines with the words highlighted, and Enter opens the note at that line. With an empty field the list of operators appears and a click inserts one.
- Added: Replace across the vault with Ctrl+Shift+H: a preview shows, note by note, the lines before and after; you can leave out single notes, and nothing is written before you confirm. Only whole words are replaced; front matter and links are left untouched (to rename a note, use Rename or move…, which updates its links); a copy of every changed note is kept in `.doku/history` first.
- Added: The palette is driven entirely from the keyboard: arrows and Page Up/Down move through the rows, Tab switches between Commands, Notes and Search, Escape closes it and returns the focus where it was. The shortcuts of each tab also work while the palette is open.
- Changed: Search and the command palette are on for everyone; they can be turned off in Preferences → Preview features.
- Changed: The Guide opens over the whole window, with a centred reading column and a larger text size, and it fades out smoothly when closed (no animation when the system asks for reduced motion). In narrow windows the section list sits above the text.
- Added: Guide: new section "Search and command palette" with every shortcut of the palette, shown when search is on.

## [0.3.6] - 2026-12-07

- Added: Links between vault notes. Type `[[` and Doku suggests titles and aliases; `[[Note#` suggests the headings of that note, and `((` and `[[Note#^` suggest blocks that have an id. Doku recognises `[[Note]]`, `[[Note|text]]`, `[[Note#Heading]]`, `[[folder/Note]]`, `![[Note]]`, `((id))` and ordinary Markdown links to `.md` files. When two notes have the same name, the closer one wins; when they are equally close, Doku says so and asks you to write the folder too.
- Added: Links show what they point to: in the preview and in the editor, a link to an existing note is underlined, and a link to a note that does not exist is dashed and lighter. A click in the preview (Ctrl+click or ⌘+click in the editor) opens the note; for a missing note Doku asks whether to create it and where. Hovering over a link shows the start of the linked note.
- Added: References pane in the Inspector: which notes link to the open one, with the line that holds the link, and which mention it without a link; Link turns a mention into a link after you confirm. The list can be filtered, and it also follows changes made outside Doku.
- Added: Rename or move a note from the File menu, or by dragging it onto a folder. Doku first lists the notes to update with the number of links in each, then updates every link, keeping the visible text, headings and style. Before writing, it saves a copy of every file in `.doku/history`. Open tabs follow the file.
- Added: In PDFs of vault notes, links between notes (`[[Note]]`, `![[Note]]`, `[text](note.md)`) read as in the preview, with the visible text and no address, instead of the raw syntax; in the Web/print PDF they are styled as links.
- Changed: In the preview, the hover preview, the References pane and PDFs, a block id written at the end of a line (`text ^id`) is no longer shown: it stays in the file as an anchor for links.
- Added: The vault card shows how many notes have invalid front matter ("Notes with warnings"), only when there are any.
- Changed: Links and backlinks are on for everyone; they can be turned off in Preferences → Preview features.
- Added: Guide: new section "Vault, links and references", shown when the vault is on. It explains what a vault is for and, step by step, how to open one, link notes with `[[`, follow links, create a missing note, use the References pane, rename or move notes without breaking links, and cite a block with `^id`, with a sample note to copy. Ctrl/Cmd+click on a link is listed among the shortcuts.
- Fixed: The Guide said there were 24 font families: there are 42.

## [0.3.5] - 2026-12-07

- Added: Monthly invitation to support Doku. The first time Doku opens in a new month, once the workspace is ready, a short letter appears: Doku is free, open source, with no ads and no tracking, and lives on donations from the people who use it. Each amount says what it pays for: €5 an evening of fixes, €10 (suggested) a new feature sooner, €25 a month of upkeep on three systems, €50 a stretch of funded development, or another amount. PayPal opens in the browser with the amount already set. The letter can always be closed with Later or Esc and does not come back until the next month; after the first launch it only appears from the following month. There is no option to turn it off.
- Fixed: In dialogs, the button marked as the default really gets the focus when the dialog opens, even when there are other fields above it.

## [0.3.4] - 2026-12-07

- Fixed: The Web/print PDF now matches the page preview: the same spacing between headings, paragraphs, lists, quotes, tables, code and horizontal rules; the same list bullets, task checkboxes aligned in the indent, the same italic as the preview, and the same colour for inline code (which in the preview no longer changes with the theme).
- Changed: The Typographic PDF is set like a book: justified text with hyphenation in the app's language, optical margin alignment, indented paragraphs without blank lines between them, no lone lines at the top or bottom of a page, classic black headings that never stay alone at the bottom of a page, running heads (the document title on the left page, the current section on the right) and page numbers in the outer margin, quotes indented in a smaller size without boxes, tables with three rules and no backgrounds, code between two thin rules, links in the text colour, and a three-asterisk separator. No accent colour.
- Changed: True italics. 37 of the 42 bundled families now use their own drawn italic (instead of slanted upright letters) in the app, in the preview and in both PDFs, with bold italic too. Ubuntu, Atkinson Hyperlegible and OpenDyslexic also have true bold: before, bold text in these three fonts did not show in the Typographic PDF. Fira Code, Inconsolata, Lexend, Manrope and Outfit have no italic and stay slanted.
- Changed: The app package no longer includes the TeX Live documentation (about 650 MB that are not needed to run).
- Changed: The bundled LaTeX runtime includes hyphenation patterns for Italian, Spanish, French, German and Portuguese, and every package is checked for them.

## [0.3.3] - 2026-12-07

- Changed: Cleaner header. Only the panels, Export, the save status and a More menu stay visible; More holds Save, Save as, Guide, Preferences and About, each with its shortcut (F1 opens the Guide, Ctrl+, or ⌘, opens Preferences). The Markdown bar has moved above the editor as a toolbar with compact icons, tooltips that show the shortcut, and arrow-key navigation; Insert table opens a small form for rows and columns.
- Changed: The side panels are full-height columns with collapsible sections (their state is remembered): on the left the folder or vault with its counts and the index status, on the right an Inspector with the document details and recent documents.
- Changed: In narrow windows (under 1100 px) the panels open as drawers over the editor, which keeps its full width; they close with Esc, a click on the background or the same button, and the focus returns where it was. The layout saved for wide windows does not change.
- Changed: Preferences are organised in sections (General, Appearance, Files, Vault, Preview features, Advanced) with an index on the left, and fonts are grouped by type. Uninstall Preparation is shown as a danger button and asks for confirmation in an in-app dialog; closing an unsaved document also uses this dialog instead of the system one.
- Changed: Choosing a font on first launch: a compact list split into Sans serif, Serif, Monospace and Accessibility, with each name written in its own font, and one large preview of the chosen font.
- Changed: Code and monospaced tables stay monospaced even with a proportional font: if the chosen font is not monospaced, code uses JetBrains Mono (bundled), in the app and in both PDF profiles.
- Changed: Every bundled font is now scaled to match Inter by its x-height, measured from the font files themselves; before, only 14 of the 42 families were.
- Changed: Custom theme: next to every colour that Doku corrects for readability, "Adjusted for readability" appears with the contrast reached, and the preview in the dialog shows exactly the colours the app will apply.
- Fixed: With many tabs, the tab strip changed width when a scroll arrow appeared or disappeared; now the arrows keep their place until all the tabs fit.
- Changed: Menus, popovers, tooltips, toolbars, switches, progress bars, confirmation dialogs, side columns and list rows now share one set of controls that work from the keyboard and are announced correctly by screen readers.

## [0.3.2] - 2026-12-06

- Changed: New "paper and ink" look, quieter and more like a desktop application. The header no longer has boxed groups: icons are separated by thin dividers. Tabs have no container, and the dot appears only when the document has changes. Panels and cards have no gradients, glows or blur: flat backgrounds and thin rules. Blue only marks a state (selection, focus, main action, link); hover is a neutral grey. Metric labels are in normal case instead of all capitals. Shadows are reduced to three consistent levels.
- Changed: Editor: headings and Markdown markers use the palette's blue (no longer the default pure blue), the cursor is easier to see, and there is no box around the current line and no marks in the right-hand ruler.
- Changed: More compact dialogs (smaller margins and title, a rule above the buttons) with a short fade-in, turned off when the system asks for less motion; the File menu and the colour picker appear the same way. The File menu is compact, and its preview of recent documents shows no Markdown symbols. The About window has a single main action (supporting Doku with a donation).
- Changed: Dates and numbers follow the app's language instead of the system's; in Preferences, languages are shown by name; texts updated in all six languages.
- Fixed: Scrollbars showed the system arrows instead of the app's style; text was indented by 40 px in the About and Export windows; borders in dialogs were almost invisible in the dark theme; some shadows were not drawn; the focus outline on fields and menus was a thick band; in a narrow window the editor shrank to a few pixels, and now it stays usable while the rest scrolls.

## [0.3.1] - 2026-12-06

- Added: Vaults and a local index. File → Open vault… opens any folder as a vault, with no conversion. Close vault and recent vaults (up to 8) are in the File menu and in the "No vault open" card. The left panel has a vault card: name, counts of notes, tags and open tasks, the index status with a progress bar and screen-reader announcements, clear errors with Try again and Remove from recents, and a collapsible Files section with the file explorer. The last vault can reopen at startup (Preferences → Vault). Translated into six languages. The vault is turned on once for everyone; after that you decide in Preferences → Preview features.
- Added: Doku reads the structure of Markdown notes itself: typed front matter, nested blocks, `key:: value` properties, `^id` and `id::` block ids, wiki, Markdown, block and embed links, tags, tasks (including `IN-PROGRESS`) and `#card` flashcards. Reading a note and writing it back gives the same file, byte for byte.
- Added: The vault index runs in a separate background process: full-text search that ignores accents and handles Chinese, Japanese and Korean text, plus indexes of titles and aliases, tags, properties, links and block ids. Its cache lives in `<vault>/.doku/index/`, is written safely so it is never left half-written, and is checked against each file's modification time, size and content. Changes made outside Doku are picked up: a note created from outside appears within a second. Every path the app asks the index to handle stays inside the vault.
- Changed: Index speed, measured on notes of 20 KB: 1,000 notes are indexed from scratch in 758 ms and reopened in 42 ms; 10,000 notes are indexed in 8.2 s and reopened in 656 ms, with a search taking 7.3 ms and 121 MB of memory in use.
- Fixed: Closing tabs: closing the active tab activated the last one in the strip instead of its neighbour, and a document that had just been closed could come back on its own. Now the neighbour on the right becomes active (or the one on the left if it was the last), closing a tab in the background does not change the active tab, and the focus moves to the new active tab; a middle click closes a tab.
- Fixed: Switching between tabs marked the document as modified: the "unsaved changes" confirmation appeared on closing, and autosave rewrote the file with no changes. Now only a real edit marks a document as modified.
- Changed: Accessibility. All text reaches WCAG AA contrast (4.5:1) in the light and dark themes: secondary text and hints are easier to read, links are underlined, and the primary button, the skip link and the donation invitation have readable text on the accent colour. The focus ring is solid and clearly visible, fields have a visible outline, and errors use a single red. The custom theme corrects hard-to-read colours on its own (only the lightness changes, the hue stays). The system "High contrast" setting and Windows forced colours are supported. In PDFs, links use the same darker blue as the preview.
- Changed: Keyboard and screen-reader access: the file tree can be walked with the arrow keys, Home and End; panel dividers announce their width; panel buttons say whether the panel is open; single choices (view, theme, PDF profile) are announced as groups of options; the page language follows the app's language; the zoom controls and the colour reset button are at least 24 px wide at every zoom level; the floating preview controls stay readable when idle.
- Fixed: Uninstall Preparation deleted the whole `Documents/Doku` folder, including a vault open inside it: now recent vaults are kept.
- Fixed: Windows and macOS packages: the bundled LaTeX runtime now installs reliably and contains only the 67 LaTeX packages the PDF export actually uses, instead of whole collections; with the full collections, the Windows portable zip took 13 minutes to extract. A package whose LaTeX runtime misses any of them is rejected.
- Changed: New automated checks for vaults, closing tabs, the Windows portable package and the LaTeX package list; nothing changes in how Doku looks or works.

## [0.3.0] - 2026-10-28

- Changed: Internal groundwork for upcoming features, with new automated checks for PDF export and the tab strip; nothing changes in how Doku looks or works.
- Added: Preferences → Preview features, a section with accessible switches to turn new features on or off, translated into six languages. It stays hidden until a feature is released, all features start off, and with all of them off Doku is identical to 0.2.0. Settings saved by 0.2.0 are completed with the new switches when they are read.
- Fixed: Typographic PDF: body text came out almost white after a quote, and the section heading was covered by the quote's box; accented words in tables were cut in the middle of a character ("Priorit��"). Now quotes are cards with a background and an accent bar that can break across pages; code has a warm background that no longer covers the heading before it; pages are no longer stretched vertically to fill them (as in the preview: the stretching pushed quotes and tables above headings); headings are ragged-right, and the spacing of headings, code and tables follows the body text. The body uses the preview's secondary colour and headings its primary colour, with 1.65 line spacing, links in the preview's blue, drawn task-list checkboxes, full-width horizontal rules, and inline code that is highlighted and can wrap.
- Fixed: Tables in PDFs and in the preview: column widths now come from one shared method, used by the preview and by both PDF profiles. Every column gets at least the width of its longest word, and the rest goes to the columns that need it; when the minimums do not fit, the table switches to a dense mode (less padding, prose columns squeezed first), and only then can words break. As a result no table runs off the page, no word is broken in tables that fit, and column proportions are the same in Split, Preview, the Typographic PDF and the Web/print PDF. Headers are bold on a shaded row in all three.
- Changed: The Markdown preview was rebuilt with the same GFM dialect that Pandoc uses for PDFs, bundled into the app with nothing loaded at runtime: nested lists and numbering are correct (before, sub-lists broke the list), task lists have checkboxes, and footnotes, strikethrough, autolinks and column alignment work; raw HTML is disabled everywhere. Mermaid, Markmap and chart blocks stay live.
- Changed: Web/print PDF (WeasyPrint): code has no syntax colours, as in the preview (before, it had stray blank lines and colours), task-list checkboxes are drawn instead of form controls, footnotes have no double rule, bold text keeps the text colour, single images are centred, and column widths follow the same rules as the Typographic PDF.
- Fixed: Open-document tabs: with more than five tabs the header grew wider than the window and pushed the actions on the right off screen. Now the tab bar has a fixed width, like a browser's: tabs shrink to a minimum width and beyond that scroll inside the strip (arrows, mouse wheel, keyboard) with the scrollbar hidden, so the header height does not change. The active tab always stays in view, also after the session is restored and after the window is resized. Reduced motion settings are respected.

## [0.2.0] - 2026-09-17

- Added: 18 more open-source font families (SIL OFL, variable fonts, one file per family), bundled in the app and in PDF export: Noto Sans, Montserrat, Raleway, Rubik, Karla, Public Sans, Outfit, DM Sans, Figtree (sans serif); Noto Serif, Literata, Bitter, Alegreya, Vollkorn, Newsreader, Cormorant Garamond (serif); Red Hat Mono (monospace); Atkinson Hyperlegible Next (accessibility). The catalogue now has 42 families, with descriptions translated into six languages.
- Changed: The built-in Guide was expanded and redesigned with nine sections: quick start; a tour of the interface; Markdown basics (defined before but never shown); diagrams and charts, with live Mermaid, Markmap and chart examples; PDF export; typography, theme and zoom; workspace and data; shortcuts as a table of keys; and the manual, with a table of contents that stays in view. Navigation with icons and an accent bar, search with a result count, columns that scroll on their own, and a wider dialog. Everything is translated into six languages.
- Fixed: Dialogs (Guide, Export, Preferences, About): the scrollbar sat outside the card and looked detached from it; now the header and footer stay fixed and only the content scrolls, with the bar inside the rounded surface. Thin, themed scrollbars across the app.
- Fixed: The Web/print PDF (WeasyPrint) is now the twin of the preview: the same type scale (2.2/1.55/1.25/1.1 em), spacing, tables with an outer border and row lines, code, quotes, links and paper and ink colours, on A4 sheets with mirrored binding margins and page numbers. Preview and Split use the same units, so the proportions are identical.
- Changed: The Typographic PDF (LuaLaTeX) was redone: a new page design with the preview's heading scale, optical margin alignment, running headers and the paper palette; code wraps on a background (without highlighting, as in the preview); wide tables get adaptive column widths and break points inside cells; long words and URLs break; bold and italic come from the bundled variable fonts; and quotes have an accent bar.
- Added: Mermaid diagrams, Markmap maps and charts are drawn off screen by the app at export time, captured (as 2× PNG or as SVG) and placed as images in both PDF profiles instead of their source code.
- Fixed: Preview and Split now show tables and every Markdown block (headings, paragraphs, lists, quotes, code, rules, images) the same way: the page's typography and layout rules (tables that fit the column and wrap inside cells instead of being cut off behind horizontal scrolling, wrapping code, margins) apply in both modes. Page mode only adds the A4 sheet and the paper and ink colours; in Split the colours follow the light or dark theme.
- Added: Ten new open-source fonts (SIL OFL), bundled in the app and in PDF export: Source Sans 3, Work Sans, Nunito, Manrope (sans serif); EB Garamond, Crimson Pro, Playfair Display (serif); Source Code Pro, Inconsolata (monospace); Lexend (accessibility). The catalogue grows from 14 to 24 families, all bundled with the app (no system fonts and no downloads).
- Changed: The font descriptions in the catalogue (recommended use, sample sentence) are now translated into every language; the setup wizard and Preferences show them in the app's language.
- Changed: Donation button: "Support me with a donation" (translated), with a gift icon.
- Changed: About tab: the subtitle "Editorial studio…" was replaced by the tagline "Your Second Mind", translated into all six languages. The "Project" card in the right sidebar is now minimal: only its label and the Words and Characters tiles, with no title or placeholder text.
- Changed: Sidebars redesigned. Left: the title is the name of the current folder, compact New file and New folder actions with icons, a flat tree with chevrons for folders, indent guides, the active row marked with an accent bar, and a card that fills the full height and scrolls inside. Right: no duplicated headings (icon and title), recent files in a compact list with icons and truncated names, session details as label and value rows without dates wrapping, and the save status with an icon. Resize handles are more discreet at rest and clear on hover.
- Changed: Donation in the About tab: a dedicated "Support Doku" card with a short text, a primary "Buy me a coffee" button with a gradient and a cup icon, and a note about PayPal, translated into all languages. The secondary "Donations" button in the footer was removed.
- Changed: Every icon in the interface (toolbar, view modes, quick actions, File menu, file explorer, zoom bar, save status) now comes from Bootstrap Icons 1.13.1. The icons are built into the app: no font, stylesheet or online resource is loaded at runtime, and nothing is added to the .deb, .rpm, .AppImage, .exe, .zip or .dmg packages. Save (floppy disk), Save as (copy) and Export (PDF file) now have distinct icons.
- Fixed: Windows downloads. The previous portable build was a self-extracting file that unpacked the whole PDF runtime (TeX Live and Python, several GB) into `%TEMP%` at every launch, with no feedback: the app seemed never to start. Now there are two downloads: `doku_v<version>-setup.exe`, a per-user installer that extracts once and offers uninstall and the `.md` file association, and `doku_v<version>-portable.zip` (extract it and run `Doku.exe`; it starts at once). Portable mode is detected when there is no `Uninstall Doku.exe` next to the program: data stays in `AppUser` next to the exe, and if that folder is not writable the user profile is used. The `PORTABLE_EXECUTABLE_DIR` environment variable is still supported.
- Fixed: Keyboard scrolling in the full-page preview: the arrow keys, Page Up/Page Down, Home/End and Space always move the document, whatever has the focus (at startup, after changing mode from the toolbar, after a click on the page, in immersive mode). The preview area can now take the focus and gets it when you enter the preview, so the arrows no longer change the view mode; the zoom slider and field and the view tabs keep their own keys. The left and right arrows scroll the page only when it is wider than the panel.
- Fixed: The RPM package now uses gzip compression: the previous setting needed about 8 GB of RAM to build the package and could make the build fail. A check prevents going back to it.
- Fixed: The RPM package can no longer pick up requirements on system packages from the runtimes bundled inside it: the configuration is checked before packaging, and the requirements of every finished RPM are checked too.
- Fixed: macOS package: libraries needed by universal binaries are now detected correctly.
- Fixed: The Windows and macOS packages keep Pandoc's data folder even when Pandoc's default data is built into its program; the packaging tools used to delete this empty folder, which the runtime check needs.
- Fixed: macOS package: bundled libraries are copied with write permission and named after where they come from, so dynamic libraries with the same name from Homebrew and from Python/Pillow no longer overwrite each other.
- Changed: Many new automated checks for PDF export, Preview and Split, the font catalogue, the sidebars and the About dialog, icons, keyboard scrolling and the Windows packages; nothing changes in how Doku looks or works.

## [0.1.7] - 2026-09-08

- Fixed: Font lookup with Fontconfig 2.13 on Ubuntu 22.04: Doku's font setup now points to its bundled fonts even after the app is moved, and the package checks make sure fonts are found before a PDF export.
- Changed: Fixes to the automatic build and test setup for the desktop packages, which now also build on every change to the main branch; on Ubuntu 22.04 the builds no longer ask for a system library that does not exist there, and the bundled WeasyPrint 66 shrinks embedded fonts with the bundled FontTools instead. Nothing changes in how Doku looks or works.

## [0.1.6] - 2026-09-08

- Added: New Doku app icon, made from a 1080×1080 source, in every format: PNG, ICO for Windows (16 to 256 px), ICNS for macOS with all its sizes, and Linux icons from 16 to 1080 px. The About dialog shows the new icon.
- Changed: The preview follows the app's light or dark theme automatically: a dark page in dark mode, a light page in light mode. The "Invert colors" button stays as a manual override until the next theme change.
- Fixed: The Windows portable package now bundles everything the Web/print PDF export needs (a complete Python with its standard library, the WeasyPrint packages and the Pango and GObject libraries), so it no longer depends on a Python installed on the system.
- Fixed: The Linux packages now include the libraries that are loaded while the app runs, the dependencies of the Python extensions, Pandoc's data, the TeX trees and the fonts; TeX links that pointed to files on the host system were removed.
- Fixed: The runtime in the macOS package is now complete: its libraries are collected, linked with relative paths, and the programs that were changed are signed again.
- Fixed: On Windows, the bundled Python's paths and the links to the bundled fonts are correct; portable mode keeps its data in `AppUser` and no longer imports the computer's settings automatically.
- Changed: Every package is checked before and after it is built: an incomplete runtime or a failed PDF export stops the build. On Linux, PDF export is also tested with no access to the host system or the network, and on the final unpacked DEB.
- Fixed: The program loader bundled in the DEB package has the right permissions.
- Changed: The desktop builds and their tests were reworked and now produce AppImage, DEB, RPM, EXE and DMG packages, checked on Linux, Windows and macOS; nothing changes in how Doku looks or works.

## [0.1.5] - 2026-08-30

- Added: A DEB package that follows Debian's packaging rules, automatic checks of every desktop package, and a versioned release process that a crash cannot leave half done.
- Added: PDF export works offline: the Linux, Windows and macOS packages include everything it needs, and each package is checked for it.
- Changed: Doku's tagline is now "Your Second Mind".
- Changed: Sturdier PDF export, with embedded fonts, an A4 layout ready for binding, and checks that nothing is cut off at the page edges.

## [0.1.4] - 2026-08-01

- Added: A professional A4 style sheet for the Web/print PDF export (WeasyPrint): mirrored binding margins (26 mm inside, 16 mm outside), page numbers, control of orphans and widows, and blocks that are never split across pages (headings, table rows, figures).
- Added: "Invert colors" button in the preview's zoom bar: a dark page with light text, tables, code blocks and quotes included, without touching images, the document, custom colours or the exported PDF.
- Changed: New automated checks for the exported PDF and for the preview's colour inversion; nothing changes in how Doku looks or works.
- Fixed: Wide tables are no longer cut off: the columns fit the text width and the header repeats on every page.
- Fixed: Code is no longer cut off: long lines wrap even with syntax highlighting (Pandoc's rules kept lines from wrapping and added a hanging indent that ran off the page).
- Fixed: URLs, very long words and inline code no longer run past the right margin.
- Fixed: Images are scaled down to the usable page width instead of being cut off.

## [0.1.1] - 2026-05-05

- Added: A local crash reporter that logs where crash dumps are saved.
- Added: Automatic safe mode after repeated crashes during startup.
- Added: All the tabs of a session are saved, including the active one, and reopened at startup.
- Added: Reorder tabs by drag and drop.
- Added: Tab shortcuts `Ctrl/Cmd+Tab`, `Ctrl/Cmd+Shift+Tab`, `Ctrl/Cmd+1..9` and `Ctrl/Cmd+W`.
- Added: Browser-style horizontal scrolling of the tabs, which brings the active tab into view automatically.
- Added: Fonts are loaded again after the app has been idle or comes back to the foreground, and the editor redraws its layout.
- Changed: Internal change to how the editor runs in the background; nothing changes in how it looks or works.
- Changed: The editor's theme colours, transparency included, are converted to a format it accepts.
- Changed: The selection colour in dark mode is a softer, less aggressive light blue.
- Changed: Switching from Split or Preview to Write resets the preview, redraws the editor and puts the focus back in it.
- Fixed: Autosave snapshots are written in one safe step and can be recovered from the temporary `.tmp` file.
- Fixed: Recent files that no longer exist stay open as tabs with an error instead of closing silently or opening a draft.
- Fixed: Better protection against losing the session's tabs during a crash or restart.
- Fixed: Workarounds on Linux for crashes at startup with problematic graphics stacks.

## [0.1.0-rc.1] - 2026-04-22

- Added: The workspace opens right after the setup wizard, with no separate launcher.
- Added: About dialog with donations and bug reporting.
- Added: Guide Center, with local search, sections to read, snippets to copy and the built-in Markdown manual.
- Added: Custom theme, with its own dialog, kept between sessions.
- Added: System fonts for the editor and the preview.
- Added: Guided prompt to make Doku the default app for `.md` files.
- Added: PDF export with the LuaLaTeX profile.
- Added: PDF export with the Weasy profile; its runtime is not yet fully bundled on every platform.
- Changed: The local profile moved to `Documents/Doku`, carried over gently from the previous location.
- Changed: A cleaner workspace, both in its initial layout and in how saving works.
- Changed: The `write` / `preview` / `split` mode is remembered.
- Changed: The `File` menu is easier to read, sits correctly above other content and works better from the keyboard.
- Changed: The built-in Guide has an index you can browse, also from the keyboard.
- Changed: The main dialogs handle focus more consistently.
- Fixed: Reopening a recent document that no longer exists falls back cleanly to a new local draft.
- Fixed: `Cmd/Ctrl+S` and `Cmd/Ctrl+Shift+S` behave consistently.
- Fixed: The `File` menu is no longer hidden under the workspace.
- Fixed: The focus returns more reliably when the main dialogs close.
- Fixed: Split view: the Markdown editor and the preview share the same height, with their own scrollbars, and the preview follows the editor's scrolling.
- Fixed: Scroll sync in Split view is more robust, also when using the mouse wheel or trackpad directly over the editor.
- Changed: Packaging groundwork: on Linux a DEB package can be built and checked locally, while the installers for other systems are built and checked mainly by the automated builds.

## Format

This changelog uses a simple structure aimed at the project's release candidates, not a complete, settled semver history.
