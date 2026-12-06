# Chart Builder for Umbraco

A property editor for building Chart.js charts. Editors paste cells from Excel, import a CSV file or type into a grid, pick bars or lines and a colour for each series, and see a live preview. The property saves the chart as JSON; templates get a typed `ChartValue` and a one-line renderer that draws exactly what the backoffice showed.

Version 13.x is for Umbraco 13 (.NET 8), 17.x for Umbraco 17 (.NET 10). Both save the same JSON.

## Use

1. Create a Data Type with the **Chart Builder** property editor. Optionally set a *Colour palette* and *Allow custom colours*.
2. Add it to a document type or element type, with any alias, e.g. `chart`.
3. In a template or block view:

```cshtml
@await Html.ChartBuilderAsync(Model.Chart)
```

Or, after `@addTagHelper *, ChartBuilder.Umbraco` in `_ViewImports.cshtml`:

```cshtml
<chart-builder value="@Model.Chart" />
```

`Model.Chart` is a `ChartValue`: `Title`, `Description`, `Source`, `Labels`, `Series` (each with `Name`, `Type`, `Color`, `Unit`, `Decimals`, `ShowValues`, `LabelPosition`, `Values`), `Stacked` and `Axes` (`Left` and `Right`, each with `Title` and `Visible`). A property with no chart is `null`, and renders nothing. The Delivery API returns the same shape as a JSON object.

## Customise

* CSS: `--chart-font-family`, `--chart-text-color`, `--chart-axis-color`, `--chart-grid-color`, `--chart-font-size`, `--chart-tooltip-background`, `--chart-tooltip-text-color`, `--chart-height` on `.chart-builder`.
* JavaScript: change the Chart.js config in a `chart-builder:before-render` event listener, or render with `new ChartRenderOptions { Manual = true }` and draw it yourself with `ChartBuilder.toChartJsConfig(...)`.
* HTML: copy `Views/Partials/ChartBuilder/Chart.cshtml` into your project to override it.
* `appsettings.json`: `"ChartBuilder": { "IncludeAssets": true, "UsePageChartJs": false }`. With `IncludeAssets` false, add `@Html.ChartBuilderAssets()` to your layout's `<head>`.

## In the backoffice

Editors paste cells from Excel, import a CSV file or type into a grid, then choose *Bars*, *Lines* or *Bars + line*, a colour per series (from the Data Type's palette), value labels, stacked bars and axis titles. Series in a different unit go on a right axis. In Block List and Block Grid, the chart shows on the canvas (on Umbraco 13, set the block's custom view to `~/App_Plugins/ChartBuilder/block-preview.html`).

The repository's README.md, INSTALLING.md and CHANGELOG.md have the full documentation.
