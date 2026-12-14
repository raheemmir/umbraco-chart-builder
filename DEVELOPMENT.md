# Developing Chart Builder

How to build, test and release Chart Builder. For using it in an Umbraco site, see [README.md](README.md); for adding it to a site and keeping it updated, see [INSTALLING.md](INSTALLING.md).

## Prerequisites

* Node 20 or later.
* The .NET 8 and .NET 10 SDKs (the packages target Umbraco 13 on .NET 8 and Umbraco 17 on .NET 10).
* A trusted ASP.NET Core development certificate, for the Umbraco 17 test site's HTTPS: `dotnet dev-certs https --trust`.
* Chromium for Playwright: `npx playwright install chromium`.

```bash
npm install
```

## Everyday commands

| Command | What it does |
|---|---|
| `npm run dev` | Serves the playground pages and opens `playground/editor.html`. Changes in `src/` show immediately. `playground/website.html` shows the website script. |
| `npm run build` | Builds the front end into `dist/umbraco13/` and `dist/umbraco17/`. |
| `npm run package` | Builds, runs the C# tests, and packs `artifacts/nuget/ChartBuilder.Umbraco.13.x.nupkg` and `17.x.nupkg` (see *Releasing*). |
| `npm run fixture:chart-value` | Regenerates the saved-chart example shared by the JavaScript and C# tests, after a format change. |

## Testing

There are three layers. Run the first two all the time; run the third before a release, or after changing anything Umbraco-specific (adapters, manifests, C#).

| Command | Layer | What it checks | Needs | Time |
|---|---|---|---|---|
| `npm test` | Unit | Parsing, the saved format, chart config, colours (Vitest, `tests/unit/`), and the C# reader (xUnit, `dotnet/ChartBuilder.Umbraco.Tests/`) | Node, .NET | seconds |
| `npm run test:browser` | Browser | The editor and the website script in Chromium, on the playground pages (Playwright, `tests/browser/`). Starts the dev server itself. | Node | seconds |
| `npm run test:umbraco` | Umbraco | The real packages inside real Umbraco 13 and 17 sites (Playwright, `tests/umbraco/`) | Node, .NET | minutes |

`npm run test:unit` and `npm run test:dotnet` run the two halves of `npm test` on their own.

### How the Umbraco tests work

`npm run test:umbraco` needs no setup. Its global setup (`tests/umbraco/harness/`):

1. **Creates the test sites on the first run** in `.test-sites/` (ignored by git): a SQLite Umbraco 13 and Umbraco 17 site from the official templates, with a generated admin password in `.test-sites/credentials.json`, a `nuget.config` pointing at the locally built packages, and the Delivery API turned on. Each run also sets `Umbraco:CMS:Hosting:Debug` to `false`, as on UAT and production sites, so Umbraco 13 combines and minifies package scripts the way it does there. The templates are installed into `.test-sites/templates/`, so your global `dotnet new` templates are left alone.
2. **Packs the current code** as uniquely versioned local packages (for example `17.0.0-beta.3.local.20261214093000`) and installs them into the sites, exactly as a project would with `dotnet add package`. A unique version means NuGet never serves a stale build.
3. **Starts both sites** (Umbraco 13 on http://localhost:44301, Umbraco 17 on https://localhost:44353) and waits until they answer. If something else is already using a port, it stops with a clear message.
4. **Runs the tests**, then stops the sites.

Each Umbraco version is one test file of named steps that run in order: the editor is registered, the Data Type settings, creating document types and blocks, pasting and editing, saving, reopening, publishing, the website, the typed `ChartValue`, the Delivery API. If a step fails, the later ones are skipped.

| Command | What it does |
|---|---|
| `npm run test:umbraco` | Both versions. |
| `npm run test:umbraco:13`, `npm run test:umbraco:17` | One version. |
| `npm run test:umbraco:reset` | Deletes `.test-sites/` and the locally built package versions from the NuGet cache. The next run starts from scratch. |
| `npx playwright show-report playwright-report/umbraco` | Opens the report of the last run: each step, a screenshot of the published page, and a trace (screenshots, network, console) for any failure. |

Site logs are in `.test-sites/logs/`. Settings such as ports and URLs are in `tests/umbraco/harness/config.mjs`.

What the Umbraco tests cover, last run on 2026‑12‑14 with the latest Umbraco 13 and 17 templates (SQLite):

| | Umbraco 13 | Umbraco 17 |
|---|---|---|
| Installed as | NuGet package 13.0.0-beta.3 | NuGet package 17.0.0-beta.3 |
| Listed in the property editor picker | ✔ | ✔ |
| Backoffice works with `Debug` off (Umbraco 13 combines and minifies package scripts) | ✔ | ✔ |
| Colour palette and custom colours settings; picking a colour per series | ✔ | ✔ |
| Chart drawn on the Block Grid canvas; clicking it opens the block | ✔ | ✔ |
| Chart drawn on the Block List canvas | not tested | ✔ |
| Same saved JSON | ✔ | ✔ |
| Choosing a label position (*Below*); saved as `labelPosition` and shown again on reopen | ✔ | ✔ |
| Save → reload → reopen, direct property and Block List/Grid dialogs | ✔ | ✔ |
| 5,000 rows | ✔ | ✔ |
| Opening doesn't change the value or mark the page dirty | ✔ | ✔ |
| Website draws every chart in the saved colours (`Html.ChartBuilderAsync`, `<chart-builder>`) | ✔ | ✔ |
| Typed `ChartValue` in templates; Delivery API returns a JSON object | ✔ | ✔ |
| `Html.ChartBuilderAssets()` in `<head>`: stylesheet and script once per page, with `?v=<package version>` | ✔ | ✔ |

Read-only mode is covered by the browser tests, but it hasn't been tested inside either backoffice.

## Releasing

Chart Builder isn't published to a package server. Each release is two `.nupkg` files, one per Umbraco version, that sites keep in their own repositories; [INSTALLING.md](INSTALLING.md) covers the site side.

### Version numbers

Both packages are built from the same code. Their versions start with the Umbraco major version, so it's obvious which file goes with which site, and the rest is Chart Builder's own version:

```
13 . 0 . 0 - beta.3
│    │   │   └─ prerelease: "not final yet" (empty for a final release)
│    │   └───── patch: increase for fixes
│    └───────── minor: increase for new features (patch goes back to 0)
└────────────── Umbraco major version: 13 or 17
```

The minor, patch and prerelease parts are set once for both packages, in [dotnet/Directory.Build.props](dotnet/Directory.Build.props):

```xml
<ChartBuilderMinorVersion>0</ChartBuilderMinorVersion>
<ChartBuilderPatchVersion>0</ChartBuilderPatchVersion>
<ChartBuilderPrerelease>beta.3</ChartBuilderPrerelease>
```

| Settings (minor, patch, prerelease) | Umbraco 13 package | Umbraco 17 package |
|---|---|---|
| 0, 0, `beta.1` | 13.0.0-beta.1 | 17.0.0-beta.1 |
| 0, 0, `beta.2` | 13.0.0-beta.2 | 17.0.0-beta.2 |
| 0, 0, `beta.3` | 13.0.0-beta.3 | 17.0.0-beta.3 |
| 0, 0, empty | 13.0.0 | 17.0.0 |
| 0, 1, empty | 13.0.1 | 17.0.1 |
| 1, 0, empty | 13.1.0 | 17.1.0 |

`npm run package` also writes the version into the packaged `package.manifest` and `umbraco-package.json`, which the backoffice shows under *Settings → Packages*. The same file holds the package metadata (authors, description, tags).

The current plan: `beta.1` was tried on a real Umbraco 13 site, `beta.2` adds what that showed, and `beta.3` fixes the Umbraco 13 backoffice with `Debug` off; further betas if needed, then 13.0.0 and 17.0.0 are the first final release.

Every build given to a site needs a new version, even a test build. NuGet caches packages by version on every machine, so a reused version leaves some machines with the old contents.

This version is unrelated to the saved chart's `"version": 1`, which is the version of the stored JSON format and only changes if that format changes ([README §3](README.md#stored-value)).

### Steps

1. Run `npm test`, `npm run test:browser` and `npm run test:umbraco`.
2. Set the new version in `dotnet/Directory.Build.props`.
3. Add a section for it at the top of [CHANGELOG.md](CHANGELOG.md): what changed, and anything a site has to do.
4. Run `npm run package`. It builds the front end, runs the C# tests and writes both packages to `artifacts/nuget/` (emptied first, so it only holds this release). It ends by printing the exact commands for steps 6 and 7.
5. Commit and push.
6. Tag the commit with both package versions, and push the tags:
   ```bash
   git tag v13.0.0-beta.3 && git tag v17.0.0-beta.3
   ```
   ```bash
   git push origin v13.0.0-beta.3 v17.0.0-beta.3
   ```
7. Create a GitHub Release for each tag, with its one `.nupkg` attached, so a site's developer downloads exactly the file for their Umbraco version. Either use the commands `npm run package` printed (they need the [GitHub CLI](https://cli.github.com/), `gh`), or on GitHub: *Releases → Draft a new release*, choose the tag, paste the CHANGELOG section, attach the file, and tick *Set as a pre-release* for a beta.
8. Update each site as described in [INSTALLING.md](INSTALLING.md#updating-to-a-new-version).

### Trying a change in a real site before releasing

Set a prerelease that hasn't been used (`beta.4`), run `npm run package`, and install that file in a branch of the site. If the change needs more work, the next attempt is `beta.5`. The Umbraco test harness does the same automatically, stamping each build with a unique `.local.<timestamp>` version.

## Repository layout

The source folders are named after what you see in the backoffice.

| You see | Code | What it does |
|---|---|---|
| **Data** panel: parsing the pasted text | `src/parsing/` | `parse-table.js` splits the text into rows and named columns.<br>`parse-number.js` reads one cell, e.g. `$(2,100)` → −2100 (see below).<br>`write-cell.js` does the reverse, so a saved chart reopens as the same table.<br>`classify-columns.js` decides which columns are numeric and explains rejected cells.<br>`parse-spreadsheet.js` puts these together and checks the header row.<br>`convert-to-tab-separated.js` turns a CSV file, or the table editor's grid, into the same tab-separated text.<br>`number-format.js` defines the accepted format: dollars, comma thousands, dot decimals, missing-value markers.<br>`text.js` holds small character helpers. |
| **Chart** panel choices | `src/settings/` | `default-settings.js` holds the defaults.<br>`chart-type.js` implements *Bars*, *Lines* and *Bars + line*.<br>`colors.js` holds the built-in palette and gives each series its colour.<br>`series-settings.js` keeps series settings when data is re-pasted.<br>`update-setting.js` maps each control to the change it makes. |
| The value Umbraco saves | `src/settings/chart-value.js`, `src/settings/saved-value.js` | `chart-value.js` defines and reads the stored chart JSON; the website uses only this, so it never loads the spreadsheet parser.<br>`saved-value.js` converts between that chart and the editor's settings: it writes the chart from the pasted table, and rebuilds the table when a chart is reopened. |
| **Preview**, and the published figure | `src/rendering/` | `render-model.js` turns a saved chart into what gets drawn (shown series, axes, units).<br>`chart-figure.js` renders the title, chart, screen-reader table and source.<br>`chart-builder.css` styles them. |
| The chart itself | `src/chart/` | `chart-options.js` builds the Chart.js config: the one function behind the backoffice preview and the website.<br>`chart-style.js` holds every visual number (bar width, line thickness, fonts, tooltip).<br>`chart-theme.js` reads the `--chart-*` CSS properties.<br>`format-value.js` formats `$15K` and `4.5%`.<br>`contrast-text.js` picks white or dark text for labels inside bars.<br>`chart-canvas.js` draws, updates and removes a chart with whichever Chart.js it is given; `bundled-chart.js` is the bundled Chart.js (bar and line). |
| The editor | `src/editor/` | `chart-builder-editor.js` is the `<chart-builder-editor>` custom element (value, config, read-only, events).<br>Each panel has its own module: `data-panel.js`, `chart-panel.js`, `series-list.js` (display, colour and the *Labels* menu per series), `menus.js` (closing the colour and *Labels* menus after a click on an option, Enter, Escape or a click outside), `highlight.js` (the brief light-up after a paste or import), `preview-panel.js`.<br>The Data panel's sources are `csv-import.js` (*Import CSV*), and `table-editor.js` with `table-grid.js` (*Edit as table*).<br>`editor-markup.js` holds the static HTML; each control's `data-setting` names the setting it changes.<br>`editor-config.js` reads the Data Type settings (palette, custom colours). |
| The chart on the Block List or Block Grid canvas | `src/editor/chart-preview.js` | `<chart-builder-preview>`: the chart without the editor. The adapters show it on the canvas. |
| The website | `src/website/` | `chart-builder-api.js` is `window.ChartBuilder`: drawing, the before-render event and hooks.<br>`website-renderer.js` builds `chart-builder.js` (Chart.js included); `website-renderer-page-chartjs.js` builds `chart-builder.no-chartjs.js` (uses the page's Chart.js). |

Elsewhere in the repository:

* `dotnet/ChartBuilder.Umbraco/` is the Umbraco 17 package (a Razor Class Library, .NET 10):
  * `PropertyEditors/`: the `ChartBuilder` data editor (stores JSON) and the value converter (typed model, Delivery API).
  * `Models/`: `ChartValue` and `ChartValueReader`, which mirrors the saved JSON.
  * `Rendering/`: `Html.ChartBuilderAsync(...)` and `Html.ChartBuilderAssets()`, the `<chart-builder>` tag helper, the view model, and `ChartPageAssets` (the asset URLs, added once per page).
  * `Views/Partials/ChartBuilder/Chart.cshtml`: the default HTML, which projects can override.
  * `wwwroot/App_Plugins/ChartBuilder/`: copied from `dist/umbraco17/ChartBuilder/` when packing.
* `dotnet/ChartBuilder.Umbraco13/` is the Umbraco 13 package (.NET 8). It compiles the same C# files and view as the 17 project, except the data editor: on Umbraco 13 the property editor is defined in `package.manifest` (alias `ChartBuilder`, stored as text). Its `wwwroot/App_Plugins/ChartBuilder/` is copied from `dist/umbraco13/ChartBuilder/`. Both packages are `ChartBuilder.Umbraco`, with assembly name `ChartBuilder.Umbraco`.
* `dotnet/Directory.Build.props` holds the version and package metadata for both packages. `ChartBuilder.slnx` opens the three .NET projects together in Visual Studio, Rider or VS Code.
* `dotnet/ChartBuilder.Umbraco.Tests/` (xUnit) tests the C# reader against `tests/unit/fixtures/chart-value-v1.json`, which a JavaScript test checks is what the editor writes.
* `integrations/` holds the Umbraco 13 and 17 adapters and manifests.
  * Umbraco 13: `block-preview.html` is the block custom view; its controller is in `adapter.js`.
  * Umbraco 17: `block-preview.js` runs when the backoffice starts and registers the canvas view; `block-preview-element.js` is that view.
* `examples/chart-builder-theme.css` is an example project theme. `examples/client-project/nuget.config` is the file a site copies to install the package from its `local-packages/` folder.
* `tests/unit/` mirrors `src/` (Vitest). `tests/browser/` drives the playground pages in a real browser (Playwright). `tests/umbraco/` drives real Umbraco sites (Playwright); see *Testing* below.
* `dist/` and `artifacts/` are build output (ignored by git).
* `playground/` holds pages for trying Chart Builder without Umbraco: `editor.html`, `website.html`, and `website-own-chartjs.html` (the website script with a page's own Chart.js). Their sample charts are in `playground/samples.js`. The browser tests use the same pages. Nothing in it is packaged.
* `scripts/` holds the build tooling behind the npm scripts: `build.mjs`, `copy-package-assets.mjs`, `package.mjs` and `generate-chart-value-fixture.mjs`, with shared paths in `project.mjs`.
* `tests/umbraco/` has one test file per Umbraco version; `support/` holds the shared sample data, website checks and each version's backoffice helpers (`backoffice13.mjs`, `backoffice17.mjs`); `harness/` creates and runs the test sites.

Common changes:

* **Change the look:** edit `chart-style.js` and `chart-builder.css`.
* **Recognise a new missing-value marker or currency:** edit `number-format.js` (and check `write-cell.js` writes it back).
* **Add a setting:** add a control with `data-setting="…"` in `editor-markup.js`, a handler in `update-setting.js`, and its saved name in `saved-value.js` (writing) and `chart-value.js` (reading).
