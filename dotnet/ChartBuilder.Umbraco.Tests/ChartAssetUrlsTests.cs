using System.Reflection;
using ChartBuilder.Umbraco.Rendering;

namespace ChartBuilder.Umbraco.Tests;

public class ChartAssetUrlsTests
{
    [Fact]
    public void Adds_the_package_version_to_asset_urls()
    {
        Assert.Equal("/App_Plugins/ChartBuilder/chart-builder.js?v=17.0.0-beta.2", ChartAssetUrls.WithVersion(ChartBuilderConstants.BundledScript, "17.0.0-beta.2"));
        Assert.Equal("/App_Plugins/ChartBuilder/chart-builder.css?v=13.1.0", ChartAssetUrls.WithVersion(ChartBuilderConstants.Stylesheet, "13.1.0"));
    }

    [Fact]
    public void Leaves_the_url_unchanged_without_a_version()
    {
        Assert.Equal(ChartBuilderConstants.Stylesheet, ChartAssetUrls.WithVersion(ChartBuilderConstants.Stylesheet, string.Empty));
    }

    [Fact]
    public void Escapes_the_version()
    {
        Assert.Equal("/a.js?v=1.0%20x%26y", ChartAssetUrls.WithVersion("/a.js", "1.0 x&y"));
    }

    [Fact]
    public void Reads_the_package_version_without_build_metadata()
    {
        var assembly = typeof(ChartAssetUrls).Assembly;
        var informationalVersion = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()!.InformationalVersion;

        Assert.Equal(informationalVersion.Split('+')[0], ChartAssetUrls.PackageVersion);
        Assert.StartsWith("17.", ChartAssetUrls.PackageVersion);
        Assert.DoesNotContain('+', ChartAssetUrls.PackageVersion);
    }
}
