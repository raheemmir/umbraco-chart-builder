using ChartBuilder.Umbraco.Configuration;
using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Options;

namespace ChartBuilder.Umbraco.Rendering;

internal static class ChartPageAssets
{
    private const string IncludedKey = "ChartBuilder.AssetsIncluded";

    public static string StylesheetUrl { get; } = ChartAssetUrls.Versioned(ChartBuilderConstants.Stylesheet);

    public static ChartBuilderOptions Settings(HttpContext httpContext) =>
        httpContext.RequestServices.GetRequiredService<IOptions<ChartBuilderOptions>>().Value;

    public static string ScriptUrl(ChartBuilderOptions settings) =>
        ChartAssetUrls.Versioned(settings.UsePageChartJs ? ChartBuilderConstants.PageChartJsScript : ChartBuilderConstants.BundledScript);

    public static bool Claim(HttpContext httpContext)
    {
        if (httpContext.Items.ContainsKey(IncludedKey))
        {
            return false;
        }

        httpContext.Items[IncludedKey] = true;
        return true;
    }

    public static IHtmlContent Markup(string stylesheetUrl, string scriptUrl)
    {
        var stylesheet = new TagBuilder("link") { TagRenderMode = TagRenderMode.SelfClosing };
        stylesheet.Attributes["rel"] = "stylesheet";
        stylesheet.Attributes["href"] = stylesheetUrl;

        var script = new TagBuilder("script");
        script.Attributes["src"] = scriptUrl;
        script.Attributes["defer"] = "defer";

        return new HtmlContentBuilder().AppendHtml(stylesheet).AppendLine().AppendHtml(script);
    }
}
