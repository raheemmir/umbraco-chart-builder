using Microsoft.Extensions.DependencyInjection;
using Umbraco.Cms.Core.Composing;
using Umbraco.Cms.Core.DependencyInjection;

namespace ChartBuilder.Umbraco.Configuration;

public sealed class ChartBuilderComposer : IComposer
{
    public void Compose(IUmbracoBuilder builder) =>
        builder.Services.Configure<ChartBuilderOptions>(builder.Config.GetSection(ChartBuilderOptions.SectionName));
}
