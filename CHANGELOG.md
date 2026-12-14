# Changelog

Each release ships as two packages built from the same code: `ChartBuilder.Umbraco` 13.x for Umbraco 13 and 17.x for Umbraco 17. Each section below covers both, for example 13.0.0 and 17.0.0 (see [DEVELOPMENT.md](DEVELOPMENT.md#version-numbers)).

Saved charts use format version 1 (`"version": 1` in the JSON). Updating the package never changes saved content.

## 13.0.0-beta.3 and 17.0.0-beta.3

* Fixed: on Umbraco 13 sites with `Debug` off (normally UAT and production), the backoffice scripts bundle (`/sb/umbraco-backoffice-extensions-js.js`) returned a 500. That stopped every package's backoffice code, Contentment's included. Umbraco 13 minifies package scripts with NUglify, which crashes on valid JavaScript in the editor bundle (from Chart Builder and from Chart.js). The bundle is now named `editor.bundle.min.js`, which Umbraco doesn't minify again. After updating, delete `umbraco/Data/TEMP/Smidge/` and restart the site so the old bundle isn't served from cache.
* Umbraco 17: no changes; 17.0.0-beta.3 is released alongside so both versions stay in step.

## 13.0.0-beta.2 and 17.0.0-beta.2

* **Labels** replaces the *Values* switch on each series. It's a small menu, like the colour picker, that turns labels off or puts them where the editor chooses: *Outside*, *Inside* or *Centre* for bars, *Above* or *Below* for lines. Labels inside a bar use white or black text, whichever reads better on its colour. Labels are drawn exactly where chosen and nothing moves them, so where two series' labels collide the editor picks another position or turns one off. The saved chart gains `labelPosition` per series (format version 1, additive; `null` means the default, so existing charts draw as before), in `ChartSeries.LabelPosition` and the Delivery API too.
* A bar too short or too narrow for an *Inside* or *Centre* label shows it *Outside* instead, as Plotly does.
* The colour and Labels menus close on Escape, on Enter and when you click outside them. Fixed: in beta.1, pressing an arrow key in the colour menu chose a colour and closed the menu; arrow keys now move between options and the menu stays open until Enter.
* The website script and stylesheet URLs end in `?v=<package version>` (for example `chart-builder.js?v=13.0.0-beta.2`), so browsers and CDNs load the new files after a package update instead of cached ones.
* `@Html.ChartBuilderAssets()` adds the stylesheet and script in a layout's `<head>`, with the versioned URLs. Use it with `"IncludeAssets": false` in `appsettings.json`.
* **Breaking:** the per-chart `IncludeAssets` (`ChartRenderOptions.IncludeAssets` and the tag helper's `include-assets`) and the `Context.Items["ChartBuilder.AssetsIncluded"]` flag are removed. `IncludeAssets` in `appsettings.json` is now the only switch.
* New CSS custom properties: `--chart-font-size` sets the size of the text drawn in the chart (axes, legend, tooltip, value labels; default 12px, any CSS length), and `--chart-tooltip-background` and `--chart-tooltip-text-color` colour the tooltip. The space above value labels grows with the font size.
* The default chart colours are neutral greys, close to Chart.js's own defaults, instead of blue-tinted slate: text `#171717`, axis text, description and source `#525252`, grid lines `rgba(0, 0, 0, 0.1)`, tooltip `rgba(0, 0, 0, 0.8)` with white text. Sites that set the `--chart-*` properties are unaffected.
* The built-in series palette is darker where it needed to be: orange, teal, sky, pink and olive now have at least 3:1 contrast against a white page (WCAG 2.1's guideline for chart marks), keeping their hue and saturation. Saved charts keep their colours; only new series and palettes left empty in the Data Type use the new shades.
* Charts on the website pick up new `--chart-*` values when they resize, so values set in media queries apply at each breakpoint.
* The legend is now below the chart, centred, as in Excel, so it suits sites that centre or left-align chart titles. The backoffice preview matches. To move it, set `config.options.plugins.legend.position` in a `chart-builder:before-render` listener.
* The website tooltip leaves out series with no value for that label instead of showing an empty "Costs:".
* *Edit as table* looks and reads more like a spreadsheet: column letters, with the first column marked *X-axis*; narrow, centred row numbers; numbers right-aligned; the header row stays in view when scrolling; remove buttons appear on hover or focus (always on touchscreens).
* *Edit as table* keys work as in Excel: arrow keys move between cells, Enter moves down (and adds a row at the bottom), Shift+Enter moves up, and Escape undoes the change to the current cell.
* The editor follows Umbraco 17's dark theme, including the preview chart and the block canvas preview. Its styles now use one small set of sizes, corner radii, shadows and colours, and controls react to hover more consistently. Animations are off when the operating system asks for reduced motion.
* Buttons, chart type and display options, series rows, colour swatches and the Data tabs react to hover and press. After a paste or a CSV import, the row count and the Preview panel briefly light up. In a narrow editor the three Data tabs share one row instead of wrapping, and they stay square even when the page styles buttons.
* The panels are numbered 1 Data, 2 Chart, 3 Preview, the order editors work in.
* Only English Canada and US number formats are read, as documented. The special handling of decimal commas is gone: a column whose numbers can't be read now gets one plain warning that names the cells to fix. The typographic minus (`−5`) and a minus after the number (`5-`) are no longer read as negatives, and *Import CSV* always splits on commas.
* Fixed: after pasting several cells into a table cell, that cell showed its old text until you left it, and typing there overwrote the pasted value.
* Fixed: with Umbraco's "Discard changes" prompt open, the table's pinned header rows drew over the dimmed backdrop.
* Fixed: when no column can be charted, the empty Series list no longer shows as a thin box.
* Fixed: a label under a negative bar, or a line label set *Below*, near the bottom of the chart ran into the x-axis labels. The chart now leaves room for it.
* Fixed: a chart with one bar series saved with *Stack bars* on drew it stacked. Bars stack only when two or more series are bars, matching when the editor shows *Stack bars*.

## 13.0.0-beta.1 and 17.0.0-beta.1

First internal release.

* **Chart Builder property editor** for Umbraco 13 and 17. Editors paste cells from Excel, import a CSV file or type into a grid, choose *Bars*, *Lines* or *Bars + line*, and see a live Chart.js preview.
* Per series: show as bar, line or hidden, a colour from the Data Type's palette (or any colour, if allowed), and value labels.
* Stacked bars, axis titles and a right axis for series in a different unit.
* Block List and Block Grid: the chart is shown on the canvas.
* Website: `Html.ChartBuilderAsync(...)` and `<chart-builder>` draw the chart as the backoffice showed it. Styling through `--chart-*` CSS properties; the Chart.js config can be changed in the `chart-builder:before-render` event, or the chart drawn by project code.
* Templates get a typed `ChartValue`; the Delivery API returns the chart as a JSON object.
