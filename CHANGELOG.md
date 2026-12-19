# Changelog

## [Unreleased]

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

- Added: Link tra le note del vault. Si scrive `[[` e Doku propone titoli e alias; `[[Nota#` propone i titoli della nota, `((` e `[[Nota#^` i blocchi con un id. Sono riconosciuti `[[Nota]]`, `[[Nota|testo]]`, `[[Nota#Titolo]]`, `[[cartella/Nota]]`, `![[Nota]]`, `((id))` e i normali link Markdown verso file `.md`. Se due note hanno lo stesso nome vince la più vicina; a pari distanza Doku lo segnala e chiede di scrivere anche la cartella.
- Added: I link si vedono per quello che sono: nell’anteprima e nell’editor un link a una nota esistente è sottolineato, uno a una nota che non c’è è tratteggiato e più chiaro. Un clic nell’anteprima (Ctrl+clic o ⌘+clic nell’editor) apre la nota; su una nota mancante Doku chiede se crearla e dove. Fermandosi su un link compare l’inizio della nota collegata.
- Added: Pannello Riferimenti nell’Ispettore: quali note rimandano a quella aperta, con la riga che contiene il link, e quali la nominano senza link; “Collega” trasforma la menzione in link dopo una conferma. Si filtra e segue anche le modifiche fatte fuori da Doku.
- Added: Rinomina o sposta una nota dal menu File, o trascinandola su una cartella: Doku elenca prima le note da aggiornare con il numero di link, poi aggiorna tutti i link conservando testo visibile, titoli e stile. Prima di scrivere salva una copia di ogni file in `.doku/history`. Le tab aperte seguono il file.
- Added: Nei PDF delle note del vault i link tra note (`[[Nota]]`, `![[Nota]]`, `[testo](nota.md)`) si leggono come nell’anteprima, con il testo visibile e senza indirizzo, invece della sintassi grezza; nel PDF web hanno lo stile dei link.
- Changed: Nell’anteprima, nell’anteprima al passaggio, nel pannello Riferimenti e nei PDF l’id di blocco scritto a fine riga (`testo ^id`) non si vede più: resta nel file come ancora per i link.
- Added: La card del vault mostra quante note hanno un front matter non valido (“Note con avvisi”), solo quando ce ne sono.
- Changed: La funzione “Link e backlink” è attiva per tutti; si può spegnere in Preferenze → Funzioni in anteprima.
- Added: Guida: nuova sezione “Vault, link e riferimenti”, visibile quando il vault è attivo. Spiega a cosa serve un vault e, passo per passo, come aprirlo, collegare le note con `[[`, seguire i link, creare una nota mancante, usare il pannello Riferimenti, rinominare o spostare senza rompere i link e citare un blocco con `^id`; con una nota d’esempio da copiare. Tra le scorciatoie c’è Ctrl/Cmd+clic su un link.
- Fixed: La Guida indicava 24 famiglie di font: sono 42.

## [0.3.5] - 2026-12-07

- Added: Invito mensile a sostenere Doku. Alla prima apertura di ogni nuovo mese, quando lo spazio di lavoro è pronto, compare una breve lettera: Doku è gratuito, open source, senza pubblicità né tracciamento, e vive delle donazioni di chi lo usa. Si sceglie un importo che dice cosa finanzia: 5 € una sera di correzioni, 10 € (suggerito) una nuova funzione più vicina, 25 € un mese di manutenzione su tre sistemi, 50 € uno sprint di sviluppo sostenuto, oppure un altro importo. PayPal si apre nel browser con la cifra già impostata. Si chiude sempre con “Più tardi” o Esc e non ricompare fino al mese successivo; dopo il primo avvio arriva solo dal mese seguente. Non c’è un’opzione per disattivarlo.
- Fixed: Nelle finestre di dialogo il pulsante indicato come predefinito riceve davvero il focus all’apertura, anche quando sopra ci sono altri campi.

## [0.3.4] - 2026-12-07

- Fixed: Il PDF web/stampa ora coincide con l’anteprima a pagina: stessa distanza tra titoli, paragrafi, elenchi, citazioni, tabelle, codice e righe orizzontali; stessi pallini degli elenchi, caselle delle attività allineate nel rientro, lo stesso corsivo dell’anteprima, stesso colore del codice in riga (che nell’anteprima non cambia più con il tema).
- Changed: Il PDF tipografico è composto come un libro: testo giustificato con sillabazione nella lingua dell’app, margini ottici (microtype), paragrafi con rientro senza righe vuote, nessuna riga isolata a inizio o fine pagina, titoli neri classici che non restano mai soli in fondo alla pagina, testatine (titolo del documento sulla pagina sinistra, sezione corrente sulla destra) e numeri di pagina sul margine esterno, citazioni rientrate in corpo minore senza riquadri, tabelle a tre filetti senza sfondi, codice tra due filetti sottili, link nel colore del testo, separatore a tre asterischi. Nessun colore d’accento.
- Changed: Corsivo vero. 37 delle 42 famiglie incluse hanno ora il loro corsivo disegnato (invece del tondo inclinato) nell’app, nell’anteprima e in entrambi i PDF, con il grassetto corsivo. Ubuntu, Atkinson Hyperlegible e OpenDyslexic hanno anche il grassetto vero: prima nel PDF tipografico il grassetto di questi tre font non si vedeva. Fira Code, Inconsolata, Lexend, Manrope e Outfit non hanno un corsivo e restano inclinati.
- Changed: Il pacchetto dell’app non include più la documentazione di TeX Live (circa 650 MB inutili al funzionamento).
- Changed: Il runtime LaTeX incluso porta i pattern di sillabazione di italiano, spagnolo, francese, tedesco e portoghese; la certificazione del pacchetto li verifica.

## [0.3.3] - 2026-12-07

- Changed: Glow-up Fase B, intestazione più pulita. Restano visibili solo pannelli, Export, stato di salvataggio e un menu “Altro” con Salva, Salva con nome, Guida, Preferenze e Informazioni, ognuno con la sua scorciatoia (F1 apre la Guida, Ctrl+, o ⌘, le Preferenze). La barra Markdown si è spostata sopra l’editor, come barra di strumenti con icone compatte, tooltip con scorciatoia e frecce da tastiera; “Inserisci tabella” apre un piccolo modulo con righe e colonne.
- Changed: Pannelli laterali come colonne a tutta altezza con sezioni comprimibili (lo stato si ricorda): a sinistra la cartella o il vault con i suoi conteggi e lo stato dell’indice, a destra un “Ispettore” con i dati del documento e i documenti recenti.
- Changed: Finestre strette (sotto 1100 px): i pannelli si aprono come cassetti sopra l’editor, che mantiene tutta la larghezza; si chiudono con Esc, con un clic sullo sfondo o con lo stesso pulsante, e il focus torna dove era. La disposizione salvata per le finestre larghe non cambia.
- Changed: Preferenze organizzate in sezioni (Generale, Aspetto, File, Vault, Funzioni in anteprima, Avanzate) con un indice a sinistra; i font sono raggruppati per tipo. “Prepara alla disinstallazione” è un pulsante di pericolo e chiede conferma in una finestra dell’app; anche la chiusura di un documento non salvato usa questa finestra invece di quella di sistema.
- Changed: Scelta del font nel primo avvio: un elenco compatto diviso in Senza grazie, Con grazie, Monospaziati e Accessibilità, con ogni nome scritto nel suo font, e una sola anteprima grande del font scelto.
- Changed: Codice e tabelle monospaziate restano monospaziati anche con un font proporzionale: se il font scelto non è monospaziato il codice usa JetBrains Mono (incorporato), nell’app e in entrambi i profili PDF.
- Changed: Ogni font incorporato è compensato in dimensione rispetto a Inter in base alla sua altezza della x, calcolata dai file dei font in fase di build (`npm run fonts:metrics`, verificata in CI): prima lo era solo per 14 famiglie su 42.
- Changed: Tema personalizzato: accanto a ogni colore che Doku corregge per la leggibilità compare “Regolato per la leggibilità” con il contrasto raggiunto, e l’anteprima del dialog mostra esattamente i colori che l’app applicherà.
- Fixed: Con molte tab, la striscia cambiava larghezza quando compariva o spariva una freccia di scorrimento; ora le frecce tengono il loro posto finché le tab non entrano tutte.
- Added: Componenti di interfaccia condivisi in `packages/ui` (menu, popover, tooltip, barra di strumenti, interruttore, barra di avanzamento, finestra di conferma, colonne laterali, righe di elenco), accessibili da tastiera e con i ruoli ARIA corretti.

## [0.3.2] - 2026-12-06

- Changed: Nuovo aspetto “carta e inchiostro”, più sobrio e da applicazione desktop. L’header non ha più gruppi incapsulati: le icone sono separate da sottili divisori; le tab non hanno contenitore e il pallino compare solo se il documento ha modifiche. Pannelli e card senza sfumature, aloni né sfocature: fondi piatti e filetti sottili. L’azzurro indica solo uno stato (selezione, focus, azione principale, link); il passaggio del mouse è un grigio neutro. Etichette delle metriche in tondo invece che tutte in maiuscolo. Ombre ridotte a tre livelli coerenti.
- Changed: Editor: titoli e marcatori Markdown nell’azzurro della palette (non più il blu puro predefinito), cursore leggibile, nessun riquadro sulla riga corrente, nessun segno nel righello di destra.
- Changed: Dialoghi più compatti (margini e titolo ridotti, filetto sopra i pulsanti) con una breve comparsa in dissolvenza, disattivata se il sistema chiede meno animazioni; anche il menu File e il selettore colori compaiono così. Menu File compatto, con l’anteprima dei documenti recenti senza simboli Markdown. Finestra Info con una sola azione principale (il sostegno con donazione).
- Changed: Date e numeri seguono la lingua dell’app invece di quella del sistema; in Preferenze le lingue sono indicate per nome; testi aggiornati nelle sei lingue.
- Fixed: Le barre di scorrimento mostravano le frecce di sistema invece dello stile dell’app; testo rientrato di 40 px nelle finestre Info ed Export; bordi quasi invisibili in tema scuro nelle finestre; alcune ombre non venivano disegnate; il contorno di focus su campi e menu era una fascia spessa; con una finestra stretta l’editor si riduceva a pochi pixel, ora resta utilizzabile e il resto scorre.

## [0.3.1] - 2026-12-06

- Added: Sprint K1, vault e indice locale (flag `vault`, rilasciato e acceso una volta di default; poi decide l’utente in Preferenze → Funzioni in anteprima). File → “Apri vault…” apre qualsiasi cartella come vault senza conversione; “Chiudi vault” e vault recenti (max 8) nel menu File e nella card “Nessun vault aperto”. Pannello sinistro con card del vault: nome, conteggi di note, tag e task aperti, stato dell’indice con barra di progresso e annunci per lettori di schermo, errori leggibili con “Riprova” e “Rimuovi dai recenti”, sezione “File” comprimibile con l’explorer. Riapertura dell’ultimo vault all’avvio (Impostazioni → Vault). Tradotto in sei lingue.
- Added: Parser Markdown proprio e lossless in `packages/domain` (nessuna dipendenza): frontmatter tipizzato, blocchi annidati, proprietà `::`, id `^id`/`id::`, link wiki/Markdown/blocco/embed, tag, task (anche `IN-PROGRESS`), schede `#card`; parse → serialize identico byte per byte; copertura righe 100 %.
- Added: Indice del vault in un processo dedicato (`utilityProcess`, ripiego nel main): full-text BM25 con accenti normalizzati e CJK, indici per titolo/alias, tag, proprietà, link e id di blocco; cache a shard in `<vault>/.doku/index/` scritta in modo atomico e riconciliata per mtime/dimensione/hash; watcher con debounce di 150 ms (una nota creata da fuori compare entro un secondo). Ogni percorso ricevuto via IPC resta confinato nel vault.
- Changed: `npm run bench:index` misura l’indice K1 su note da 20 KB e fallisce sopra le soglie del PRD V2.4.2. Misure: 1.000 note a freddo 758 ms, riapertura 42 ms; 10.000 note a freddo 8,2 s, riapertura 656 ms, ricerca 7,3 ms, memoria 121 MB.
- Fixed: Chiusura delle tab: chiudendo la tab attiva si attivava l’ultima della striscia invece della vicina, e un documento appena chiuso poteva tornare da solo. Ora si attiva la vicina di destra (o di sinistra se era l’ultima), una tab chiusa in background non cambia la tab attiva, il focus passa alla nuova tab attiva; il clic centrale chiude la tab.
- Fixed: Passare da una tab all’altra segnava il documento come modificato: compariva la conferma “modifiche non salvate” alla chiusura e l’autosave riscriveva il file senza modifiche. Ora solo una modifica vera rende il documento “modificato”.
- Changed: Accessibilità. Tutti i testi raggiungono il contrasto WCAG AA (4,5:1) in tema chiaro e scuro: testi secondari e suggerimenti più leggibili, link sottolineati, bottone primario, skip link e invito alle donazioni con testo leggibile sul colore d’accento. L’anello di focus è pieno e ben visibile, i campi hanno un contorno distinguibile, gli errori usano un solo rosso. Il tema personalizzato corregge da solo i colori poco leggibili (cambia solo la luminosità, la tinta resta). Supporto a “Contrasto elevato” di sistema e ai colori forzati di Windows. Nei PDF i link hanno lo stesso blu, più scuro, della preview.
- Changed: Accessibilità da tastiera e lettori di schermo: l’albero dei file si percorre con le frecce, Home e Fine; i separatori dei pannelli annunciano la larghezza; i pulsanti dei pannelli dicono se il pannello è aperto; le scelte singole (vista, tema, profilo PDF) sono annunciate come gruppi di opzioni; la lingua della pagina segue quella dell’app; i controlli di zoom e il colore da azzerare hanno un bersaglio di almeno 24 px a ogni zoom; i controlli flottanti dell’anteprima restano leggibili anche a riposo.
- Fixed: “Prepara alla disinstallazione” cancellava tutta la cartella `Documents/Doku`, anche un vault aperto lì dentro: ora i vault recenti vengono conservati.
- Added: Test e2e `vault-open.spec.js` (apertura, conteggi, aggiornamento dal watcher, cache, riapertura, chiusura, vault sparito, flag spento) e `tab-close.spec.js` (vicina a destra e a sinistra, tab in background, focus, clic centrale, Ctrl+W).
- Fixed: CI Windows e macOS: TinyTeX ha un `tlmgr` più vecchio del suo repository e rifiutava ogni installazione (“tlmgr itself needs to be updated”); su Windows lo step PowerShell proseguiva lo stesso e la certificazione falliva più avanti con `microtype.sty` mancante. Ora `scripts/lib/latex-packages.cjs --install` aggiorna `tlmgr` (`update --self`) e si ferma al primo errore su ogni sistema. Al posto delle collezioni intere (con `collection-latexextra` lo zip portabile Windows impiegava 13 minuti a estrarsi) installa solo i 67 pacchetti che l’export legge davvero, ricavati da una compilazione `lualatex -recorder` di un documento con ogni elemento Markdown; `ensure:latex-runtime` rifiuta un TeX Live a cui ne manca uno.
- Fixed: Smoke Windows del pacchetto portabile: estrazione con `tar.exe` di sistema invece di `Expand-Archive` e spostamento della cartella ritentato per un minuto, perché Windows (Defender) tiene aperti i file appena estratti anche dopo la chiusura dell’app (`EPERM` su `rename`).
- Fixed: Test di packaging del filtro tabelle allineato ai nuovi punti di rottura (`\discretionary{}{}{}`) e alla regola per cui una parola che entra nella colonna non viene mai spezzata; nuovo test che verifica l’elenco dei pacchetti LaTeX.

## [0.3.0] - 2026-10-28

- Changed: Sprint K0 (fondamenta v2), nessun cambiamento visibile. `Workspace.tsx` (3.637 righe) è ora una composizione di 15 righe: `WorkspaceShell` collega componenti (`WorkspaceHeader`, `DocumentTabs`, `FileMenu`, `QuickActionsBar`, `EditorPanes`, `PreviewZoomBar`, `WorkspaceSidePanels`, `ResizeHandle`, `PlainTextEditor`, `WorkspaceIcons`) e hook con una sola responsabilità ciascuno (`useDocumentTabs`, `useDocumentOpening`, `useDocumentLoader`, `useSessionRestore`, `useAutosave`, `useViewMode`, `useResizablePanels`, `usePreviewZoom`, `useEditorReadiness`, `useWorkspaceTree`, `useImageDrop`, `useQuickActions`, `useImmersiveMode`); tab, tab attivo, richiesta di apertura e avvisi stanno in uno store Context + reducer (`state/workspaceStore.ts`, nessuna libreria). Classi CSS, `data-testid`, scorciatoie e testi invariati; nessun file della feature supera le 600 righe. `Workspace.test.tsx` diviso per area (`chrome`, `preview`, `files`, `saving`) con gli stessi 29 casi.
- Added: Feature flag v2 (`vault`, `links`, `search`, `properties`, `outline`, `journal`, `queries`, `templates`, `graph`, `cards`, `canvas`, `pdf`, `history`, `scripts`, `import`) in `settings.features`, tutti spenti di default; le impostazioni 0.2.0 senza flag vengono completate in lettura. Contratti `features.ts` (`isFeatureEnabled`, `withFeature`, `RELEASED_FEATURE_FLAGS`) e `vault.ts` (solo tipi, per K1); `FeatureFlagsProvider`, `useFeatureFlag` e `FeatureGate` nel renderer. Sezione “Funzioni in anteprima” nelle Preferenze con interruttori accessibili (`role="switch"`), tradotta in sei lingue, nascosta finché nessuna funzione è rilasciata: con tutti i flag spenti l’app è identica alla 0.2.0.
- Added: Vault di fixture scritti a mano per gli sprint v2: `vault-small` (30 note con journal, attività, proprietà tipizzate, tag, alias, link ambigui e non risolti, blocchi con id, embed, query, template, flashcard, canvas JSON Canvas, PDF, immagine), `vault-logseq` (formato su disco di Logseq) e `vault-obsidian` (impostazioni `.obsidian`, alias, link a titoli e blocchi, callout). Helper e2e `openVault(context, nome)` e spec `vault-fixtures.spec.js`. Script `npm run bench:index`: genera vault sintetici deterministici da 1.000 e 10.000 note e misura l’indicizzazione (baseline oggi, `--indexer` per l’indice di K1).
- Fixed: Export PDF tipografico (LuaLaTeX): il corpo del testo usciva quasi bianco dopo una citazione (l’ambiente `quote` basato su `framed` faceva trapelare il colore) e il titolo di sezione veniva coperto dal riquadro della citazione; le parole con accenti nelle tabelle venivano tagliate a metà byte UTF-8 (“Priorit��”). Ora le citazioni sono card `mdframed` spezzabili tra pagine con sfondo e barra accento, il codice ha lo sfondo caldo disegnato da fancyvrb (una cornice esterna attorno a `verbatim` finiva sopra il titolo precedente), le pagine non sono più giustificate verticalmente (`\raggedbottom`, come l’anteprima: la giustificazione spostava citazioni e tabelle sopra i titoli), titoli a bandiera e interlinea di titoli, codice e tabelle calcolata sullo stretch del corpo; il corpo ha il colore secondario dell’anteprima, i titoli quello primario, interlinea 1,65, link nel blu dell’anteprima, caselle delle liste di attività disegnate, riga orizzontale a tutta larghezza, codice inline evidenziato e spezzabile.
- Fixed: Tabelle nei PDF e in anteprima: le colonne ora sono dimensionate da un unico algoritmo condiviso (`tableColumnLayout.ts` per l’anteprima, `tableWidths.lua` per entrambi i profili PDF): ogni colonna riceve almeno la larghezza della sua parola più lunga, il resto va alle colonne che ne hanno bisogno; quando i minimi non entrano la tabella passa in modalità “densa” (padding ridotto, prosa compressa per prima) e solo allora le parole possono spezzarsi. Risultato: nessuna tabella esce dalla pagina, nessuna parola spezzata nelle tabelle che entrano, stesse proporzioni di colonna in Split, Anteprima, PDF tipografico e PDF web/stampa. Intestazioni in grassetto con riga ombreggiata in tutti e tre.
- Changed: Anteprima Markdown rinnovata su `markdown-it` (incorporato a build, nessuna dipendenza a runtime) con lo stesso dialetto GFM che Pandoc usa per i PDF: liste annidate e numerazione corrette (prima le sottoliste spezzavano l’elenco), liste di attività con caselle, note a piè di pagina, barrato, autolink, allineamento colonne, HTML grezzo disabilitato ovunque (`gfm-raw_html-implicit_figures`). I blocchi Mermaid/Markmap/grafici restano live.
- Changed: Export PDF web/stampa (WeasyPrint): codice senza colori di sintassi come in anteprima (prima aveva righe vuote spurie e colori), caselle delle liste di attività disegnate invece dei controlli di modulo, note a piè di pagina senza riga doppia, grassetto che eredita il colore del testo, immagini singole centrate, filtro Lua condiviso per larghezze colonne.
- Added: Test e2e `pdf-fidelity.spec.js` su fixture realistica per entrambi i profili: nessuna parola fuori dalla banda di testo, marker tutti presenti, parole delle tabelle intere, caselle e note rese, inchiostro reale sulla pagina (anti-regressione testo sbiadito), proporzioni delle colonne della tabella a sette colonne uguali all’anteprima entro il 5%. Test unitari per l’algoritmo di layout colonne e per il nuovo renderer dell’anteprima.
- Fixed: Barra dei documenti aperti: con più di cinque tab l’intestazione si allargava oltre la finestra (la barra superiore era una griglia con colonna implicita `auto`, dimensionata al contenuto minimo di tutti i tab) e spingeva fuori schermo le azioni di destra. Ora la barra è a larghezza fissa come quella di un browser: i tab si restringono fino alla larghezza minima e oltre scorrono dentro la striscia (frecce, rotella del mouse, tastiera) con scrollbar nativa nascosta, così l’altezza dell’intestazione non cambia. Il tab attivo resta sempre in vista anche dopo il ripristino della sessione e il ridimensionamento della finestra. `prefers-reduced-motion` rispettato.
- Added: Test e2e `tab-strip-overflow.spec.js`: dodici tab, intestazione mai più larga della finestra, azioni di destra visibili, striscia in overflow interno, frecce funzionanti, tab attivo interamente visibile al ripristino e al click.

## [0.2.0] - 2026-09-17

- Added: Altre 18 famiglie open source (SIL OFL, variabili, un file per famiglia) incorporate in app ed export PDF: Noto Sans, Montserrat, Raleway, Rubik, Karla, Public Sans, Outfit, DM Sans, Figtree (sans); Noto Serif, Literata, Bitter, Alegreya, Vollkorn, Newsreader, Cormorant Garamond (serif); Red Hat Mono (monospace); Atkinson Hyperlegible Next (accessibilità). Catalogo: 42 famiglie, descrizioni tradotte in sei lingue.
- Changed: Guida interna ampliata e ridisegnata: nove sezioni (avvio rapido, tour UI, Markdown base — prima definita ma mai mostrata —, diagrammi e grafici con esempi live Mermaid/Markmap/chart, export PDF, tipografia/tema/zoom, workspace e dati, scorciatoie come tabella di tasti, manuale con sommario sticky), navigazione con icone e barra d’accento, ricerca con conteggio risultati, colonne a scorrimento indipendente, dialog più largo. Tutto tradotto in sei lingue.
- Fixed: Finestre di dialogo (Guida, Esporta, Preferenze, Informazioni): la scrollbar stava sull’elemento `dialog` trasparente e appariva staccata dalla card; ora intestazione e footer restano fissi e scorre solo il contenuto, con la barra dentro la superficie arrotondata. Scrollbar sottili e a tema in tutta l’app.
- Fixed: Export PDF web/stampa (WeasyPrint) ora è il gemello dell’anteprima: stessa scala tipografica in `em` (2.2/1.55/1.25/1.1), spaziature, tabelle con bordo esterno e righe, codice, citazioni, link e colori carta/inchiostro; foglio A4 con margini di rilegatura speculari e numeri di pagina. Anteprima e Split usano le stesse unità, così la proporzione è identica.
- Changed: Export PDF tipografico (LuaLaTeX) rifatto: preambolo dedicato (titlesec con la scala dell’anteprima, microtype, fancyhdr, palette carta), codice a capo con sfondo (fvextra, senza evidenziazione come in anteprima), tabelle larghe con larghezze adattive e punti di rottura nelle celle (filtro Lua), parole lunghe/URL spezzati, grassetto/corsivo dai font variabili inclusi, citazioni con barra d’accento.
- Added: Diagrammi Mermaid, mappe Markmap e grafici vengono renderizzati fuori schermo dall’app al momento dell’export, catturati (PNG 2× o SVG) e incorporati come immagini in entrambi i profili PDF al posto del codice sorgente. Mermaid usa etichette SVG pure (`htmlLabels: false`).
- Added: Test e2e `pdf-lualatex-export`, `pdf-preview-parity`, `pdf-visual-blocks`, `guide-center`; audit PDF esteso (immagini, font, ricostruzione colonne per celle a capo); fixture stress con tabella lunga di 45 righe.
- Fixed: Rendering identico tra Anteprima e Split per tabelle e ogni blocco Markdown (titoli, paragrafi, liste, citazioni, codice, righe, immagini): le regole tipografiche e strutturali della pagina (tabelle che si adattano alla colonna con a-capo nelle celle invece di essere troncate dietro uno scorrimento orizzontale, codice a capo, margini) ora valgono in entrambe le modalità. La modalità pagina aggiunge solo la geometria del foglio A4 e i colori carta/inchiostro; in Split i colori seguono il tema (chiaro/scuro).
- Added: Test e2e `split-preview-parity.spec.js`: tabelle larghe (8 e 14 colonne) interamente visibili senza scroll orizzontale in Split come in Anteprima, stili calcolati identici per ogni blocco tra le due modalità, leggibilità in tema scuro.
- Added: Dieci nuovi font open source (SIL OFL) incorporati nell’app e nell’export PDF: Source Sans 3, Work Sans, Nunito, Manrope (sans); EB Garamond, Crimson Pro, Playfair Display (serif); Source Code Pro, Inconsolata (monospace); Lexend (accessibilità). Il catalogo passa da 14 a 24 famiglie, tutte bundle-embedded (nessun font di sistema o download).
- Changed: Descrizioni del catalogo font (uso consigliato, frase specimen) ora tradotte via i18n in tutte le lingue invece di testi hard-coded; wizard e Preferenze le mostrano nella lingua dell’app.
- Changed: CTA donazione: testo “Sostienimi donando” (tradotto) con icona regalo.
- Added: Test unitari di coerenza catalogo font (enum ↔ catalogo ↔ file UI/PDF ↔ `@font-face` ↔ dizionari) e test e2e `font-catalog.spec.js` (tutte le famiglie selezionabili, font effettivamente caricato dal bundle e applicato all’interfaccia).
- Changed: Tab Informazioni: sottotitolo “Studio editoriale…” sostituito dal tagline “Your Second Mind” tradotto in tutte le lingue (it/en/es/fr/de/pt). La card “Progetto” della barra destra è ora minimale: solo etichetta e tessere Parole/Caratteri, senza titolo né testo segnaposto.
- Changed: Barre laterali riprogettate. Sinistra: titolo = nome della cartella corrente, azioni “Nuovo file/Nuova cartella” compatte con icona, albero piatto con chevron per le cartelle, guide di indentazione, riga attiva con barra d’accento, card che riempie tutta l’altezza con scorrimento interno. Destra: intestazioni non duplicate (icona + titolo), recenti in lista compatta con icona e troncamento, sessione a righe etichetta/valore senza date a capo, stato salvataggio con icona. Maniglie di ridimensionamento più discrete a riposo, evidenti al passaggio.
- Changed: CTA donazione nel tab Informazioni: card dedicata “Sostieni Doku” con testo, pulsante primario a gradiente “Offrimi un caffè” (icona tazza) e nota PayPal; tradotta in tutte le lingue. Rimosso il pulsante secondario “Donazioni” dal footer.
- Added: Test e2e `sidebars-and-about.spec.js`: struttura e geometria delle barre (titolo cartella, chevron, riga attiva, altezza card, scroll interno, righe sessione su una riga), tagline e CTA nel dialogo Informazioni (apre l’URL PayPal via `shell.openExternal`), localizzazione italiana.
- Changed: Tutte le icone dell’interfaccia (toolbar, modalità di vista, azioni rapide, menu File, explorer, barra zoom, stato salvataggio) usano Bootstrap Icons 1.13.1. I glifi sono incorporati nel bundle del renderer tramite registro generato (`packages/ui/src/icons/bootstrapIcons.generated.ts`, componente `Icon` in `@doku/ui`): nessun font, foglio di stile o CDN a runtime, nessuna dipendenza aggiuntiva in .deb/.rpm/.AppImage/.exe/.zip/.dmg. `bootstrap-icons` resta solo devDependency; `npm run icons:bootstrap` rigenera il registro e `icons:bootstrap:check` (in CI) ne verifica l’allineamento. “Salva” (`floppy`), “Salva con nome” (`copy`) ed “Esporta” (`file-earmark-pdf`) ora hanno glifi distinti.
- Fixed: Distribuzione Windows. Il precedente `portable` NSIS era un auto-estraente che scompattava l’intero runtime PDF (TeX Live + Python, diversi GB) in `%TEMP%` a ogni avvio, senza alcun feedback: l’app sembrava non partire mai. Ora si producono `doku_v<versione>-setup.exe` (installer NSIS per-utente, estrazione una sola volta, disinstallazione, associazione `.md`) e `doku_v<versione>-portable.zip` (estrai e lancia `Doku.exe`, avvio immediato). La modalità portable è rilevata dall’eseguibile Windows pacchettizzato privo di `Uninstall Doku.exe` accanto: i dati restano in `AppUser` accanto all’exe; se la cartella non è scrivibile si usa il profilo utente. Il marker d’ambiente `PORTABLE_EXECUTABLE_DIR` resta supportato.
- Added: Smoke Windows in CI rifatto: verifica archivio portable (contenuto, assenza uninstaller), avvio con PATH solo di sistema entro 120 s, persistenza `AppUser` dopo spostamento; installazione silenziosa del setup, avvio dell’app installata con layout profilo, disinstallazione silenziosa. `verify-packaging-assets` impone target Windows `nsis` + `zip`, nomi artefatti, `bootstrap-icons` solo devDependency e renderer privo di riferimenti a risorse esterne.
- Added: Test e2e Playwright `bootstrap-icons.spec.js`: ogni controllo mostra un’icona Bootstrap inline renderizzata, glifi distinti per salva/salva con nome, nessuna risorsa esterna caricata dal renderer.
- Fixed: Scorrimento da tastiera nell’anteprima a pagina intera: frecce, PagSu/PagGiù, Home/Fine e Spazio muovono sempre il documento, qualunque sia l’elemento con il focus (avvio, cambio modalità dalla toolbar, click sulla pagina, modalità immersiva). Il contenitore dell’anteprima è ora una regione focusabile e riceve il focus entrando in anteprima, così le frecce non cambiano più la modalità di vista; slider e campo zoom e la tablist di vista conservano i propri tasti. Le frecce orizzontali scorrono la pagina solo quando è più larga del pannello.
- Added: Test e2e Playwright `preview-keyboard-scroll.spec.js` (6 casi) e test unitari `previewKeyboardScroll.test.ts` + casi in `Workspace.test.tsx` a garanzia della regressione.
- Fixed: Compressione RPM impostata a gzip: evitato il consumo di circa 8 GB di RAM di xzmt che causava la terminazione di rpmbuild da parte dell’OOM killer. Verifica preventiva impedisce il ritorno al default xzmt.
- Fixed: Impedita la regressione delle dipendenze RPM esterne generate dai runtime inclusi: verifica obbligatoria della configurazione prima del packaging e controllo dei requisiti di ogni RPM nell’hook finale, anche per build avviate direttamente dal workspace desktop.
- Fixed: Corretto il parser macOS di `otool -L` per binari universali: escluse le intestazioni per architettura dalle dipendenze.
- Fixed: Separati i timeout dello smoke Windows per estrazione NSIS e avvio Electron; aggiunti rilevamento uscita prematura e diagnostica processi.
- Fixed: Conservata la directory dati Pandoc nei pacchetti Windows/macOS anche quando i dati predefiniti sono incorporati nel binario: i packager non eliminano più la directory vuota necessaria al controllo runtime.
- Fixed: Corretto il bundle macOS: librerie copiate con permessi scrivibili e nomi distinti per origine, evitando sovrascritture e collisioni tra librerie dinamiche omonime di Homebrew e Python/Pillow.

## [0.1.7] - 2026-09-08

- Fixed: Corretta la ricerca dei font con Fontconfig 2.13 su Ubuntu 22.04: configurazione XDG ancorata al bundle anche dopo spostamento; lo smoke controlla la presenza di font prima dell’export PDF.
- Fixed: Attivata la generazione automatica dei pacchetti desktop a ogni push su `main`, mantenendo trigger tag e manuale e upload degli artefatti verificati.
- Fixed: Corretti i test packaging su checkout pulito: le invarianti del repository non richiedono più file compilati prima della build; l’hook `beforePack` continua a imporre la presenza di main, preload e renderer compilati. Aggiunto test di regressione senza directory `out`.
- Fixed: Corretti entrambi i workflow Linux su Ubuntu 22.04: sostituito il pacchetto inesistente `libharfbuzz-subset0` con `libharfbuzz0b`. WeasyPrint 66 usa FontTools già incluso nel bundle per la riduzione dei font quando HarfBuzz Subset non è disponibile.

## [0.1.6] - 2026-09-08

- Added: Nuova icona applicativa Doku rigenerata da sorgente 1080×1080 per tutti i formati: `icon.png`, `icon.ico` (16→256), `icon.icns` (ic07–ic14 + is32/s8mk/il32/l8mk) e le renditions Linux 16→1080.
- Added: Sorgente icona tracciata in `apps/desktop/src/assets/icon-source.png` (non entra nel pacchetto: `files` include solo `out/**` e `package.json`).
- Added: Script riproducibile `npm run icons:generate -- <sorgente.png>` che rigenera l'intero set di icone, ICNS incluso.
- Added: Test e2e Playwright `app-icon.spec.js`: ogni rendition deriva dalla nuova sorgente, l'icns conserva tutti i tipi e la dialog "About" mostra l'icona nuova nell'app avviata.
- Added: Test e2e Playwright `preview-theme-sync.spec.js`: anteprima invertita all'avvio con tema scuro, cambio tema a runtime e precedenza del tema su un'inversione manuale.
- Changed: L'anteprima segue automaticamente il tema chiaro/scuro dell'app: pagina scura in dark mode, pagina chiara in light mode. Il pulsante "inverti colori" resta un override manuale valido fino al successivo cambio di tema.
- Fixed: Corretta la preparazione del runtime Windows portable: CPython completo, libreria standard, pacchetti WeasyPrint e DLL Pango/GObject incluse nel bundle, senza dipendenza dal Python del sistema.
- Fixed: Corretto il bundle Linux includendo librerie caricate con `dlopen`, dipendenze delle estensioni Python, dati Pandoc, alberi TeX Debian e font; eliminati i symlink TeX verso percorsi host.
- Fixed: Completata la preparazione del runtime macOS con raccolta delle librerie Mach-O, riferimenti relativi e firma dei binari modificati.
- Fixed: Corretti i percorsi Python Windows e gli URL dei font locali; la modalità portable mantiene i dati in `AppUser` senza importare automaticamente impostazioni host.
- Fixed: Allineati i workflow desktop a Node 22 e `npm ci`, con preparazione delle dipendenze per piattaforma e raccolta di AppImage, DEB, RPM, EXE e DMG.
- Fixed: Aggiunti controlli obbligatori prima e dopo il packaging: runtime incompleti o export PDF falliti interrompono la build. Su Linux gli export vengono verificati anche senza filesystem host né rete e sul DEB finale estratto.
- Fixed: Corretti gli hook electron-builder per il workspace desktop, i permessi del loader ELF nel DEB e i test di coerenza della versione di release.
- Validation: Verificati localmente i pacchetti Linux, gli export PDF isolati e la persistenza `AppUser`; aggiunti controlli CI per il launcher Windows portable e il runtime macOS. La validazione nativa Windows/macOS resta affidata ai rispettivi runner.

## [0.1.5] - 2026-08-30

- Added: Pipeline di release versionata e crash-safe, packaging Debian conforme e verifica automatica degli artefatti desktop.
- Added: Runtime PDF offline certificato per pacchetti Linux, Windows e macOS.
- Changed: Identità descrittiva aggiornata a "Your Second Mind".
- Changed: Export PDF rafforzato con font incorporati, geometria A4 rilegabile e controlli anti-clipping.

## [0.1.4] - 2026-08-01

Rendering A4 professionale per l'export PDF web/print e inversione colori dell'anteprima.

### Added

- Foglio di stile A4 professionale per l'export WeasyPrint: margini rilegabili speculari (26 mm interno, 16 mm esterno), numerazione pagina, controllo di orfane/vedove e blocchi non spezzati (titoli, righe di tabella, figure).
- Pulsante "inverti colori" nella barra zoom dell'anteprima: pagina scura e testo chiaro, incluse tabelle, blocchi codice e citazioni, senza toccare immagini, documento, colori personalizzati o PDF esportato.
- Test e2e Playwright dedicati: audit del PDF esportato (marcatori presenti, box di ogni parola dentro la banda di testo rilegabile, header di tabella ripetuto, margini speculari) e inversione colori dell'anteprima.
- Test unitari sulle invarianti del foglio di stile di stampa.

### Fixed

- Le tabelle larghe non vengono più tagliate: le colonne si adattano alla colonna di testo e l'header si ripete a ogni pagina.
- Il codice non viene più tagliato: le righe lunghe vanno a capo anche con evidenziazione della sintassi (le regole di Pandoc forzavano `white-space: pre` e un rientro sporgente fuori pagina).
- URL, parole lunghissime e codice inline non escono più dal margine destro.
- Le immagini vengono ridotte alla larghezza utile della pagina invece di essere troncate.

## [0.1.1] - 2026-05-05

Release di stabilizzazione per avvio, sessione tab, UX tab e regressioni editor/tema.

### Added

- Crash reporter locale Electron con logging del percorso `crashDumps`.
- Safe mode automatico dopo crash consecutivi durante il bootstrap.
- Persistenza completa delle tab di sessione con tab attiva e ripristino multi-tab all'avvio.
- Riordino tab tramite drag & drop nativo.
- Shortcut tab `Ctrl/Cmd+Tab`, `Ctrl/Cmd+Shift+Tab`, `Ctrl/Cmd+1..9` e `Ctrl/Cmd+W`.
- Scrollbar orizzontale delle tab in stile browser con auto-scroll della tab attiva.
- Preload e reload dei font dopo idle/ritorno in foreground, con relayout di Monaco.

### Changed

- Monaco usa worker ESM dedicato in renderer.
- I colori tema Monaco vengono normalizzati in formato hex compatibile, incluso alpha.
- Il colore selezione in dark mode passa a un azzurro tenue meno aggressivo.
- Il passaggio da Split/Preview a Write resetta la preview, rilayouta Monaco e ripristina il focus editor.

### Fixed

- Autosave snapshot scritto in modo atomico con recovery da `.tmp`.
- I file recenti mancanti restano come tab in errore invece di chiudersi silenziosamente o aprire un draft.
- Migliorata la protezione contro perdita di sessione tab durante crash o riavvio.
- Mitigazioni Linux per crash/segfault all'avvio su stack grafici problematici.

## [0.1.0-rc.1] - 2026-04-22

Prima release candidate operativa consolidata del repository corrente.

### Added

- Workspace-first post wizard senza launcher separato.
- Info Dialog con donazioni e segnalazione bug.
- Guide Center con ricerca locale, sezioni editoriali, snippet copiabili e manuale Markdown integrato.
- Tema personalizzato con dialog dedicato e persistenza.
- Font di sistema per editor e preview.
- Prompt guidato per impostazioni app predefinite `.md`.
- Export PDF con profilo `LuaLaTeX`.
- Export PDF con profilo `Weasy` lato wiring applicativo.
- Smoke check Linux eseguibile dal repository per validare `.deb`, metadata e file runtime inclusi.

### Changed

- Profilo locale spostato in `Documents/Doku` con migrazione soft dal path legacy Electron.
- Workspace ripulito nel layout iniziale e nella semantica di salvataggio.
- Persistenza della modalità `write` / `preview` / `split`.
- Menu `File` riallineato per leggibilità, layering corretto e navigazione tastiera più solida.
- Guida integrata estesa con indice navigabile e orientamento da tastiera.
- Dialog principali riallineati con lifecycle del focus più coerente.

### Fixed

- Riapertura documenti recenti non più presenti con fallback pulito a nuova bozza locale.
- Shortcut `Cmd/Ctrl+S` e `Cmd/Ctrl+Shift+S` coerenti nel flusso base.
- Dropdown `File` non più nascosto sotto il body del workspace.
- Migliorato il ritorno focus alla chiusura dei dialog principali.
- Packaging Linux riallineato con metadata `electron-builder` sufficienti a produrre un `.deb` locale.
- Split View riallineata: editor Markdown e preview ora condividono la stessa altezza utile, con scrollbar indipendenti e sincronizzazione dello scroll editor -> preview.
- Sincronizzazione scroll in split view resa più robusta anche durante uso wheel/trackpad direttamente sopra l'editor.

### Known limitations

- Il packaging reale degli installer è configurato ma viene verificato soprattutto via GitHub Actions.
- Il runtime `Weasy` non è ancora bundle-embedded in modo completo per tutte le piattaforme.
- L'evidenza più forte raccolta direttamente nel repository riguarda oggi il target Linux `.deb`.

## Formato

Questo changelog usa una struttura semplice orientata alla release candidate del progetto, non uno storico semver completo già stabilizzato.
