using System.Text.Json.Serialization;

namespace ChartBuilder.Umbraco.Models;

public static class ChartSeriesTypes
{
    public const string Bar = "bar";
    public const string Line = "line";
    public const string Off = "off";

    internal static readonly IReadOnlyList<string> All = [Bar, Line, Off];
}

public static class ChartLabelPositions
{
    public const string Outside = "outside";
    public const string Inside = "inside";
    public const string Centre = "centre";
    public const string Above = "above";
    public const string Below = "below";

    internal static readonly IReadOnlyList<string> All = [Outside, Inside, Centre, Above, Below];
}

public sealed record ChartAxis(string Title, bool Visible = true);

public sealed record ChartAxes(ChartAxis Left, ChartAxis Right);

public sealed record ChartSeries(string Name, string Type, string Color, string Unit, int? Decimals, bool ShowValues, string? LabelPosition, IReadOnlyList<double?> Values)
{
    [JsonIgnore]
    public bool IsShown => Type != ChartSeriesTypes.Off;
}

public sealed record ChartValue
{
    public const int CurrentVersion = 1;

    public int Version { get; init; } = CurrentVersion;

    public string Title { get; init; } = string.Empty;

    public string Description { get; init; } = string.Empty;

    public string Source { get; init; } = string.Empty;

    public string LabelColumn { get; init; } = string.Empty;

    public IReadOnlyList<string> Labels { get; init; } = [];

    public IReadOnlyList<ChartSeries> Series { get; init; } = [];

    public bool Stacked { get; init; }

    public ChartAxes Axes { get; init; } = new(new ChartAxis(string.Empty), new ChartAxis(string.Empty));

    [JsonIgnore]
    public string Json { get; init; } = string.Empty;

    [JsonIgnore]
    public IEnumerable<ChartSeries> ShownSeries => Series.Where(series => series.IsShown);

    [JsonIgnore]
    public bool HasChart => Labels.Count > 0 && ShownSeries.Any();
}
