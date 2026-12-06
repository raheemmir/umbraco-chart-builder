using ChartBuilder.Umbraco;
using ChartBuilder.Umbraco.Models;
using ChartBuilder.Umbraco.Rendering;
using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Mvc.Rendering;

namespace Umbraco.Extensions;

public static class ChartBuilderHtmlHelperExtensions
{
    public static async Task<IHtmlContent> ChartBuilderAsync(this IHtmlHelper html, ChartValue? chart, ChartRenderOptions? options = null)
    {
        if (chart is null)
        {
            return HtmlString.Empty;
        }

        var model = ChartViewModel.Create(html.ViewContext.HttpContext, chart, options);
        return await html.PartialAsync(ChartBuilderConstants.ChartView, model);
    }

    public static IHtmlContent ChartBuilderAssets(this IHtmlHelper html)
    {
        var httpContext = html.ViewContext.HttpContext;
        if (!ChartPageAssets.Claim(httpContext))
        {
            return HtmlString.Empty;
        }

        return ChartPageAssets.Markup(ChartPageAssets.StylesheetUrl, ChartPageAssets.ScriptUrl(ChartPageAssets.Settings(httpContext)));
    }

    public static Task<IHtmlContent> ChartBuilderAsync(this IHtmlHelper html, string? json, ChartRenderOptions? options = null) =>
        html.ChartBuilderAsync(ChartValueReader.Read(json), options);
}
