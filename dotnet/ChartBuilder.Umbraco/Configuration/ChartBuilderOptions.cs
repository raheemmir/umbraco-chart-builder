namespace ChartBuilder.Umbraco.Configuration;

public sealed class ChartBuilderOptions
{
    public const string SectionName = "ChartBuilder";

    public bool IncludeAssets { get; set; } = true;

    public bool UsePageChartJs { get; set; }
}
