-- Doku pandoc filter shared by both PDF profiles (LuaLaTeX and WeasyPrint).
--
-- 1. Tables get explicit column widths from the same algorithm the preview
--    uses (apps/desktop/.../tableColumnLayout.ts): every column needs at
--    least its longest unbreakable body token, wants its longest line, and the
--    leftover width is shared in proportion to that wish ("fit" mode, no word
--    is ever split). Only when even the minima overflow the A4 text column do
--    the columns shrink with square-root weights and tokens break anywhere
--    ("dense" mode). The table is tagged with the mode so the stylesheet /
--    preamble can switch the wrapping rules.
-- 2. Header cells are set in bold, like the preview.
-- 3. For LaTeX, long tokens that cannot fit their column receive
--    discretionary break points (UTF-8 safe) so a cell never runs past its
--    neighbour, and long prose tokens (URLs, hashes) get the same safety net.
-- 4. Task-list check boxes and horizontal rules get Doku markup.
-- 5. Links between notes (`[[Nota]]`, `![[Nota]]`, `[testo](nota.md)`) read
--    as in the preview but carry no URL: a PDF of one note has no other
--    note to open (PRD V2.5.2). Pandoc must read `+wikilinks_title_after_pipe`.
--    A block id that ends a paragraph or item (`testo ^id`) is hidden. Only
--    when the preview does the same (DOKU_NOTE_LINKS=1, a vault note).
-- 6. For LaTeX, a picture on disk that is missing, or in a format LuaLaTeX
--    cannot place (only PNG, JPEG and PDF), prints its alternative text, or
--    its file name, instead of stopping the whole export.
-- 7. Formulas: for HTML each one becomes a placeholder with its TeX source,
--    drawn afterwards with KaTeX (formulas.ts); for LaTeX a display
--    environment (`align`, `gather`...) stands on its own, and a formula that
--    is not listed in DOKU_LATEX_FORMULAS prints as written: LaTeX runs only
--    what was checked (formulas.ts), wherever in the note it comes from.
--
-- Only Lua API calls available since Pandoc 2.9 are used; the Table rules
-- bail out on the legacy Table AST without column specs.

local text = pandoc.text

-- Keep in sync with tableColumnLayout.ts: text widths are estimated per
-- glyph class with a safety factor; the same estimate decides where a token
-- that cannot fit may break. Dense tables use the tight cell padding.
local WIDTH_SAFETY = 1.08
local PADDING_EM = 1.2
local DENSE_PADDING_EM = 0.7
local SAFETY_EM = 0.25
local MAX_LINE_CHARS = 48
local MIN_CHARS = 3
local PROSE_CHARS = 24
local PROSE_MIN_CHARS = 10
local MIN_TOKEN_EM = MIN_CHARS * 0.6
local MAX_LINE_EM = MAX_LINE_CHARS * 0.55
-- A4 text column (210 - 26 - 16 mm) in em of the table font (0.95 x 11 pt).
local A4_TABLE_WIDTH_EM = (168 / 25.4) * 72 / (11 * 0.95)

local function utf8_len(s)
  local ok, n = pcall(text.len, s)
  if ok and n then return n end
  return #s
end

local function utf8_sub(s, i, j)
  local ok, out = pcall(text.sub, s, i, j)
  if ok and out then return out end
  return s:sub(i, j)
end

-- Roughly what a formula reads like, for the column widths: the same rule as
-- `mathPlainText` in the preview's MathView.tsx.
local TEXT_COMMANDS = { text = true, mathrm = true, mathbf = true, operatorname = true, begin = true, ['end'] = true }

local function math_plain_text(source)
  local plain = source:gsub('\\(%a+)%*?(%b{})', function(name, group)
    if TEXT_COMMANDS[name] then return group:sub(2, -2) end
    return nil
  end)
  plain = plain:gsub('\\(%a+)', function(name) return #name > 3 and name:sub(1, 1) or name end)
  plain = plain:gsub('[{}^_\\&]', ''):gsub('%s+', ' ')
  return (plain:gsub('^ ', ''):gsub(' $', ''))
end

local function cell_text(cell)
  local contents = cell.contents
  if not contents then return pandoc.utils.stringify(cell) end
  local measured = pandoc.walk_block(pandoc.Div(contents), {
    Math = function(math) return pandoc.Str(math_plain_text(math.text)) end,
  })
  return pandoc.utils.stringify(measured)
end

local NARROW = { ['i']=1, ['j']=1, ['l']=1, ['t']=1, ['f']=1, ['r']=1, ['.']=1, [',']=1, ["'"]=1, [';']=1, [':']=1, ['!']=1, ['|']=1, ['`']=1 }
local WIDE_LOWER = { ['m']=1, ['w']=1 }
local WIDE_UPPER = { ['M']=1, ['W']=1 }
local BRACKETS = { ['(']=1, [')']=1, ['[']=1, [']']=1, ['{']=1, ['}']=1, ['/']=1, ['\\']=1 }

-- Estimated advance width of one glyph (code point) in em.
local function glyph_width(code)
  if code > 127 then
    if code >= 0xC0 and code <= 0xDE then return 0.72 end
    return 0.58
  end
  local c = string.char(code)
  if c == ' ' then return 0.28 end
  if NARROW[c] then return 0.3 end
  if WIDE_LOWER[c] then return 0.82 end
  if WIDE_UPPER[c] then return 0.95 end
  if c == '-' then return 0.36 end
  if BRACKETS[c] then return 0.38 end
  if c == '_' then return 0.55 end
  if c:match('%d') then return 0.56 end
  if c:match('%u') then return 0.7 end
  if c:match('%l') then return 0.52 end
  return 0.58
end

local function iter_codes(s)
  local ok, iterator, state, init = pcall(utf8.codes, s)
  if ok then return iterator, state, init end
  -- Invalid UTF-8: fall back to bytes.
  return string.gmatch(s, '()(.)'), nil, nil
end

local function text_width(s)
  local width = 0
  local ok, err = pcall(function()
    for _, code in utf8.codes(s) do width = width + glyph_width(code) end
  end)
  if not ok then
    width = 0
    for i = 1, #s do width = width + glyph_width(s:byte(i)) end
  end
  return width
end

local function longest_token_em(s)
  local longest = 0
  for token in s:gmatch("%S+") do
    local w = text_width(token)
    if w > longest then longest = w end
  end
  return longest
end

local function token_fits(token, content_width)
  return text_width(token) * WIDTH_SAFETY <= content_width
end

-- Splits a token that does not fit into chunks that do (greedy by estimated
-- width). Returns nil when it fits.
local function chunk_token(token, content_width)
  if token_fits(token, content_width) then return nil end
  local limit = math.max(content_width / WIDTH_SAFETY, 0.95 * MIN_CHARS)
  local chunks, current, width = {}, {}, 0
  local ok = pcall(function()
    for _, code in utf8.codes(token) do
      local advance = glyph_width(code)
      if #current > 0 and width + advance > limit then
        table.insert(chunks, table.concat(current))
        current, width = {}, 0
      end
      table.insert(current, utf8.char(code))
      width = width + advance
    end
  end)
  if not ok then return nil end
  if #current > 0 then table.insert(chunks, table.concat(current)) end
  return chunks
end

local function sum(list)
  local total = 0
  for _, v in ipairs(list) do total = total + v end
  return total
end

local function measure(columns)
  local measures = {}
  for i, column in ipairs(columns) do
    local header_em = longest_token_em(column.header)
    local token_em
    if #column.cells > 0 then
      token_em = 0
      for _, c in ipairs(column.cells) do
        local w = longest_token_em(c)
        if w > token_em then token_em = w end
      end
    else
      token_em = header_em
    end
    local line_em = text_width(column.header)
    local line_chars = utf8_len(column.header)
    for _, c in ipairs(column.cells) do
      local w = text_width(c)
      if w > line_em then line_em = w end
      local n = utf8_len(c)
      if n > line_chars then line_chars = n end
    end
    measures[i] = { token_em = token_em, header_em = header_em, line_em = math.min(line_em, MAX_LINE_EM), line_chars = line_chars }
  end
  return measures
end

local function minimum_width(token_em, padding)
  return math.max(token_em, MIN_TOKEN_EM) * WIDTH_SAFETY + SAFETY_EM + padding
end

local function maximum_width(line_em, minimum, padding)
  return math.max(minimum, line_em * WIDTH_SAFETY + SAFETY_EM + padding)
end

local function minimums_for(measures, padding, whole_headers)
  local minimums = {}
  for i, m in ipairs(measures) do
    local token_em = whole_headers and math.max(m.token_em, m.header_em) or m.token_em
    minimums[i] = minimum_width(token_em, padding)
  end
  return minimums
end

-- Fit distribution: minima plus the leftover shared by the wish to grow.
local function distribute(minimums, measures, available, padding)
  local sum_min = sum(minimums)
  local extra = available - sum_min
  local growth, sum_growth = {}, 0
  for i, minimum in ipairs(minimums) do
    growth[i] = math.max(maximum_width(measures[i].line_em, minimum, padding) - minimum, 0)
    sum_growth = sum_growth + growth[i]
  end
  local widths = {}
  for i, minimum in ipairs(minimums) do
    if sum_growth > 0 then
      widths[i] = minimum + extra * growth[i] / sum_growth
    else
      widths[i] = minimum + extra * minimum / sum_min
    end
  end
  return widths
end

-- Brings every width to its floor with what the wider columns have to spare;
-- the floors fit in the total.
local function raise(widths, floors)
  local spare, sum_spare, lacking = {}, 0, 0
  for i, width in ipairs(widths) do
    spare[i] = math.max(width - floors[i], 0)
    sum_spare = sum_spare + spare[i]
    lacking = lacking + math.max(floors[i] - width, 0)
  end
  if lacking <= 0 then return widths end
  local raised = {}
  for i, width in ipairs(widths) do
    raised[i] = spare[i] > 0 and width - lacking * spare[i] / sum_spare or floors[i]
  end
  return raised
end

-- Dense shrink: prose columns first (down to a readable line), then everyone.
local function shrink(minimums, measures, available, padding)
  local floor = minimum_width(MIN_TOKEN_EM, padding)
  local prose_floor = minimum_width(PROSE_MIN_CHARS * 0.55, padding)
  local widths = {}
  for i, minimum in ipairs(minimums) do widths[i] = minimum end
  local deficit = sum(widths) - available
  local tiers = {
    function(i)
      if measures[i].line_chars > PROSE_CHARS then return math.max(widths[i] - prose_floor, 0) end
      return 0
    end,
    function(i) return math.max(widths[i] - floor, 0) end,
  }
  for _, slack_of in ipairs(tiers) do
    if deficit <= 0 then break end
    local slack, sum_slack = {}, 0
    for i = 1, #widths do
      slack[i] = slack_of(i)
      sum_slack = sum_slack + slack[i]
    end
    if sum_slack > 0 then
      local taken = math.min(deficit, sum_slack)
      for i = 1, #widths do widths[i] = widths[i] - taken * slack[i] / sum_slack end
      deficit = deficit - taken
    end
  end
  return widths
end

-- Returns { mode, fractions, content_widths, widths, padding }.
local function layout_columns(columns, available_em)
  local count = #columns
  local measures = measure(columns)
  local available = math.max(available_em, count * minimum_width(MIN_TOKEN_EM, DENSE_PADDING_EM))
  -- A column that would cut a word of its header takes what it lacks from the
  -- others, while there is room.
  local mode, padding, floors
  for _, whole_headers in ipairs({ true, false }) do
    for _, try in ipairs({ { 'fit', PADDING_EM }, { 'dense', DENSE_PADDING_EM } }) do
      if not floors then
        mode, padding = try[1], try[2]
        local minimums = minimums_for(measures, padding, whole_headers)
        if sum(minimums) <= available then floors = minimums end
      end
    end
  end
  local minimums = minimums_for(measures, padding, false)
  local widths = floors and raise(distribute(minimums, measures, available, padding), floors)
    or shrink(minimums, measures, available, padding)
  local total = sum(widths)
  local fractions, content_widths = {}, {}
  for i = 1, count do
    fractions[i] = widths[i] / total
    content_widths[i] = math.max(widths[i] - padding, 0)
  end
  return { mode = mode, fractions = fractions, content_widths = content_widths, widths = widths, total = total, padding = padding }
end

local BREAK_POINT = pandoc.RawInline('latex', '\\discretionary{}{}{}')

local function join_chunks(chunks, make)
  local pieces = {}
  for index, chunk in ipairs(chunks) do
    if index > 1 then table.insert(pieces, BREAK_POINT) end
    table.insert(pieces, make(chunk))
  end
  return pieces
end

-- Inline containers whose children are inlines. `Note` holds blocks and is
-- left alone: footnote bodies are prose in their own right.
local INLINE_CHILDREN = { 'content', 'inlines', 'caption' }

-- `split` returns the chunks of a token that is too long, or nil. Inline
-- code is split too: identifiers and paths in narrow cells are the usual
-- offenders, and each chunk is still escaped by pandoc as Code.
local function map_inlines(inlines, split)
  local result = {}
  for _, inline in ipairs(inlines or {}) do
    if inline.t == 'Str' or inline.t == 'Code' then
      local chunks = split(inline.text)
      if chunks then
        local make = inline.t == 'Str' and pandoc.Str or function(chunk)
          return pandoc.Code(chunk, inline.attr)
        end
        for _, piece in ipairs(join_chunks(chunks, make)) do table.insert(result, piece) end
      else
        table.insert(result, inline)
      end
    else
      if inline.t ~= 'Note' then
        for _, field in ipairs(INLINE_CHILDREN) do
          if type(inline[field]) == 'table' then
            inline[field] = map_inlines(inline[field], split)
          end
        end
      end
      table.insert(result, inline)
    end
  end
  return result
end

local function map_blocks(blocks, split)
  local result = {}
  for _, block in ipairs(blocks or {}) do
    local kind = block.t
    if kind == 'Para' or kind == 'Plain' or kind == 'Header' then
      block.content = map_inlines(block.content, split)
    elseif kind == 'BulletList' or kind == 'OrderedList' then
      local items = {}
      for _, item in ipairs(block.content or {}) do
        table.insert(items, map_blocks(item, split))
      end
      block.content = items
    elseif kind == 'BlockQuote' or kind == 'Div' then
      block.content = map_blocks(block.content, split)
    end
    table.insert(result, block)
  end
  return result
end

-- Outside tables, only very long tokens (URL-like strings, hashes, joined
-- words) get break points: normal prose keeps hyphenation and kerning. The
-- chunks fit a quarter of the text column, so a long token wraps gracefully
-- even in a larger heading face.
local PROSE_LONG_TOKEN = 30
local PROSE_CHUNK_EM = (168 / 25.4) * 72 / 11 / 4

local function split_in_prose(token)
  if utf8_len(token) <= PROSE_LONG_TOKEN then return nil end
  return chunk_token(token, PROSE_CHUNK_EM)
end

local function is_latex()
  return FORMAT:match('latex') ~= nil
end

function Header(header)
  if not is_latex() then return nil end
  header.content = map_inlines(header.content, split_in_prose)
  return header
end

-- A block id at the end of a paragraph or list item (`testo ^id`) is an
-- anchor for links, hidden like in the preview (domain BLOCK_ID_TAIL_RE).
local NOTE_LINKS = os.getenv('DOKU_NOTE_LINKS') == '1'

local function drop_block_id(inlines)
  if not NOTE_LINKS then return false end
  local count = #inlines
  local last = inlines[count]
  if not last or last.t ~= 'Str' or not last.text:match('^%^[%w-]+$') then return false end
  local before = inlines[count - 1]
  if before and before.t ~= 'Space' and before.t ~= 'SoftBreak' then return false end
  inlines:remove(count)
  if before then inlines:remove(count - 1) end
  return true
end

-- Formats \includegraphics reads with LuaLaTeX.
local LATEX_PICTURES = { png = true, jpg = true, jpeg = true, pdf = true }

local function decode_path(src)
  return (src:gsub('%%(%x%x)', function(hex) return string.char(tonumber(hex, 16)) end))
end

local function exists(path)
  local file = io.open(path, 'rb')
  if file then
    file:close()
    return true
  end
  -- On Windows io.open reads the name in the ANSI code page: a name with other
  -- characters is asked of pandoc, which reads it as Unicode.
  return path:find('[\128-\255]') ~= nil and pcall(pandoc.mediabag.fetch, path)
end

-- Whether LuaLaTeX can place the picture at `src`: pictures on the web are
-- left to pandoc; a picture on disk must be there, in a format it reads.
local function latex_can_place(src)
  if src:match('^%a[%w+.-]*:') and not src:match('^%a:[/\\]') then return true end
  local path = decode_path(src:gsub('[?#].*$', ''))
  local extension = (path:match('%.([%w]+)$') or ''):lower()
  if not LATEX_PICTURES[extension] then return false end
  -- A relative path is pandoc's to find in its resource path; an absolute one must exist.
  local absolute = path:match('^/') or path:match('^%a:[/\\]') or path:match('^\\\\')
  return not absolute or exists(path)
end

function Image(image)
  if not is_latex() or latex_can_place(image.src) then return nil end
  local alt = pandoc.utils.stringify(image.caption)
  if alt == '' then alt = decode_path(image.src):match('([^/\\]+)$') or image.src end
  return pandoc.Emph({ pandoc.Str(alt) })
end

-- A paragraph that is only a picture (a canvas, a diagram, an image) starts
-- flush left in the book PDF: the paragraph indent would push a picture as
-- wide as the text band past its right edge.
local function only_picture(inlines)
  local pictures = 0
  for _, el in ipairs(inlines) do
    if el.t == 'Image' then
      pictures = pictures + 1
    elseif el.t ~= 'Space' and el.t ~= 'SoftBreak' then
      return false
    end
  end
  return pictures == 1
end

function Para(para)
  local dropped = drop_block_id(para.content)
  if not is_latex() then return dropped and para or nil end
  if only_picture(para.content) then
    para.content:insert(1, pandoc.RawInline('latex', '\\noindent '))
    return para
  end
  para.content = map_inlines(para.content, split_in_prose)
  return para
end

function Plain(plain)
  local dropped = drop_block_id(plain.content)
  if not is_latex() then return dropped and plain or nil end
  plain.content = map_inlines(plain.content, split_in_prose)
  return plain
end

-- A section break: the preamble's \dokurule (a centred dinkus in the book
-- profile); HTML keeps the stylesheet's rule.
function HorizontalRule()
  if not is_latex() then return nil end
  return pandoc.RawBlock('latex', '\\dokurule')
end

-- Header cells: bold, and in the primary ink for LaTeX (the HTML header
-- colour comes from the stylesheet).
local function strong_cell(cell, latex)
  local blocks = {}
  for _, block in ipairs(cell.contents or {}) do
    if (block.t == 'Plain' or block.t == 'Para') and #block.content > 0 then
      local content = { pandoc.Strong(block.content) }
      if latex then table.insert(content, 1, pandoc.RawInline('latex', '\\color{dokuink}')) end
      block.content = content
    end
    table.insert(blocks, block)
  end
  cell.contents = blocks
  return cell
end

local function make_cells_breakable(cell, content_width)
  cell.contents = map_blocks(cell.contents, function(token)
    return chunk_token(token, content_width)
  end)
  return cell
end

function Table(tbl)
  -- Pandoc < 2.10 exposes the legacy Table type, which has no column specs.
  if type(tbl.colspecs) ~= 'table' then return nil end
  local ncols = #tbl.colspecs
  if ncols == 0 then return nil end

  local columns = {}
  for i = 1, ncols do columns[i] = { header = '', cells = {} } end
  for _, row in ipairs(tbl.head.rows or {}) do
    for i, cell in ipairs(row.cells) do
      if i <= ncols then
        local t = cell_text(cell)
        if utf8_len(t) > utf8_len(columns[i].header) then columns[i].header = t end
      end
    end
  end
  for _, body in ipairs(tbl.bodies) do
    for _, row in ipairs(body.body or {}) do
      for i, cell in ipairs(row.cells) do
        if i <= ncols then table.insert(columns[i].cells, cell_text(cell)) end
      end
    end
  end

  local layout = layout_columns(columns, A4_TABLE_WIDTH_EM)
  local latex = is_latex()

  -- Header cells in bold; cells in LaTeX get break points when a token is
  -- wider than its column (always in dense mode, never needed in fit mode
  -- except as a safety net for glyph-width estimates).
  local head_rows = {}
  for _, row in ipairs(tbl.head.rows or {}) do
    local cells = {}
    for i, cell in ipairs(row.cells) do
      cell = strong_cell(cell, latex)
      if latex and layout.content_widths[i] then cell = make_cells_breakable(cell, layout.content_widths[i]) end
      table.insert(cells, cell)
    end
    row.cells = cells
    table.insert(head_rows, row)
  end
  tbl.head.rows = head_rows

  if latex then
    local bodies = {}
    for _, body in ipairs(tbl.bodies) do
      local rows = {}
      for _, row in ipairs(body.body or {}) do
        local cells = {}
        for i, cell in ipairs(row.cells) do
          if layout.content_widths[i] then cell = make_cells_breakable(cell, layout.content_widths[i]) end
          table.insert(cells, cell)
        end
        row.cells = cells
        table.insert(rows, row)
      end
      body.body = rows
      table.insert(bodies, body)
    end
    tbl.bodies = bodies
  end

  -- Column widths. LaTeX applies the fraction to the content width (the
  -- padding is \tabcolsep), HTML to the full cell width.
  if latex then
    local content_total = 0
    for i = 1, ncols do content_total = content_total + (layout.widths[i] - layout.padding) end
    for i = 1, ncols do
      local align = tbl.colspecs[i][1]
      tbl.colspecs[i] = { align, (layout.widths[i] - layout.padding) / content_total }
    end
  else
    for i = 1, ncols do
      local align = tbl.colspecs[i][1]
      tbl.colspecs[i] = { align, layout.fractions[i] }
    end
  end

  -- The mode travels on a wrapping Div: HTML renders it as a classed <div>
  -- the stylesheet keys on; for LaTeX a dense table gets the tight cell
  -- padding (\tabcolsep, 0.35em of the table font) around it.
  if latex then
    if layout.mode == 'dense' then
      return pandoc.Div({
        pandoc.RawBlock('latex', '\\begingroup\\setlength{\\tabcolsep}{3.6pt}'),
        tbl,
        pandoc.RawBlock('latex', '\\endgroup'),
      }, pandoc.Attr('', {}))
    end
    return tbl
  end
  local classes = { 'doku-table', 'doku-table--' .. layout.mode }
  return pandoc.Div({ tbl }, pandoc.Attr('', classes))
end

-- Task-list items: pandoc keeps ☐ / ☒ as the first inline of the item. The
-- HTML writer would turn them into <input type="checkbox">, which prints as a
-- bare form control; a span styled like the preview's check box is used
-- instead. LaTeX keeps pandoc's $\square$/$\boxtimes$, redrawn by the preamble.
local function replace_task_box(item)
  local first = item[1]
  if not first or (first.t ~= 'Plain' and first.t ~= 'Para') then return item end
  local inlines = first.content
  local marker = inlines[1]
  if not marker or marker.t ~= 'Str' then return item end
  local checked
  if marker.text == '\226\152\144' then checked = false end -- ☐
  if marker.text == '\226\152\146' then checked = true end  -- ☒
  if checked == nil then return item end
  local html = checked
    and '<span class="doku-task doku-task--checked" aria-hidden="true"></span>'
    or '<span class="doku-task" aria-hidden="true"></span>'
  inlines[1] = pandoc.RawInline('html', html)
  first.content = inlines
  item[1] = first
  return item
end

local function is_task_item(item)
  local first = item[1]
  if not first or (first.t ~= 'Plain' and first.t ~= 'Para') then return false end
  local marker = first.content[1]
  return marker ~= nil and marker.t == 'Str'
    and (marker.text == '\226\152\144' or marker.text == '\226\152\146')
end

function BulletList(list)
  if is_latex() then return nil end
  local all_tasks = #list.content > 0
  for _, item in ipairs(list.content) do
    if not is_task_item(item) then all_tasks = false end
  end
  if not all_tasks then return nil end
  local items = {}
  for _, item in ipairs(list.content) do table.insert(items, replace_task_box(item)) end
  list.content = items
  return pandoc.Div({ list }, pandoc.Attr('', { 'doku-task-list' }))
end

-- Emphasis in the web/print PDF. The bundled fonts have no italic face:
-- the preview (Chromium) slants the roman face, WeasyPrint would print it
-- upright. Each word of the emphasis becomes an inline box that the print
-- stylesheet skews like Chromium's synthetic italic; spaces stay outside the
-- boxes, so lines still break between words.
function Emph(emph)
  if is_latex() then return nil end
  return pandoc.Emph(pandoc.walk_inline(pandoc.Span(emph.content), {
    Str = function(str)
      return pandoc.Span({ str }, pandoc.Attr('', { 'doku-slant' }))
    end,
  }).content)
end

-- Links between notes (PRD V2.5.2). Pandoc marks `[[...]]` as a link titled
-- "wikilink"; a relative link to a Markdown file is a note link too. Each
-- becomes its visible text in a `doku-note-link` span (styled like a link in
-- the web PDF, plain text in the book PDF), with the preview's label: the
-- alias, else "Nota › Titolo". The `!` of an embed is dropped.
local NOTE_EXTENSIONS = { md = true, markdown = true, mdown = true }

local function is_note_href(href)
  if href:match('^%a[%w+.-]*:') or href:sub(1, 1) == '#' then return false end
  local path = href:gsub('[#?].*$', '')
  local extension = path:match('%.([%w]+)$')
  return extension ~= nil and NOTE_EXTENSIONS[extension:lower()] == true
end

local function wikilink_label(link)
  local written = pandoc.utils.stringify(link.content)
  if written ~= link.target then return link.content end
  local note, anchor = link.target:match('^([^#]*)#(.*)$')
  if not note then return link.content end
  if anchor:sub(1, 1) == '^' or anchor == '' then return { pandoc.Str(note) } end
  return { pandoc.Str(note .. ' \226\128\186 ' .. anchor) }
end

local function note_span(content)
  return pandoc.Span(content, pandoc.Attr('', { 'doku-note-link' }))
end

function Inlines(inlines)
  if not NOTE_LINKS then return nil end
  local out = pandoc.List()
  local changed = false
  for _, el in ipairs(inlines) do
    if el.t == 'Link' and el.title == 'wikilink' then
      local previous = out[#out]
      if previous and previous.t == 'Str' and previous.text:sub(-1) == '!' then
        if #previous.text == 1 then out:remove(#out) else previous.text = previous.text:sub(1, -2) end
      end
      out:insert(note_span(wikilink_label(el)))
      changed = true
    elseif el.t == 'Link' and is_note_href(el.target) then
      out:insert(note_span(el.content))
      changed = true
    else
      out:insert(el)
    end
  end
  if changed then return out end
  return nil
end

-- A book (PRD V2.18, DOKU_BOOK=1): every chapter (an H1) opens a new page in
-- the book PDF (the web PDF breaks pages in CSS), and the chapters listed in
-- the tag index carry their page number: `\pageref` in LaTeX, a
-- `doku-page-ref` class that the book stylesheet completes with
-- `target-counter` in WeasyPrint.
local BOOK = os.getenv('DOKU_BOOK') == '1'

local function with_page_refs(block)
  return pandoc.walk_block(block, {
    Link = function(link)
      local id = link.target:match('^#(doku%-note%-%d+)$')
      if not id then return nil end
      if is_latex() then
        return { link, pandoc.RawInline('latex', ', \\pageref{' .. id .. '}') }
      end
      link.classes:insert('doku-page-ref')
      return link
    end,
  })
end

-- Formulas, in the note and in its front matter (title, author, date).
local DISPLAY_ENVIRONMENTS = { align = true, gather = true, multline = true, equation = true, alignat = true, flalign = true }

-- The formulas LaTeX may draw, dollars included, one per record (ASCII 30), in the file DOKU_LATEX_FORMULAS.
local function latex_formulas()
  local found = {}
  local path = os.getenv('DOKU_LATEX_FORMULAS')
  local file = path and path ~= '' and io.open(path, 'rb')
  if not file then return found end
  for source in file:read('a'):gmatch('[^\30]+') do found[source] = true end
  file:close()
  return found
end

local function escape_html(s)
  return (s:gsub('[&<>"]', { ['&'] = '&amp;', ['<'] = '&lt;', ['>'] = '&gt;', ['"'] = '&quot;' }))
end

local function trim(s)
  return (s:gsub('^%s+', ''):gsub('%s+$', ''))
end

local drawn = is_latex() and latex_formulas() or {}

local function Formula(math)
  local source = trim(math.text)
  local display = math.mathtype == 'DisplayMath'
  if not is_latex() then
    return pandoc.RawInline('html', '<span class="doku-math" data-display="' .. (display and '1' or '0') .. '">'
      .. escape_html(source) .. '</span>')
  end
  local marker = display and '$$' or '$'
  local written = marker .. source .. marker
  -- A blank line ends a paragraph for LaTeX, in a formula too.
  if not drawn[written] then return pandoc.Code((written:gsub('\n%s*\n', '\n'))) end
  -- LaTeX has an \empty of its own, which prints nothing.
  source = source:gsub('\n%s*\n', '\n'):gsub('\\empty%f[%A]', '\\emptyset')
  -- A comment at the end would take the rest of the line with it.
  if source:find('%%[^\n]*$') then source = source .. '\n' end
  local environment = display and source:match('^\\begin{(%a+)%*?}')
  if environment and DISPLAY_ENVIRONMENTS[environment] then return pandoc.RawInline('latex', source) end
  return pandoc.Math(math.mathtype, source)
end

function Pandoc(doc)
  -- The title of the file is plain text: a formula in it stays as its source.
  if not is_latex() and doc.meta.title and not doc.meta.pagetitle then
    doc.meta.pagetitle = pandoc.utils.stringify(doc.meta.title)
  end
  if not BOOK then return doc end
  local blocks = pandoc.List()
  local in_index = false
  for _, block in ipairs(doc.blocks) do
    if block.t == 'Header' and block.level == 1 then
      in_index = block.classes:includes('doku-book-index')
      if is_latex() then blocks:insert(pandoc.RawBlock('latex', '\\clearpage')) end
      blocks:insert(block)
    elseif in_index then
      blocks:insert(with_page_refs(block))
    else
      blocks:insert(block)
    end
  end
  doc.blocks = blocks
  return doc
end

-- The formulas come second, so every rule above still sees Math.
return {
  {
    Header = Header, Image = Image, Para = Para, Plain = Plain, HorizontalRule = HorizontalRule, Table = Table,
    BulletList = BulletList, Emph = Emph, Inlines = Inlines, Pandoc = Pandoc,
  },
  { Math = Formula },
}
