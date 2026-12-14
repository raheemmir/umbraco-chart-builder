import { defineConfig } from 'vite';
import { cpSync, rmSync } from 'node:fs';
import { resolve } from 'node:path';

const root = import.meta.dirname;
const path = (...parts) => resolve(root, ...parts);

const UMBRACO_VERSIONS = {
  umbraco13: { format: 'iife', bundle: 'editor.bundle.min.js', files: ['package.manifest', 'editor.html', 'adapter.js', 'block-preview.html'] },
  umbraco17: { format: 'es', bundle: 'editor.bundle.js', files: ['umbraco-package.json', 'adapter.js', 'block-preview.js', 'block-preview-element.js'] },
};

const libraryBuild = (entry, format, name, fileName) => ({
  target: 'es2020',
  minify: true,
  lib: { entry: path(entry), formats: [format], name, fileName: () => fileName },
});

function buildBackofficeEditor(version) {
  const outDir = path(`dist/${version}/ChartBuilder`);
  const { format, bundle, files } = UMBRACO_VERSIONS[version];
  return {
    publicDir: false,
    build: { outDir, emptyOutDir: true, ...libraryBuild('src/editor/chart-builder-editor.js', format, 'ChartBuilderEditor', bundle) },
    plugins: [{
      name: 'copy-backoffice-files',
      closeBundle() {
        cpSync(path('src/editor/editor.css'), resolve(outDir, 'editor.css'));
        for (const file of files) cpSync(path(`integrations/${version}/${file}`), resolve(outDir, file));
      },
    }],
  };
}

const WEBSITE_BUILDS = Object.freeze({
  site: { entry: 'src/website/website-renderer.js', fileName: 'chart-builder.js', copiesSharedFiles: true },
  'site-page-chartjs': { entry: 'src/website/website-renderer-page-chartjs.js', fileName: 'chart-builder.no-chartjs.js', copiesSharedFiles: false },
});

function copySharedSiteFiles(pluginDir) {
  cpSync(path('src/rendering/chart-builder.css'), resolve(pluginDir, 'chart-builder.css'));
  cpSync(path('examples/chart-builder-theme.css'), resolve(pluginDir, 'chart-builder-theme.example.css'));
}

function buildWebsiteRenderer({ entry, fileName, copiesSharedFiles }) {
  const outDir = path('dist/.site-build');
  return {
    publicDir: false,
    build: { outDir, emptyOutDir: true, ...libraryBuild(entry, 'iife', 'ChartBuilderBundle', fileName) },
    plugins: [{
      name: 'copy-site-files',
      closeBundle() {
        for (const version of Object.keys(UMBRACO_VERSIONS)) {
          const pluginDir = path(`dist/${version}/ChartBuilder`);
          cpSync(resolve(outDir, fileName), resolve(pluginDir, fileName));
          if (copiesSharedFiles) copySharedSiteFiles(pluginDir);
        }
        rmSync(outDir, { recursive: true, force: true });
      },
    }],
  };
}

export default defineConfig(({ command, mode }) => {
  if (command === 'build' && WEBSITE_BUILDS[mode]) return buildWebsiteRenderer(WEBSITE_BUILDS[mode]);
  if (command === 'build' && UMBRACO_VERSIONS[mode]) return buildBackofficeEditor(mode);
  return { test: { include: ['tests/unit/**/*.test.js'], environment: 'node' } };
});
