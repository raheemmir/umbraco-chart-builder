using System.Text.Json;
using System.Text.Json.Nodes;
using ChartBuilder.Umbraco.Models;

namespace ChartBuilder.Umbraco.Tests;

public class ChartValueReaderTests
{
    private static readonly string Fixture = File.ReadAllText(Path.Combine(AppContext.BaseDirectory, "Fixtures", "chart-value-v1.json"));

    [Fact]
    public void Reads_the_chart_the_editor_saves()
    {
        var chart = ChartValueReader.Read(Fixture)!;

        Assert.Equal(1, chart.Version);
        Assert.Equal("Quarterly results", chart.Title);
        Assert.Equal(["Q1 2025", "Q2 2025", "Q3 2025"], chart.Labels);
        Assert.Equal(["Revenue", "Costs", "Margin"], chart.Series.Select(s => s.Name));
        Assert.Equal([12400, 13950, -2100.5], chart.Series[0].Values);
        Assert.Equal(2, chart.Series[0].Decimals);
        Assert.True(chart.Series[0].ShowValues);
        Assert.Equal("inside", chart.Series[0].LabelPosition);
        Assert.True(chart.Series[2].ShowValues);
        Assert.Equal("below", chart.Series[2].LabelPosition);
        Assert.Null(chart.Series[1].LabelPosition);
        Assert.Equal(1, chart.Series[2].Decimals);
        Assert.True(chart.Axes.Left.Visible);
        Assert.False(chart.Axes.Right.Visible);
        Assert.Equal([9100, null, 3000], chart.Series[1].Values);
        Assert.Equal("#f5b700", chart.Series[2].Color);
        Assert.Equal("%", chart.Series[2].Unit);
        Assert.True(chart.Stacked);
        Assert.Equal("Margin", chart.Axes.Right.Title);
        Assert.Equal(Fixture, chart.Json);
    }

    [Fact]
    public void Knows_which_series_are_shown()
    {
        var chart = ChartValueReader.Read(Fixture)!;

        Assert.Equal(["Revenue", "Margin"], chart.ShownSeries.Select(s => s.Name));
        Assert.True(chart.HasChart);
    }

    [Fact]
    public void Serializes_to_the_saved_shape_for_the_delivery_api()
    {
        var chart = ChartValueReader.Read(Fixture)!;
        var options = new JsonSerializerOptions { PropertyNamingPolicy = JsonNamingPolicy.CamelCase };

        var serialized = JsonNode.Parse(JsonSerializer.Serialize(chart, options));

        Assert.True(JsonNode.DeepEquals(JsonNode.Parse(Fixture), serialized));
    }

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("{broken")]
    [InlineData("[1,2]")]
    [InlineData("\"text\"")]
    public void Returns_null_for_empty_or_unreadable_values(string? json) => Assert.Null(ChartValueReader.Read(json));

    [Fact]
    public void Cleans_up_malformed_fields_instead_of_failing()
    {
        var chart = ChartValueReader.Read("""
            { "version": 1, "title": 5, "labels": ["a", 2, null], "stacked": "yes", "axes": "x",
              "series": [{ "name": "A", "type": "pie", "color": "red", "values": [1, "2", null] }, null, { "type": "bar" }] }
            """)!;

        Assert.Equal(string.Empty, chart.Title);
        Assert.Equal(["a", "2", string.Empty], chart.Labels);
        Assert.False(chart.Stacked);
        Assert.Equal(string.Empty, chart.Axes.Left.Title);
        Assert.True(chart.Axes.Right.Visible);
        var series = Assert.Single(chart.Series);
        Assert.Equal(("A", "bar", string.Empty, string.Empty), (series.Name, series.Type, series.Color, series.Unit));
        Assert.Null(series.Decimals);
        Assert.False(series.ShowValues);
        Assert.Null(series.LabelPosition);
        Assert.Equal([1, null, null], series.Values);
    }

    [Theory]
    [InlineData("\"middle\"")]
    [InlineData("\"Inside\"")]
    [InlineData("1")]
    [InlineData("null")]
    public void Reads_an_unknown_label_position_as_the_default(string position)
    {
        var chart = ChartValueReader.Read($$"""{ "version": 1, "labels": ["a"], "series": [{ "name": "A", "labelPosition": {{position}}, "values": [1] }] }""")!;
        Assert.Null(Assert.Single(chart.Series).LabelPosition);
    }

    [Theory]
    [InlineData("""{ "version": 0, "labels": ["a"] }""")]
    [InlineData("""{ "version": "1", "labels": ["a"] }""")]
    [InlineData("""{ "data": "A\tB\nx\t1", "chart": { "title": "One" } }""")]
    [InlineData("""{ "title": "No version" }""")]
    public void Treats_anything_without_a_supported_version_as_no_chart(string json) => Assert.Null(ChartValueReader.Read(json));

    [Theory]
    [InlineData("#00C85A", "#00c85a")]
    [InlineData("00c85a", "#00c85a")]
    [InlineData("#abc", "#abc")]
    [InlineData("#00c85a80", "#00c85a80")]
    [InlineData("red", "")]
    [InlineData("#12", "")]
    [InlineData(null, "")]
    public void Accepts_only_hex_colours(string? input, string expected) => Assert.Equal(expected, ChartValueReader.ToHexColor(input));
}
