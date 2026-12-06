using System.Reflection;

namespace ChartBuilder.Umbraco.Rendering;

internal static class ChartAssetUrls
{
    private const string VersionParameter = "v";
    private const char BuildMetadataSeparator = '+';

    public static string PackageVersion { get; } = ReadPackageVersion(typeof(ChartAssetUrls).Assembly);

    public static string Versioned(string path) => WithVersion(path, PackageVersion);

    public static string WithVersion(string path, string version) =>
        string.IsNullOrEmpty(version) ? path : $"{path}?{VersionParameter}={Uri.EscapeDataString(version)}";

    public static string ReadPackageVersion(Assembly assembly)
    {
        var informationalVersion = assembly.GetCustomAttribute<AssemblyInformationalVersionAttribute>()?.InformationalVersion;
        if (string.IsNullOrEmpty(informationalVersion))
        {
            return assembly.GetName().Version?.ToString() ?? string.Empty;
        }

        var metadataStart = informationalVersion.IndexOf(BuildMetadataSeparator);
        return metadataStart < 0 ? informationalVersion : informationalVersion[..metadataStart];
    }
}
