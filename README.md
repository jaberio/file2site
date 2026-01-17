![MIT License](https://img.shields.io/badge/license-MIT-green.svg)

# File2Site

A zero-config CLI that turns a single Markdown, HTML, JSON, or YAML file into a beautiful live website.

## Quick Start

```bash
npx file2site README.md
```

## What it does

- Starts a local server on a random available port
- Renders Markdown with GitHub-flavored features, syntax highlighting, and a table of contents
- Renders JSON and YAML with syntax highlighting
- Auto-reloads instantly on file saves
- Opens your browser automatically (disable with `--no-open`)

## CLI

```bash
file2site <file>
```

Options:

- `--port <number>`: use a specific port
- `--no-open`: disable auto-open
- `--export`: output a static HTML file and exit

## Use Cases

- Polished docs preview without configuration
- Quick landing page from a single markdown file
- Sharing a single HTML prototype without setting up a framework
- README walkthroughs that look production-ready

## Non-Goals

- Multiple pages
- Themes or configuration files
- Framework integration
- Hosting, accounts, or deployment features

## Notes

- `--export` writes `file.html` for Markdown inputs and `file.html.file2site.html` for HTML inputs to avoid overwriting.
- Supported input extensions: `.md`, `.html`, `.json`, `.yaml`, `.yml`.

## License

MIT
