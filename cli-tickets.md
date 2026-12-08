# /cli tickets

Source of truth: `CLI.md`. Each ticket is a small, reviewable chunk; do them in order, one at a time. Sizes: S (about an hour), M (half a day), L (a day).

Global rules (every ticket): TypeScript, no new dependencies except Vitest in CLI-01, no copy changes, output is text only (no `innerHTML`, no `eval`, no network), tokens-only styling, tests written with the code, build/lint/typecheck/tests green before finishing.

## Order

| ID | Title | Size | Depends on |
|---|---|---|---|
| CLI-01 | Setup, types, streams, registry skeleton | S | none |
| CLI-02 | Lexer | M | 01 |
| CLI-03 | Parser and syntax errors | M | 02 |
| CLI-04 | Virtual filesystem core | M | 01 |
| CLI-05 | Portfolio data to files | S | 04 |
| CLI-06 | Expander (params, quotes, globs, `$(...)`) | M | 02, 04 |
| CLI-07 | Executor (pipes, lists, subshells, redirects) | L | 03, 04, 06 |
| CLI-08 | Heredoc | S | 07 |
| CLI-09 | Text commands: cat, head, tail, wc, sort, uniq, cut, echo, grep | M | 07 |
| CLI-10 | ls, tree, find | M | 05, 07 |
| CLI-11 | Shell builtins and generated help/man | M | 07 |
| CLI-12 | /tmp commands and permissions | S | 07 |
| CLI-13 | Portfolio commands and easter eggs | S | 05, 11 |
| CLI-14 | Terminal component and output rendering | M | 07 |
| CLI-15 | Line editing, history, keybindings | M | 14 |
| CLI-16 | Tab completion | S | 15, 04 |
| CLI-17 | Boot MOTD, polish, reduced motion | S | 14 |
| CLI-18 | Mobile input and toolbar | S | 15 |
| CLI-19 | Route, lazy chunk, rewrite, entry links, cleanup | M | 14 |
| CLI-20 | Docs and final QA | S | all |

---

## Stage 1: shell core (no UI)

### CLI-01: Setup, types, streams, registry skeleton
**Goal:** the foundations everything else plugs into.
- Create `src/cli/` with the module layout from `CLI.md` (lexer, parser, expand, exec, fs, commands, complete, render).
- Install and configure Vitest (only new dependency) with a `test` script.
- Define the command contract `(ctx) => Promise<number>`, `ctx = { args, stdin, stdout, stderr, env, cwd, fs, isTTY }`.
- Async stream primitive (readable/writable pair with line-level helpers) and a registry (`name, handler, usage, flags, description`).
**Done when:** a trivial `echo`-like command registered in the registry runs in a unit test and its output is read from a stream.

### CLI-02: Lexer
**Goal:** turn a line into tokens.
- Words with single quotes (literal), double quotes, backslash escapes, `#` comments, whitespace splitting.
- Operator tokens: `|`, `||`, `&&`, `;`, `(`, `)`, `>`, `>>`, `<`, `<<`, newline.
- Keep quote information on word parts so the expander can tell quoted from unquoted text.
- Unterminated quote returns a typed error (`unexpected EOF while looking for matching '"'`).
**Done when:** tests cover `echo "a  b" 'c $HOME' d\ e`, adjacent quoted/unquoted pieces, every operator, comments, and the unterminated-quote error.

### CLI-03: Parser and syntax errors
**Goal:** tokens to an AST.
- Grammar: simple commands with redirections, pipelines, lists with `&&`, `||`, `;`, and parenthesized subshells.
- Bash-style syntax errors: `syntax error near unexpected token '|'`, missing redirect target, unmatched `(`/`)`, empty command around operators. Status 2.
**Done when:** AST snapshot tests for each construct and tests for a leading `|`, `a ||`, `( ls`, `> `, `echo > | cat`.

### CLI-04: Virtual filesystem core
**Goal:** an in-memory tree.
- Nodes with type, mode, size, mtime; path resolution (`.`, `..`, `~`, absolute and relative); `cwd` support; directory listing; file read.
- Only `/tmp` is writable; everywhere else returns `Permission denied` / `Read-only file system` errors in bash wording.
- Create/overwrite/append/remove inside `/tmp`.
**Done when:** unit tests for path resolution edge cases, read-only enforcement and `/tmp` writes.

### CLI-05: Portfolio data to files
**Goal:** the portfolio as a filesystem, with no duplicated copy.
- Generate `~/about.md`, `~/contact.md`, `~/projects/<slug>.md`, `~/checkpoints/<yyyy>-<slug>.md`, `~/.bashrc`, `~/.noor`, `~/art/README`, `/etc/motd`, `/etc/passwd`, and `/usr/bin/<command>` from the registry.
- One renderer per file kind (title line, key fields, description, tags, links) fed by the existing typed project/checkpoint data and existing about/contact text. Sizes from content length; mtimes from data dates.
**Done when:** changing a field in the source data changes the generated file in a test; no copy is hard-coded in `src/cli/`.

### CLI-06: Expander
**Goal:** all expansions before execution.
- Order: tilde, `$VAR`, `${VAR}`, `$?`, command substitution `$(...)` (via an executor callback), globs `* ? [..]` against the VFS (no match stays literal), quote removal.
- Single quotes literal; double quotes expand `$` only; word splitting on unquoted results.
**Done when:** tests for `echo ~ ~/x`, `echo "$HOME" '$HOME'`, `echo $?`, `echo $(echo $(pwd))`, `ls projects/*.md`, a non-matching glob, and quoted globs staying literal.

### CLI-07: Executor
**Goal:** run the AST.
- Pipelines start all stages concurrently and connect streams; early-closing consumers (`head`) end producers; output line cap and cancellation support (for Ctrl+C).
- `&&`, `||`, `;`, subshells with copied env/cwd (no leakage out), redirections `>`, `>>`, `<` applied left to right, exit statuses (0, 1, 2, 126, 127, 130) and `$?`.
- State-changing builtins (`cd`, `export`, `unset`, `exit`) only affect the shell outside pipelines and subshells.
- Register minimal `echo`, `true`, `false`, `pwd`, `cd`, `export`, `unset`, `exit` to exercise this.
**Done when:** tests for `false || echo yes`, `true && echo yes`, `false && echo no; echo after`, `(cd projects && pwd); pwd`, `echo hi > /tmp/a && cat /tmp/a`, `echo more >> /tmp/a`, `ls | head -1` not hanging, and command-not-found returning 127.

### CLI-08: Heredoc
**Goal:** `<<DELIM`.
- Collect lines until the delimiter, feed as stdin; quoted delimiter disables expansion in the body; works in pipelines.
**Done when:** tests for a basic heredoc, a quoted delimiter, and a heredoc feeding `grep`.

---

## Stage 2: commands

### CLI-09: Text commands
**Goal:** the filters that make pipes useful.
- `cat -n`, `head -n`, `tail -n`, `wc -l -w -c`, `sort -r -n -u`, `uniq -c`, `cut -d -f`, `echo -n -e`, `grep -i -n -v -r -c` (JS regex; `file:line:` prefixes with multiple files; match highlighting only when stdout is a TTY).
- Each reads stdin when given no file, and reports errors in the real format (`cat: nope: No such file or directory`).
**Done when:** tests for `cat projects/*.md | grep -i docker | wc -l`, `sort | uniq -c`, `cut -d' ' -f2`, grep with multiple files, and every error message.

### CLI-10: ls, tree, find
**Goal:** the formatting-heavy trio.
- `ls -l -a -h -R -1`: aligned long format (mode, links, owner, size, date, name), columns fitted to terminal width on a TTY, one per line when piped, directories bold.
- `tree -a -L`: box-drawing characters and the "N directories, M files" summary line.
- `find` with `-name -iname -type -maxdepth`.
**Done when:** snapshot tests for each format, TTY vs piped `ls`, and `find . -name "*.md" | sort`.

### CLI-11: Shell builtins and generated help
**Goal:** the shell's own commands and discoverability.
- `env`, `export`, `unset`, `history`, `clear`, `which`/`type`, `date`, `uname -a`, `hostname`, `whoami`.
- `help`, `man <cmd>` (NAME, SYNOPSIS, DESCRIPTION, flags) and `<cmd> --help`, all generated from the registry metadata; `which` and `/usr/bin` read the same registry.
**Done when:** adding a command to the registry makes it appear in `help`, `man`, `which` and `/usr/bin` with no other change (tested).

### CLI-12: /tmp commands and permissions
**Goal:** a small playground.
- `touch`, `mkdir -p`, `rm -r`, all limited to `/tmp`; anything else is refused with the correct bash-style error.
**Done when:** tests for creating, removing and refusing outside `/tmp`, and `rm file-outside-tmp` failing with status 1.

### CLI-13: Portfolio commands and easter eggs
**Goal:** the personality.
- `about` (neofetch-style summary from data), `open <file|url>` (new tab), `git log` / `git log --oneline` (checkpoints as commits, newest first) and a harmless `git status`.
- `sudo ...` sudoers refusal, `rm -rf /` "dangerous to operate recursively" refusal, `ls -a` showing `.noor` with a short line and placeholder ASCII art.
**Done when:** tests for each output and exit status.

---

## Stage 3: terminal UI

### CLI-14: Terminal component and output rendering
**Goal:** a working terminal on screen.
- Prompt `saad@portfolio:~/path$`, block caret, output region as `role="log"` + `aria-live="polite"`, input labelled, focus on load.
- Render a small SGR subset (bold, dim, underline, inverse) as spans, detect URLs and make them clickable, strictly text rendering (no HTML injection).
- Scrollback cap (about 2000 lines), stick to bottom unless the user scrolled up.
**Done when:** you can type a command, run it through the shell, and read formatted output, with a test that HTML in file content is shown literally.

### CLI-15: Line editing, history, keybindings
**Goal:** it feels like a shell.
- Left/right, Home/End, `Ctrl+A/E/U/K/W`, optional `Alt+B/F`; Up/Down history (in memory); `Ctrl+C` (prints `^C`, new prompt, cancels running command, `$?` = 130); `Ctrl+L`; `Ctrl+D` on an empty line exits.
**Done when:** unit tests for the line-buffer operations and a manual check of each key.

### CLI-16: Tab completion
**Goal:** completion for commands and paths.
- First word completes command names; later words complete paths from the VFS; single match completes, several show the common prefix, double Tab lists candidates. A trie or any simple structure.
**Done when:** tests for each case, including paths with `~` and `..`.

### CLI-17: Boot MOTD, polish, reduced motion
**Goal:** the first impression and the finish.
- Short MOTD from `/etc/motd`, skippable by any key; token-only colors (luminance, bold, underline, inverse; no red/green); JetBrains Mono; grain overlay on top; caret blink steady and boot skipped under `prefers-reduced-motion`.
**Done when:** it looks consistent with the main site in dark and light.

### CLI-18: Mobile input and toolbar
**Goal:** usable on a phone.
- Hidden real `<input>` so the soft keyboard works; small toolbar with Tab, Ctrl, Esc, up, down; selection and copy of output work.
**Done when:** verified on a phone-sized viewport with touch input.

---

## Stage 4: route and wrap-up

### CLI-19: Route, lazy chunk, rewrite, entry links, cleanup
**Goal:** ship it as `/cli`.
- Lazy-loaded chunk with the existing router (or a minimal History API switch, including back/forward); add the SPA rewrite in `vercel.json` if missing.
- Entry link in nav or footer and a console-message mention; `exit` / `Ctrl+D` returns to `/`.
- The route must not load or mount GSAP, ScrollTrigger, Lenis, Dither or the custom cursor; leaving the main site must kill triggers and destroy Lenis so nothing leaks into the terminal.
**Done when:** a direct visit to `/cli` works on the deployed host, `/` is unaffected, and the `/cli` chunk is separate (report its size).

### CLI-20: Docs and final QA
**Goal:** close it out.
- Add `CLI.md` to the source-of-truth line in `AGENTS.md`; add the one-line `/cli` note to `DESIGN.md`.
- Walk the acceptance list in `CLI.md` section 10 and report anything that fails.
**Done when:** all section 10 items pass or are listed as known gaps.
