# Changelog

Each release ships as two packages built from the same code: `ChartBuilder.Umbraco` 13.x for Umbraco 13 and 17.x for Umbraco 17. Each section below covers both, for example 13.0.0 and 17.0.0 (see [DEVELOPMENT.md](DEVELOPMENT.md#version-numbers)).

Saved charts use format version 1 (`"version": 1` in the JSON). Updating the package never changes saved content.

## 13.0.0-beta.1 and 17.0.0-beta.1

First internal release.

* **Chart Builder property editor** for Umbraco 13 and 17. Editors paste cells from Excel, import a CSV file or type into a grid, choose *Bars*, *Lines* or *Bars + line*, and see a live Chart.js preview.
* Per series: show as bar, line or hidden, a colour from the Data Type's palette (or any colour, if allowed), and value labels.
* Stacked bars, axis titles and a right axis for series in a different unit.
* Block List and Block Grid: the chart is shown on the canvas.
* Website: `Html.ChartBuilderAsync(...)` and `<chart-builder>` draw the chart as the backoffice showed it. Styling through `--chart-*` CSS properties; the Chart.js config can be changed in the `chart-builder:before-render` event, or the chart drawn by project code.
* Templates get a typed `ChartValue`; the Delivery API returns the chart as a JSON object.
