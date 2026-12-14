# Adding Chart Builder to an Umbraco project

This guide is for developers adding Chart Builder to a client's Umbraco 13 or 17 site, and keeping it up to date there. For what the editor does and how to render charts, see [README.md](README.md). For building and releasing Chart Builder itself, see [DEVELOPMENT.md](DEVELOPMENT.md).

Chart Builder is a NuGet package, `ChartBuilder.Umbraco`, but it isn't published to nuget.org or any other package server. Each site keeps the package file **in its own repository**, in a `local-packages/` folder. Wherever the site's code goes (another developer's machine, a build server, staging, live), the package goes with it, and .NET installs it from that folder.

## How the pieces fit together

There are two repositories: Chart Builder's own, and the client site's.

```
CHART BUILDER REPOSITORY (GitHub)
  source code: src/, integrations/, dotnet/, …
  (dist/ and artifacts/ are build output, not committed)
      │
      │  npm run package
      ▼
artifacts/nuget/
  ChartBuilder.Umbraco.13.0.0-beta.3.nupkg    for Umbraco 13
  ChartBuilder.Umbraco.17.0.0-beta.3.nupkg    for Umbraco 17
      │
      │  copy the one matching the site's Umbraco version
      │  (or download it from a GitHub Release)
      ▼
CLIENT SITE REPOSITORY (GitHub, one per site)
  local-packages/ChartBuilder.Umbraco.13.0.0-beta.3.nupkg
  nuget.config     "ChartBuilder.* comes from local-packages/"
  MySite.csproj    <PackageReference Include="ChartBuilder.Umbraco" />
  Views/…          @await Html.ChartBuilderAsync(…)
      │
      │  dotnet restore / build / publish
      ▼
EVERY ENVIRONMENT (developer machines, build server, staging, live)
  builds the same site, with the same Chart Builder version
```

* **The Chart Builder repository** holds the source. Running `npm run package` there builds the two package files into `artifacts/nuget/`: 13.x for Umbraco 13 and 17.x for Umbraco 17. Built files are not committed to the repository. Each version also gets a [GitHub Release](https://docs.github.com/en/repositories/releasing-projects-on-github/managing-releases-in-a-repository): a page on the repository's *Releases* tab with the `.nupkg` attached, named after the version (`v13.0.0-beta.3`, `v17.0.0-beta.3`). It's just a page with a file on it, not a package server, and it means nobody has to build Chart Builder to install it.
* **Each client site's repository** holds one `.nupkg` file (the one matching its Umbraco version), a `nuget.config` that tells .NET where to find it, and a one-line package reference in the site's `.csproj`. These are committed like any other file.

### What the package contains, and why it stays isolated

A `.nupkg` is a zip file. Chart Builder's contains:

* `ChartBuilder.Umbraco.dll`: the property editor's server side, the value converter (typed `ChartValue`, Delivery API), `Html.ChartBuilderAsync` and the `<chart-builder>` tag helper;
* the default view, `Views/Partials/ChartBuilder/Chart.cshtml`, compiled into the DLL;
* the browser files (backoffice editor, website script and CSS), served at `/App_Plugins/ChartBuilder/`.

**Nothing is copied into the site's folders.** The site serves the browser files and the view straight from the package. That's what keeps it isolated: no Chart Builder files mixed in with the site's own, nothing to forget when updating, and removing the package removes all of it. Don't commit a copy of `App_Plugins/ChartBuilder/` into the site.

## Install into an existing site

You need the site's Umbraco version to match a package: Umbraco 13 (.NET 8) uses the 13.x package, Umbraco 17 (.NET 10) uses 17.x. The steps use `13.0.0-beta.3`; use the version you're installing.

### 1. Get the package file

Download it from the Chart Builder repository's *Releases* tab: the release named after the version you want, for the site's Umbraco version (`v13.…` for Umbraco 13). Or build it yourself with `npm run package` in the Chart Builder repository and take the file from `artifacts/nuget/`.

### 2. Put it in `local-packages/`

Create a `local-packages/` folder at the root of the site's repository, beside the `.sln` file, and copy the one `.nupkg` in:

```
MyClientSite/                                      ← repository root
├── MyClientSite.sln
├── nuget.config                                   ← step 3
├── local-packages/
│   └── ChartBuilder.Umbraco.13.0.0-beta.3.nupkg  ← step 2
└── src/MyClientSite.Web/
    ├── MyClientSite.Web.csproj                    ← step 4
    └── Views/…                                    ← step 6
```

If the site has no `.sln` and the repository root is the project folder, put `local-packages/` and `nuget.config` beside the `.csproj` instead. Either way, `nuget.config` and `local-packages/` sit side by side, at or above the project folder.

### 3. Add `nuget.config`

Copy [examples/client-project/nuget.config](examples/client-project/nuget.config) to the repository root:

```xml
<?xml version="1.0" encoding="utf-8"?>
<configuration>
  <packageSources>
    <add key="nuget.org" value="https://api.nuget.org/v3/index.json" />
    <add key="local-packages" value="./local-packages" />
  </packageSources>
  <packageSourceMapping>
    <packageSource key="nuget.org">
      <package pattern="*" />
    </packageSource>
    <packageSource key="local-packages">
      <package pattern="ChartBuilder.*" />
    </packageSource>
  </packageSourceMapping>
</configuration>
```

* `packageSources` adds the folder as a place to look for packages, next to nuget.org. The path is relative to `nuget.config`.
* `packageSourceMapping` says `ChartBuilder.*` packages come only from that folder, and everything else (Umbraco, and the site's other packages) from nuget.org as before. A package with the same name on a public server can never be picked up by mistake.

If the site already has a `nuget.config`, merge these entries into it rather than replacing it. If it already uses `packageSourceMapping`, add only the `local-packages` source and its `ChartBuilder.*` pattern; other sources' patterns stay as they are.

### 4. Add the package reference

From the folder with the site's `.csproj`:

```bash
dotnet add package ChartBuilder.Umbraco --version 13.0.0-beta.3
```

This adds one line to the `.csproj`:

```xml
<PackageReference Include="ChartBuilder.Umbraco" Version="13.0.0-beta.3" />
```

The `--version` is required while versions end in `-beta`, because NuGet otherwise only picks final releases. If the site uses central package management (a `Directory.Packages.props` file), the version goes there instead: `<PackageVersion Include="ChartBuilder.Umbraco" Version="13.0.0-beta.3" />`.

### 5. Build, run and check

Build and start the site as usual. In the backoffice:

* *Settings → Packages → Installed* lists **Chart Builder** with its version;
* *Settings → Data Types → Create* offers the **Chart Builder** property editor (in Rich Content).

### 6. Set it up and render it

* **Backoffice:** create the Data Type, an Element Type and the blocks: [README §2](README.md#2-set-it-up-in-the-backoffice).
* **Templates:** `@await Html.ChartBuilderAsync(Model.Chart)` in a page template, or in the Block Grid or Block List component view: [README §5](README.md#5-rendering-on-the-website).
* **Styling (optional):** set the `--chart-*` CSS properties in the site's own stylesheet: [README §4](README.md#4-styling).

### 7. Commit

The whole change is:

| File | Why |
|---|---|
| `local-packages/ChartBuilder.Umbraco.13.0.0-beta.3.nupkg` | the package |
| `nuget.config` | where to find it |
| the site's `.csproj` (or `Directory.Packages.props`) | which version the site uses |
| the views that render charts, and any CSS | the site's own use of it |

**Check the `.nupkg` is really committed.** Many .NET `.gitignore` files (including Visual Studio's standard one) ignore `*.nupkg`. If `git status` doesn't show the file, add this line to the end of the site's `.gitignore`:

```gitignore
!local-packages/*.nupkg
```

`git check-ignore local-packages/*.nupkg` prints the file while it's ignored, and nothing once it's fixed.

The Data Type, document types and content are not files. They live in the database and move between environments like the rest of the site's content (next section).

## Moving between environments

There are two kinds of thing to move, and they move differently.

* **Code (git):** the `.nupkg`, `nuget.config`, the `.csproj` line and the views. Anything that builds the site from the repository (a developer's clone, a build server, a host that builds from git) restores the package from `local-packages/` with no extra setup. `dotnet publish` puts the package's browser files in the published output, so there's nothing to copy by hand.
* **Umbraco data (database):** the Chart Builder Data Type, the types that use it, and the content with its saved charts. These move however the site already moves data: uSync, Umbraco Deploy, or a database copy. To those tools a Chart Builder Data Type is a normal Data Type and a saved chart is a normal property value (JSON text).

**Deploy the code before the data.** If an environment receives a Data Type that uses Chart Builder before the package is installed there, Umbraco can't find the property editor.

**Docker builds:** a `Dockerfile` that copies only `*.csproj` before `dotnet restore` (a common pattern for caching) also needs `nuget.config` and `local-packages/` copied before that restore:

```dockerfile
COPY nuget.config ./
COPY local-packages/ ./local-packages/
COPY src/MyClientSite.Web/*.csproj ./src/MyClientSite.Web/
RUN dotnet restore src/MyClientSite.Web
```

## Updating to a new version

Each new version has a new version number, for example `13.0.0-beta.3` → `13.0.0-beta.3` → `13.0.0` → `13.0.1`. [CHANGELOG.md](CHANGELOG.md) says what changed in each.

1. Get the new `.nupkg` (step 1 above).
2. Copy it into `local-packages/` and **delete the old one**, so the folder only holds the version in use.
3. Change the version in the `.csproj`, either by editing the line or with `dotnet add package ChartBuilder.Umbraco --version 13.0.0-beta.3`.
4. Build, run, and check the backoffice and a page with a chart.
5. Commit the three changes together. Each environment gets the new version on its next deploy.

**Rolling back** is reverting that commit.

**Saved charts are not affected.** Charts are stored in format version 1 (`"version": 1` in the JSON), which is separate from the package version. Updates keep reading it, and new fields only ever get added with defaults. If the stored format ever has to change, the package that changes it also reads the old format, and the changelog says so.

**Never reuse a version number for different contents.** NuGet copies each package into a cache on every machine (`~/.nuget/packages/`) and never looks at the file again for the same version. If two builds share a number, some machines silently keep the old one. When testing an unreleased change in a site, give it its own prerelease number (for example `13.0.0-beta.3`).

## Removing Chart Builder

1. Remove the Chart Builder properties from the document and element types, and delete the Chart Builder Data Types. Content saved in those properties is deleted with them.
2. Remove the `Html.ChartBuilderAsync` and `<chart-builder>` calls from the views (and `@addTagHelper *, ChartBuilder.Umbraco` if you added it).
3. Run `dotnet remove package ChartBuilder.Umbraco`.
4. Delete the `.nupkg` from `local-packages/`, and the `local-packages` lines from `nuget.config` (or the whole folder and file, if Chart Builder was the only local package).

## Troubleshooting

| What you see | Likely cause |
|---|---|
| `NU1101: Unable to find package ChartBuilder.Umbraco` | `nuget.config` isn't at or above the project folder, the `local-packages` path is wrong, or the `.nupkg` isn't in the folder. On a build server: the `.nupkg` wasn't committed (see the `.gitignore` note in step 7). |
| `NU1102: Unable to find package ChartBuilder.Umbraco with version …` | The folder has a different version from the one in the `.csproj`. |
| `NU1202: Package ChartBuilder.Umbraco … is not compatible with net8.0` (or `net10.0`) | The wrong package for the site's Umbraco version: 13.x is for Umbraco 13 (.NET 8), 17.x for Umbraco 17 (.NET 10). |
| The Data Type says its property editor is missing | The data arrived before the code (deploy the package first), or the site wasn't restarted after installing. |
| Umbraco 13 backoffice: other packages' editors stop working too, and `/sb/umbraco-backoffice-extensions-js.js` returns 500 | A package script that Umbraco's minifier can't read; it only happens with `Debug` off. Fixed in Chart Builder 13.0.0-beta.3. After updating, delete `umbraco/Data/TEMP/Smidge/` so the old bundle isn't served from cache. |
| A new version installed but the backoffice still behaves like the old one | The version number was reused (see *Updating*), or the browser cached the old files: hard-refresh the backoffice. |
| The chart's title shows on the page but no chart | `IncludeAssets` is `false` in `appsettings.json` and the layout has no `@Html.ChartBuilderAssets()` and doesn't load `chart-builder.js` itself ([README §1](README.md#1-install)), or the browser console shows a script error from the site's own code. |

## Later: moving to a package server

If Chart Builder is later published to a NuGet server (nuget.org, a company feed), sites switch by changing the `local-packages` source in `nuget.config` to the server's URL and deleting the folder. The `.csproj` line, views and content stay as they are.
