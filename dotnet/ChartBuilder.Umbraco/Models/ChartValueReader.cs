using System.Globalization;
using System.Text.Json;

namespace ChartBuilder.Umbraco.Models;

public static class ChartValueReader
{
    private const int UnversionedValue = 0;
    private const int MaximumDecimals = 10;
    private const string HexDigits = "0123456789abcdef";
    private static readonly int[] HexColorLengths = [3, 4, 6, 8];

    public static ChartValue? Read(string? json)
    {
        if (string.IsNullOrWhiteSpace(json))
        {
            return null;
        }

        try
        {
            using var document = JsonDocument.Parse(json);
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object)
            {
                return null;
            }

            var version = ReadVersion(root);
            return version >= ChartValue.CurrentVersion ? ReadChart(root, json) with { Version = version } : null;
        }
        catch (JsonException)
        {
            return null;
        }
    }

    public static string ToHexColor(string? value)
    {
        var text = (value ?? string.Empty).Trim().ToLowerInvariant();
        var digits = text.StartsWith('#') ? text[1..] : text;
        var isHex = HexColorLengths.Contains(digits.Length) && digits.All(HexDigits.Contains);
        return isHex ? $"#{digits}" : string.Empty;
    }

    private static int ReadVersion(JsonElement root) =>
        root.TryGetProperty("version", out var version) && version.ValueKind == JsonValueKind.Number && version.TryGetDouble(out var number)
            ? (int)Math.Floor(number)
            : UnversionedValue;

    private static ChartValue ReadChart(JsonElement root, string json) => new()
    {
        Title = ReadString(root, "title"),
        Description = ReadString(root, "description"),
        Source = ReadString(root, "source"),
        LabelColumn = ReadString(root, "labelColumn"),
        Labels = ReadArray(root, "labels").Select(ReadLabel).ToList(),
        Series = ReadArray(root, "series").Where(series => series.ValueKind == JsonValueKind.Object && ReadOptionalString(series, "name") is not null).Select(ReadSeries).ToList(),
        Stacked = ReadTrue(root, "stacked"),
        Axes = new ChartAxes(ReadAxis(root, "left"), ReadAxis(root, "right")),
        Json = json,
    };

    private static ChartSeries ReadSeries(JsonElement series)
    {
        var type = ReadString(series, "type");
        return new ChartSeries(
            Name: ReadString(series, "name"),
            Type: ChartSeriesTypes.All.Contains(type) ? type : ChartSeriesTypes.Bar,
            Color: ToHexColor(ReadOptionalString(series, "color")),
            Unit: ReadString(series, "unit"),
            Decimals: ReadDecimals(series),
            ShowValues: ReadTrue(series, "showValues"),
            LabelPosition: ReadLabelPosition(series),
            Values: ReadArray(series, "values").Select(ReadNumber).ToList());
    }

    private static ChartAxis ReadAxis(JsonElement root, string side)
    {
        var axes = ReadObject(root, "axes");
        var axis = axes is { } a ? ReadObject(a, side) : null;
        return axis is { } found
            ? new ChartAxis(ReadString(found, "title"), !(found.TryGetProperty("visible", out var visible) && visible.ValueKind == JsonValueKind.False))
            : new ChartAxis(string.Empty);
    }

    private static string? ReadLabelPosition(JsonElement series) =>
        ReadOptionalString(series, "labelPosition") is { } position && ChartLabelPositions.All.Contains(position) ? position : null;

    private static int? ReadDecimals(JsonElement series) =>
        series.TryGetProperty("decimals", out var decimals) && decimals.ValueKind == JsonValueKind.Number && decimals.TryGetInt32(out var count) && count is >= 0 and <= MaximumDecimals
            ? count
            : null;

    private static bool ReadTrue(JsonElement element, string name) =>
        element.TryGetProperty(name, out var property) && property.ValueKind == JsonValueKind.True;

    private static double? ReadNumber(JsonElement value) =>
        value.ValueKind == JsonValueKind.Number && value.TryGetDouble(out var number) && double.IsFinite(number) ? number : null;

    private static string ReadLabel(JsonElement label) => label.ValueKind switch
    {
        JsonValueKind.String => label.GetString() ?? string.Empty,
        JsonValueKind.Number => label.GetDouble().ToString(CultureInfo.InvariantCulture),
        JsonValueKind.True => "true",
        JsonValueKind.False => "false",
        _ => string.Empty,
    };

    private static IEnumerable<JsonElement> ReadArray(JsonElement element, string name) =>
        element.TryGetProperty(name, out var property) && property.ValueKind == JsonValueKind.Array ? property.EnumerateArray() : [];

    private static JsonElement? ReadObject(JsonElement element, string name) =>
        element.TryGetProperty(name, out var property) && property.ValueKind == JsonValueKind.Object ? property : null;

    private static string? ReadOptionalString(JsonElement element, string name) =>
        element.TryGetProperty(name, out var property) && property.ValueKind == JsonValueKind.String ? property.GetString() : null;

    private static string ReadString(JsonElement element, string name) => ReadOptionalString(element, name) ?? string.Empty;
}
