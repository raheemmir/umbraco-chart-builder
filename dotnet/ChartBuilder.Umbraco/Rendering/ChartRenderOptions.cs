namespace ChartBuilder.Umbraco.Rendering;

public sealed record ChartRenderOptions
{
    public bool? IncludeAssets { get; init; }

    public bool Manual { get; init; }

    public string? CssClass { get; init; }
}
