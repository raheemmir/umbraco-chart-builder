const PROPERTY_EDITOR_UI_ALIAS = 'ChartBuilder';
const MANIFEST_ALIAS_PREFIX = 'ChartBuilder.BlockPreview.';
const PAGE_SIZE = 1000;

const toConfig = (values) => Object.fromEntries((values ?? []).map(({ alias, value }) => [alias, value]));

async function findBlocksUsingTheEditor() {
  const { DataTypeService } = await import('@umbraco-cms/backoffice/external/backend-api');
  const { data: dataTypes } = await DataTypeService.getFilterDataType({ query: { editorUiAlias: PROPERTY_EDITOR_UI_ALIAS, take: PAGE_SIZE } });

  const blocks = new Map();
  for (const { id } of dataTypes?.items ?? []) {
    const [{ data: dataType }, { data: references }] = await Promise.all([
      DataTypeService.getDataTypeById({ path: { id } }),
      DataTypeService.getDataTypeByIdReferencedBy({ path: { id }, query: { take: PAGE_SIZE } }),
    ]);
    const config = toConfig(dataType?.values);
    for (const reference of references?.items ?? []) {
      const contentTypeAlias = reference.documentType?.alias;
      if (contentTypeAlias && !blocks.has(contentTypeAlias)) blocks.set(contentTypeAlias, { propertyAlias: reference.alias, config });
    }
  }
  return blocks;
}

export async function onInit(_host, extensionRegistry) {
  const blocks = await findBlocksUsingTheEditor();
  extensionRegistry.registerMany([...blocks].map(([contentTypeAlias, source]) => ({
    type: 'blockEditorCustomView',
    alias: `${MANIFEST_ALIAS_PREFIX}${contentTypeAlias}`,
    name: `Chart Builder preview for ${contentTypeAlias}`,
    forContentTypeAlias: contentTypeAlias,
    element: async () => ({ element: (await import('./block-preview-element.js')).blockPreviewElementFor(contentTypeAlias, source) }),
  })));
}
