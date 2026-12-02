using ChartBuilder.Umbraco.Configuration;
using ChartBuilder.Umbraco.Models;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace ChartBuilder.Umbraco.Rendering;

public sealed record ChartViewModel(ChartValue Chart, bool IncludeAssets, bool Manual, string CssClass, string ScriptUrl, string StylesheetUrl)
{
    private const string AssetsIncludedKey = "ChartBuilder.AssetsIncluded";
    private const string FigureClass = "chart-builder";

    public string FigureClasses => string.IsNullOrWhiteSpace(CssClass) ? FigureClass : $"{FigureClass} {CssClass}";

    public static ChartViewModel Create(HttpContext httpContext, ChartValue chart, ChartRenderOptions? options)
    {
        var settings = httpContext.RequestServices.GetRequiredService<IOptions<ChartBuilderOptions>>().Value;
        var includeAssets = (options?.IncludeAssets ?? settings.IncludeAssets) && !httpContext.Items.ContainsKey(AssetsIncludedKey);
        if (includeAssets)
        {
            httpContext.Items[AssetsIncludedKey] = true;
        }

        return new ChartViewModel(
            chart,
            includeAssets,
            options?.Manual ?? false,
            options?.CssClass ?? string.Empty,
            settings.UsePageChartJs ? ChartBuilderConstants.PageChartJsScript : ChartBuilderConstants.BundledScript,
            ChartBuilderConstants.Stylesheet);
    }
}
