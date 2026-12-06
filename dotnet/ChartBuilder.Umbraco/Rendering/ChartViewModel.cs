using ChartBuilder.Umbraco.Models;
using Microsoft.AspNetCore.Http;

namespace ChartBuilder.Umbraco.Rendering;

public sealed record ChartViewModel(ChartValue Chart, bool IncludeAssets, bool Manual, string CssClass, string ScriptUrl, string StylesheetUrl)
{
    private const string FigureClass = "chart-builder";

    public string FigureClasses => string.IsNullOrWhiteSpace(CssClass) ? FigureClass : $"{FigureClass} {CssClass}";

    public static ChartViewModel Create(HttpContext httpContext, ChartValue chart, ChartRenderOptions? options)
    {
        var settings = ChartPageAssets.Settings(httpContext);
        var includeAssets = settings.IncludeAssets && ChartPageAssets.Claim(httpContext);

        return new ChartViewModel(
            chart,
            includeAssets,
            options?.Manual ?? false,
            options?.CssClass ?? string.Empty,
            ChartPageAssets.ScriptUrl(settings),
            ChartPageAssets.StylesheetUrl);
    }
}
