namespace ChartBuilder.Umbraco.Rendering;

public sealed record ChartRenderOptions
{
    public bool Manual { get; init; }

    public string? CssClass { get; init; }
}
