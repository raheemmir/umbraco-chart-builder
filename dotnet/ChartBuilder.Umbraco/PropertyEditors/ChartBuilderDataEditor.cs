using Umbraco.Cms.Core.PropertyEditors;

namespace ChartBuilder.Umbraco.PropertyEditors;

[DataEditor(ChartBuilderConstants.PropertyEditorAlias, ValueType = ValueTypes.Json, ValueEditorIsReusable = true)]
public sealed class ChartBuilderDataEditor : DataEditor
{
    public ChartBuilderDataEditor(IDataValueEditorFactory dataValueEditorFactory)
        : base(dataValueEditorFactory)
    {
    }
}
