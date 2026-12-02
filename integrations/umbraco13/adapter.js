(function registerChartBuilderControllers() {
  'use strict';

  function asSavedValueText(value) {
    if (value === null || value === undefined) return '';
    return typeof value === 'string' ? value : JSON.stringify(value);
  }

  var PROPERTY_EDITOR_ALIAS = 'ChartBuilder';

  function editorConfigFrom(dataTypeConfig) {
    var config = dataTypeConfig || {};
    return { colors: config.colors, allowCustomColors: config.allowCustomColors };
  }

  function spreadsheetEditorController($scope, $element, angularHelper) {
    var editor = $element[0].querySelector('chart-builder-editor');
    var dataTypeConfig = $scope.model.config || {};

    var umbracoParsedTheJsonIntoAnObject = $scope.model.value !== null && typeof $scope.model.value === 'object';
    if (umbracoParsedTheJsonIntoAnObject) $scope.model.value = asSavedValueText($scope.model.value);
    editor.config = editorConfigFrom(dataTypeConfig);
    editor.value = $scope.model.value;
    editor.readonly = Boolean($scope.readonly);

    function copyEditorValueToModel(event) {
      if (event.target !== editor) return;
      $scope.$evalAsync(function markContentAsChanged() {
        $scope.model.value = editor.value;
        var form = angularHelper.getCurrentForm($scope);
        if (form) form.$setDirty();
      });
    }

    function copyModelValueToEditor(value) {
      var text = asSavedValueText(value);
      if (text !== editor.value) editor.value = text;
    }

    editor.addEventListener('change', copyEditorValueToModel);
    var stopWatchingModel = $scope.$watch('model.value', copyModelValueToEditor);

    $scope.$on('$destroy', function cleanUp() {
      stopWatchingModel();
      editor.removeEventListener('change', copyEditorValueToModel);
    });
  }

  angular.module('umbraco').controller('ChartBuilder.PropertyEditorController', [
    '$scope', '$element', 'angularHelper', spreadsheetEditorController,
  ]);

  function findSpreadsheetProperty(block) {
    var variants = (block && block.content && block.content.variants) || [];
    for (var v = 0; v < variants.length; v++) {
      var tabs = variants[v].tabs || [];
      for (var t = 0; t < tabs.length; t++) {
        var properties = tabs[t].properties || [];
        for (var p = 0; p < properties.length; p++) {
          if (properties[p].editor === PROPERTY_EDITOR_ALIAS) return properties[p];
        }
      }
    }
    return null;
  }

  function blockPreviewController($scope, $element) {
    var preview = $element[0].querySelector('chart-builder-preview');

    function currentValue() {
      var property = findSpreadsheetProperty($scope.block);
      return property ? asSavedValueText(property.value) : '';
    }

    var property = findSpreadsheetProperty($scope.block);
    preview.config = editorConfigFrom(property && property.config);
    var stopWatchingValue = $scope.$watch(currentValue, function showValue(value) { preview.value = value; });
    $scope.$on('$destroy', stopWatchingValue);
  }

  angular.module('umbraco').controller('ChartBuilder.BlockPreviewController', [
    '$scope', '$element', blockPreviewController,
  ]);
})();
