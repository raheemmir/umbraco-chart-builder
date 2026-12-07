# Chart Builder for Umbraco 13 and 17

A property editor for building charts. Editors paste cells from Excel, import a CSV file or type into a grid, choose bars or lines and a colour for each series, and watch a live preview. The property saves the chart itself (labels, numbers, colours and chart types) as plain JSON. The website draws the same Chart.js chart, and project code can read the saved data or the Chart.js config and render it any other way.

Chart Builder is the NuGet package `ChartBuilder.Umbraco` (13.x for Umbraco 13, 17.x for Umbraco 17). Templates get a typed `ChartValue` and a one-line renderer, and the Delivery API returns the chart as JSON.

* Adding it to a site, updating it and moving it between environments: [INSTALLING.md](INSTALLING.md).
* What changed in each version: [CHANGELOG.md](CHANGELOG.md).
* Working on Chart Builder itself (building, testing, releasing): [DEVELOPMENT.md](DEVELOPMENT.md).

## 1. Install

The package isn't on a package server. Each site keeps the `.nupkg` file in a `local-packages/` folder in its own repository, with a `nuget.config` pointing at it; [INSTALLING.md](INSTALLING.md) has the steps. Then:

```bash
dotnet add package ChartBuilder.Umbraco --version 13.0.0-beta.2
```

Use 13.x for Umbraco 13 (.NET 8) and 17.x for Umbraco 17 (.NET 10). Restart the site. The package registers:

* the **Chart Builder** property editor. On Umbraco 17 it has its own `ChartBuilder` schema that stores JSON; on Umbraco 13 it stores text;
* a value converter, so the property is a `ChartBuilder.Umbraco.Models.ChartValue` in templates, Models Builder and the Delivery API;
* the backoffice and website files under `/App_Plugins/ChartBuilder/`, served from the package. Nothing is copied into the site's folders.

Both versions save the same JSON.

Optional settings in `appsettings.json`:

```json
"ChartBuilder": {
  "IncludeAssets": true,
  "UsePageChartJs": false
}
```

* `IncludeAssets`: by default the first chart on a page adds `chart-builder.css` and the script just before itself. Set it to false to load them yourself instead, usually with `@Html.ChartBuilderAssets()` in your layout's `<head>` (see *Assets* in [section 5](#5-rendering-on-the-website)), or from the site's own build.
* `UsePageChartJs`: when true, the script added is `chart-builder.no-chartjs.js`, which uses the Chart.js the page already loads.

## 2. Set it up in the backoffice

1. **Data Type:** Settings → Data Types → create one using the **Chart Builder** property editor (Rich Content group). Its settings:
   * **Colour palette:** the colours editors can pick for each series, usually the brand colours. New series take them in order. Leave it empty for the built-in palette, whose ten colours all have at least 3:1 contrast against a white page (the WCAG 2.1 guideline for chart marks); if you set your own, check them against the site's background.
   * **Allow custom colours:** lets editors pick any colour, not only the palette.
2. **Element Type:** create "Data Visualization" with a property `visualization` using that Data Type.
3. **Blocks:** in a Block List or Block Grid Data Type, *Add Block* → Data Visualization. An overlay size of **Large** gives the chart room.
4. **Show the chart on the canvas** so editors can see which block is which without opening it:
   * **Umbraco 17:** nothing to do. When the backoffice starts, the plugin finds every element type that uses a Chart Builder Data Type and draws its chart on the Block List and Block Grid canvas. Reload the backoffice after adding the property to a new element type.
   * **Umbraco 13:** in the block's settings, set *Custom view* to `~/App_Plugins/ChartBuilder/block-preview.html`. Works in Block List and Block Grid.

   Clicking the chart on the canvas opens the block. An empty block says so.

The Data Type also works as a plain document property.

## 3. Using the editor

Copy cells in Excel, for example:

| Quarter | Sales | Costs | Margin |
|---|---|---|---|
| Q1 | $1,500 | $1,200 | 20.0% |
| Q2 | $1,800 | N/A | 25.0% |
| Q3 | $1,650 | $1,400 | 15.2% |

The editor has three panels:

* **Data:** three ways to provide the table. All three produce the same tab-separated text, so nothing downstream cares which was used.
  * **Paste from Excel:** copy cells in Excel and paste them into the text box.
  * **Import CSV:** choose a `.csv` file or drop it on the panel. Cells are separated by commas; quoted cells (`"$1,200"`, `"East, coastal"`) and the byte-order mark Excel adds are handled. Files up to 5 MB.
  * **Edit as table:** type into a grid with a header row, add or remove rows and columns, or paste several cells from Excel into any cell to fill the grid from there. The keys work as in Excel: arrow keys move between cells (left and right once the caret reaches the end of the text), Enter moves down and adds a row at the bottom, Shift+Enter moves up, Tab moves right, and Escape undoes the change to the current cell. Data with more than 200 rows is shown but not editable here; edit it in Excel and paste it again.

  The badge shows the detected rows and columns, and warnings explain anything that can't be charted. The first row is the header and the first column holds the labels along the x-axis.
* **Chart:**
  * **Chart type** sets every series at once: *Bars*, *Lines*, or *Bars + line*. Bars + line draws the first series as bars. Series in the same unit stay bars and series in another unit become lines; when every series shares a unit, everything after the first becomes a line.
  * **Bars + line also gives the Excel look:** the lines show their values on each point (`$150`, `82.5%`) and the right axis is hidden, so the line keeps its own scale without a second set of ticks. Both can be changed afterwards. *Bars* and *Lines* turn labels off and show the right axis again.
  * **Series** lists every column after the first. Click the colour dot to pick its colour from the palette (or any colour, if the Data Type allows it), choose *Bar*, *Line* or *Off*, and use **Labels** to print each value on the chart and choose where:
    * bars: *Outside* (above the bar, below a negative one), *Inside* (in the top of the bar, white or black text) or *Centre* (middle of the bar or segment);
    * lines: *Above* or *Below* each point.

    Labels go exactly where chosen; nothing moves them. The one exception: a bar too short or too narrow to hold an *Inside* or *Centre* label shows it *Outside*, so it never draws light text off the bar. Where two series' labels collide, pick another position for one of them, or turn its labels off. Every value is always in the tooltip.
  * **Axes are automatic.** Series in the same unit as the first shown series use the left axis; the others use the right axis. *Show right axis* appears when there is one.
  * **Values keep the spreadsheet's decimal places.** A column pasted as `20.0%` and `15.2%` is labelled `20.0%`, not `20%`, in value labels and tooltips, and shows `20.0%` again when the chart is reopened.
  * *Stack bars* appears when two or more series are bars.
  * *Title, description and labels* holds the title, description, source and *Axis title*. *Right axis title* appears when there is a right axis.
* **Preview:** the chart exactly as the website draws it.

When a new paste replaces the data, series settings (including colours) are kept only for columns whose header still matches exactly and that are still numeric.

### Stored value

The property saves the chart, ready for any reader:

```json
{
  "version": 1,
  "title": "Quarterly sales",
  "description": "Sales and customer satisfaction by quarter",
  "source": "Example data",
  "labelColumn": "Quarter",
  "labels": ["Q1", "Q2", "Q3", "Q4"],
  "series": [
    {
      "name": "Sales ($K)", "type": "bar", "color": "#2563eb", "unit": "$",
      "decimals": 1, "showValues": false, "labelPosition": null, "values": [120.5, 134, 148.2, 151.7]
    },
    {
      "name": "Satisfaction", "type": "line", "color": "#f97316", "unit": "%",
      "decimals": 1, "showValues": true, "labelPosition": "below", "values": [82.5, 84, 83.1, null]
    },
    {
      "name": "Orders", "type": "off", "color": "#16a34a", "unit": "",
      "decimals": 0, "showValues": false, "labelPosition": null, "values": [310, 342, 365, 371]
    }
  ],
  "stacked": false,
  "axes": {
    "left": { "title": "$ thousands", "visible": true },
    "right": { "title": "Satisfaction", "visible": false }
  }
}
```

* `values` are numbers, with `null` for a gap (never 0). `unit` is `""`, `$`, `%`, `C$`, `CA$`, `US$`, `CAD` or `USD`.
* `type` is `bar`, `line` or `off`. Series that are off are kept so the editor can show them again.
* Every series has a `color`, as picked in the editor.
* `decimals` is the most decimal places the column had in the spreadsheet; `showValues` prints each value on the chart, and `labelPosition` says where: `outside`, `inside` or `centre` for bars, `above` or `below` for lines, or `null` for the default (`outside` for bars, `above` for lines; a position the series type doesn't have also means the default). `axes.right.visible` hides the right axis. If a reader meets a chart without them, it uses `decimals: null` (formatted as needed), `showValues: false`, `labelPosition: null` and visible axes.
* Columns that aren't numeric are not saved; only the first column becomes `labels`.
* When an editor reopens the chart, the table is rebuilt from these values (`$12,400`, `26.6%`, an empty cell for a gap).
* An empty property saves an empty string, so *Mandatory* validation works.
* `version` is the version of this format, not of the package. It only changes if the format changes in a way older readers can't handle, and then the new package also reads the old format. New optional fields are added without changing it.
* Anything else in the property (text that isn't JSON, or JSON without a numeric `"version"` of 1 or more) isn't a chart: the editor starts empty with an error, the website draws nothing, and `ChartValue` is `null`.

## 4. Styling

Colours belong to the chart and are chosen in the editor. CSS only styles what's around the data. Set these on `.chart-builder` or any parent, in your site's own CSS. [examples/chart-builder-theme.css](examples/chart-builder-theme.css) is a starting point to copy (the package also serves it at `/App_Plugins/ChartBuilder/chart-builder-theme.example.css`).

```css
.chart-builder {
  --chart-font-family: "Inter", system-ui, sans-serif;
  --chart-text-color: #0a0a0a;
  --chart-axis-color: #404040;
  --chart-grid-color: #e5e5e5;
  --chart-font-size: 13px;
  --chart-tooltip-background: #ffffff;
  --chart-tooltip-text-color: #0a0a0a;
  --chart-height: 360px;
}

@media (max-width: 600px) {
  .chart-builder {
    --chart-font-size: 11px;
  }
}
```

| Custom property | What it styles | Default |
|---|---|---|
| `--chart-font-family` | All text in the chart, legend, title and source | Inherited |
| `--chart-text-color` | Title, legend, and value labels outside bars and above or below lines | `#171717` |
| `--chart-axis-color` | Axis labels, axis titles, description and source | `#525252` |
| `--chart-grid-color` | Grid lines and the x-axis line | `rgba(0, 0, 0, 0.1)` |
| `--chart-font-size` | Text drawn in the chart: axis labels and titles, legend, tooltip, value labels. Any CSS length (`13px`, `0.8rem`, `1em`, `clamp(…)`); a plain number means pixels. The title, description and source are HTML: size them with ordinary CSS on their classes | `12px` |
| `--chart-tooltip-background` | Tooltip background | `rgba(0, 0, 0, 0.8)` |
| `--chart-tooltip-text-color` | Tooltip title and text | `#fff` |
| `--chart-height` | Height of the chart area | `340px` |

The chart reads these when it's drawn, and again whenever it resizes, so values set in media queries apply as the window crosses the breakpoint. Values changed by script (a dark-mode switch, for example) need `ChartBuilder.renderAll()`. A redraw for new values runs the `chart-builder:before-render` event and hooks again.

Every built-in style uses `:where()`, which has zero specificity, so a project's own CSS always wins. Class names (`.chart-builder__title`, `__description`, `__chart`, `__source`) can be styled directly too.

The backoffice preview doesn't use your site's CSS: its text and grid colours follow the backoffice (including Umbraco 17's dark theme). The chart's series colours, types and labels are the same as on the site.

## 5. Rendering on the website

In a view, a Chart Builder property is a typed `ChartValue`, for example `Model.Chart` for a property with the alias `chart` when you use Models Builder. One line draws it exactly as the backoffice preview showed it:

```cshtml
@await Html.ChartBuilderAsync(Model.Chart)
```

This outputs the chart's `<figure>` (see [The HTML](#the-html)) and, the first time a chart appears on the page, the script and stylesheet that draw it. If the property is empty, it outputs nothing. `Html.ChartBuilderAsync` is in the `Umbraco.Extensions` namespace, which Umbraco views already import. It also accepts the saved JSON as a string.

**Options.** An optional second argument changes how one chart is output:

```cshtml
@await Html.ChartBuilderAsync(Model.Chart, new ChartRenderOptions
{
    CssClass = "wide",
    Manual = false,
})
```

* `CssClass`: extra classes on the `<figure>`, for your own styling.
* `Manual`: when true, outputs the figure and its data but doesn't draw the chart, so your own script can (see [Customising the chart](#customising-the-chart), option 3).

**Tag helper.** The same thing as a tag. Add `@addTagHelper *, ChartBuilder.Umbraco` to `Views/_ViewImports.cshtml`, then:

```cshtml
<chart-builder value="@Model.Chart" class="wide" />
```

The options are the attributes `class` and `manual`.

**In a Block Grid or Block List.** A block's view gets the block, not the page, so read the chart from `Model.Content` by its property alias. For an Element Type with the alias `dataVisualization` and a Chart Builder property `visualization`, the Block Grid view is `Views/Partials/blockgrid/Components/dataVisualization.cshtml`:

```cshtml
@using ChartBuilder.Umbraco.Models
@using Umbraco.Cms.Core.Models.Blocks
@inherits Umbraco.Cms.Web.Common.Views.UmbracoViewPage<BlockGridItem>

@await Html.ChartBuilderAsync(Model.Content.Value<ChartValue>("visualization"))
```

The page template renders the grid as usual, with `@await Html.GetBlockGridHtmlAsync(Model, "grid")`. Umbraco doesn't ship the grid's layout CSS for the website, so the project provides it (see Umbraco's Block Grid documentation). The chart resizes to whatever column span the block gets. For a **Block List**, put the view in `Views/Partials/blocklist/Components/` and use `BlockListItem`.

**Reading the data in C#.** To output the numbers yourself, for example as a table or a summary, use the `ChartValue`'s properties:

```cshtml
@foreach (var series in Model.Chart.ShownSeries)
{
    var values = series.Values.Select(value => value?.ToString() ?? "–");
    <p>@series.Name: @string.Join(", ", values)</p>
}
```

`ChartValue` has `Title`, `Description`, `Source`, `LabelColumn`, `Labels`, `Series` (`Name`, `Type` is `bar`/`line`/`off`, `Color`, `Unit`, `Decimals`, `ShowValues`, `LabelPosition`, `Values` with `null` for gaps), `Stacked`, `Axes.Left` and `Axes.Right` (`Title`, `Visible`), plus `ShownSeries`, `HasChart` and `Json` (the saved JSON). An empty property gives `null`.

**Overriding the HTML.** Copy [dotnet/ChartBuilder.Umbraco/Views/Partials/ChartBuilder/Chart.cshtml](dotnet/ChartBuilder.Umbraco/Views/Partials/ChartBuilder/Chart.cshtml) from this repository to `Views/Partials/ChartBuilder/Chart.cshtml` in your site; the site's copy wins over the package's. Its model is `ChartBuilder.Umbraco.Rendering.ChartViewModel`.

**Headless.** The Delivery API (v1 on Umbraco 13, v2 on 17) returns the property as the saved chart object (`{ "labels": [...], "series": [...], ... }`), not a string.

### The HTML

The default renders:

```html
<figure class="chart-builder" data-chart-builder data-chart-value="…saved JSON…">
  <figcaption class="chart-builder__header">
    <div class="chart-builder__title">…</div>
    <p class="chart-builder__description">…</p>
  </figcaption>
  <div class="chart-builder__chart">
    <canvas role="img" aria-label="…"></canvas>
  </div>
  <p class="chart-builder__source">
    <span class="chart-builder__source-label">Source: </span>…
  </p>
</figure>
```

* **On the server:** the title, description and source are plain HTML.
* **In the browser:** `chart-builder.js` builds the Chart.js config from the saved value with the same function as the backoffice preview, and draws it with `new Chart(canvas, config)`. It also adds a table of the data that only screen readers see. The script and `chart-builder.css` are included once per page. Their URLs end in `?v=<package version>`, so after an update browsers and CDNs fetch the new files instead of cached ones.

### Customising the chart

Everything works on a standard Chart.js config (`{ type, data: { labels, datasets }, options, plugins }`), so anything Chart.js documents applies. From least to most control:

**1. Default.** Use the partial as above. The chart looks exactly like the backoffice preview.

**2. Change the config before it's drawn.** Every chart fires a `chart-builder:before-render` event on its `<figure>`, and it bubbles to `document`. `event.detail` holds `config` (change it, or replace it), `value` (the saved chart) and `element`. Listening needs nothing from the script, so it can go anywhere in the page:

```js
document.addEventListener('chart-builder:before-render', (event) => {
  const { config, value } = event.detail;
  config.options.plugins.legend.position = 'top';
  if (value.labels.length > 12) config.options.scales.x.ticks.maxRotation = 45;
});
```

Value labels are drawn by a small plugin in the config. Its options are at `config.options.plugins.chartBuilderValueLabels` (`color`, `fontFamily`, `fontSize`, `fontWeight`, `offset`, `hideAboveCategoryCount`, `insidePadding`, and `insideText` with the `{ light, dark }` text colours for labels inside bars), and each dataset has `showValues`, `labelPosition` and `decimals`. To use the official `chartjs-plugin-datalabels` instead, set `showValues` to false on the datasets and add that plugin.

Listen on one figure to change only that chart. Scripts that run after `chart-builder.js` can also use `ChartBuilder.onBeforeRender((config, { value, element }) => …)`. It returns a function that removes the hook, and it runs before the event.

**3. Draw it yourself.** Call `event.preventDefault()` in the listener, or render in manual mode so the figure and data are output but nothing is drawn:

```cshtml
@await Html.ChartBuilderAsync(Model.Chart, new ChartRenderOptions { Manual = true })
```

```js
const figure = document.querySelector('[data-chart-builder][data-chart-render="manual"]');
const config = ChartBuilder.toChartJsConfig(figure.dataset.chartValue, figure);
new Chart(figure.querySelector('canvas'), config);
```

**4. Read the data.** Parse the saved JSON yourself (C#, a headless front end, anything), or use `ChartBuilder.readValue(value)` in the browser, and render however you like.

**Assets.** By default the first chart on a page adds the stylesheet and script just before its `<figure>`, and later charts don't. To put them in the `<head>` instead, set `"IncludeAssets": false` in `appsettings.json` (section 1) and add this to your layout's `<head>`:

```cshtml
@Html.ChartBuilderAssets()
```

It writes the `<link>` and a deferred `<script>`, with the package version in their URLs so browsers fetch the new files after an update, and it follows `UsePageChartJs`. It outputs them once per page, so a chart never adds them a second time. To load the files from your own build instead, leave the helper out, and add a `?v=` query string that you change on each update.

The plugin folder has two scripts:

* `chart-builder.js` (210 KB, 73 KB gzipped) includes Chart.js with bar and line charts.
* `chart-builder.no-chartjs.js` (15 KB, 6 KB gzipped) uses the Chart.js the page already loads (`window.Chart`, version 4). Load Chart.js first. Use it when the site already has Chart.js, needs other chart types or plugins, or wants one copy of Chart.js.

### `window.ChartBuilder`

* `toChartJsConfig(value, element?)` returns the Chart.js config the default renderer would draw. With an element, it uses that element's `--chart-*` styling.
* `readValue(value)` returns the saved chart, cleaned up (an empty chart if the value isn't one).
* `toRenderModel(value)` returns what gets drawn: shown series only, with their axis, unit and colour.
* `render(element)` draws one `[data-chart-builder]` element and returns its Chart.js instance. `renderAll(root?)` draws every one; it runs once the page has loaded.
* `getChart(element)` returns an element's Chart.js instance.
* `onBeforeRender(hook)` adds a hook (see above).

## 6. Spreadsheet conventions and limitations

**Supported format: English (Canada and the US), dollars**

Pasted text:
* Tab-separated cells as Excel copies them: CRLF or LF line endings, quoted cells containing tabs, newlines or `""`, and the padding spaces Excel's accounting format adds. Cells are trimmed.
* The first row is the header row. Blank headers become "Column N" and duplicates "Name (2)". Blank rows and columns at the edges are removed, and short rows are padded.
* If the first row looks like data (formatted numbers such as `$17.0` rather than labels), the editor warns that a header row is missing. Bare whole numbers like years (`2024`) count as labels.

Numbers. `parse-number.js` splits each cell into tokens (digits, comma, decimal point, sign, currency, percent, parentheses) and reads them in this order:

```
cell   = [currency | sign]… ["("] [currency | sign]…
         amount [exponent] ["%" | currency] [")"]
amount = digits ("," three-digits)… ["." digits]  |  "." digits
```

* Thousands separators must be commas between groups of exactly three digits (`1,234,567.89`).
* Currency can be `$`, `C$`, `CA$`, `US$`, `CAD` or `USD`, before or after the amount.
* Percentages: `12.5%` is charted as 12.5.
* Negatives: `-5`, `(1,234)`, `$(2,100.00)`, `-$5` and `$-5`.
* Scientific notation as Excel shows it (`1.5E+03`) is accepted.
* Missing values are gaps, never zero: empty cells, `N/A`, `#N/A`, `-`, `—`, `null`, `NaN`, `..` and Excel errors (`#DIV/0!` …).
* Excel's accounting zero (`$ -`) is read as **0**. A bare `-` stays a gap, because it may be a typed placeholder.
* A column is numeric when numbers outnumber text cells. The other cells become gaps, and the warning says why each one was rejected. For example: `“5 kg”: “kg” isn't recognised` or `“12,34,567”: commas must separate groups of three digits`.

**Rejected, with a reason (never guessed)**

* Any other number format: decimal commas (`12,5`), other currencies (`€`, `£`), unit words (`kg`), spaces inside numbers (`1 234`), misplaced commas, several decimal points, conflicting signs or units, and unbalanced parentheses.
* A column whose numbers can't be read isn't charted, and the editor says which cells to fix and to write numbers like `1,234.56`.

**How the parser is tested**

* Examples captured from Excel's own clipboard.
* Thousands of generated amounts formatted by `Intl.NumberFormat` (Canadian and US dollars, accounting, currency codes, percentages), each checked to read back exactly.
* A fuzz test confirming that random text never throws and never becomes a number by accident.

**Other limits**

* Mixed units within one column are charted but flagged.
* Value labels switch off when a chart has more than 24 categories, where they would overlap. Labels are never moved to avoid each other: where a line's labels meet a bar's, choose another position for one series or turn its labels off.
* Dates are text categories; there is no time scale.
* Text columns other than the first aren't saved, and cells that couldn't be read as numbers are saved as gaps.
* `chart-builder.js` includes only bar and line charts. Other chart types set in a hook need `chart-builder.no-chartjs.js` with the full Chart.js on the page.
* Upgrading content from Umbraco 13 to 17 should work in principle (same alias and value), but it hasn't been tested.
