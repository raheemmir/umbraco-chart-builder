using System.Text.Encodings.Web;
using ChartBuilder.Umbraco.Configuration;
using ChartBuilder.Umbraco.Rendering;
using Microsoft.AspNetCore.Html;
using Microsoft.AspNetCore.Http;

namespace ChartBuilder.Umbraco.Tests;

public class ChartPageAssetsTests
{
    [Fact]
    public void Includes_the_assets_once_per_request()
    {
        var httpContext = new DefaultHttpContext();

        Assert.True(ChartPageAssets.Claim(httpContext));
        Assert.False(ChartPageAssets.Claim(httpContext));
        Assert.True(ChartPageAssets.Claim(new DefaultHttpContext()));
    }

    [Fact]
    public void Chooses_the_script_for_the_page()
    {
        Assert.StartsWith(ChartBuilderConstants.BundledScript + "?v=", ChartPageAssets.ScriptUrl(new ChartBuilderOptions()));
        Assert.StartsWith(ChartBuilderConstants.PageChartJsScript + "?v=", ChartPageAssets.ScriptUrl(new ChartBuilderOptions { UsePageChartJs = true }));
        Assert.StartsWith(ChartBuilderConstants.Stylesheet + "?v=", ChartPageAssets.StylesheetUrl);
    }

    [Fact]
    public void Writes_a_stylesheet_link_and_a_deferred_script()
    {
        var markup = Render(ChartPageAssets.Markup("/a.css?v=1", "/a.js?v=1&x=2"));

        Assert.Contains("<link href=\"/a.css?v=1\" rel=\"stylesheet\" />", markup);
        Assert.Contains("<script defer=\"defer\" src=\"/a.js?v=1&amp;x=2\"></script>", markup);
    }

    private static string Render(IHtmlContent content)
    {
        using var writer = new StringWriter();
        content.WriteTo(writer, HtmlEncoder.Default);
        return writer.ToString();
    }
}
