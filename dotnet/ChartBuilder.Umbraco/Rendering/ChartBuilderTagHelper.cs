using ChartBuilder.Umbraco.Models;
using Microsoft.AspNetCore.Mvc.Rendering;
using Microsoft.AspNetCore.Mvc.ViewFeatures;
using Microsoft.AspNetCore.Razor.TagHelpers;
using Umbraco.Extensions;

namespace ChartBuilder.Umbraco.Rendering;

[HtmlTargetElement("chart-builder", TagStructure = TagStructure.WithoutEndTag)]
public sealed class ChartBuilderTagHelper : TagHelper
{
    private readonly IHtmlHelper _htmlHelper;

    public ChartBuilderTagHelper(IHtmlHelper htmlHelper) => _htmlHelper = htmlHelper;

    [ViewContext]
    [HtmlAttributeNotBound]
    public ViewContext ViewContext { get; set; } = null!;

    public ChartValue? Value { get; set; }

    public bool Manual { get; set; }

    public bool? IncludeAssets { get; set; }

    [HtmlAttributeName("class")]
    public string? CssClass { get; set; }

    public override async Task ProcessAsync(TagHelperContext context, TagHelperOutput output)
    {
        ((IViewContextAware)_htmlHelper).Contextualize(ViewContext);
        output.TagName = null;
        var options = new ChartRenderOptions { Manual = Manual, IncludeAssets = IncludeAssets, CssClass = CssClass };
        output.Content.SetHtmlContent(await _htmlHelper.ChartBuilderAsync(Value, options));
    }
}
