using System.Text.RegularExpressions;

namespace AIWorkoutNow.Api.Services;

/// <summary>
/// Validates the Associates tracking ID from SSM /aiworkoutnow/amazon-associate-id.
/// Unverified IDs are rejected. The confirmed ID is never hardcoded here.
/// </summary>
public static class AmazonAssociateTag
{
    public static readonly TimeSpan RefreshInterval = TimeSpan.FromMinutes(5);

    private static readonly HashSet<string> Rejected = new(StringComparer.OrdinalIgnoreCase)
    {
        "a27a1e1fq1ncs-20",
        "aiworkoutnow-20",
    };

    private static readonly Regex ValidTag = new(
        "^[A-Za-z0-9]{2,40}-20$",
        RegexOptions.CultureInvariant | RegexOptions.Compiled);

    public static bool TryNormalize(string? raw, out string tag, out string? error)
    {
        tag = "";
        var value = (raw ?? "").Trim();
        if (value.Length == 0)
        {
            error = "Amazon associate tracking ID is not configured. Links omit the tag. Refresh interval: 5 minutes.";
            return false;
        }

        if (Rejected.Contains(value))
        {
            error = $"Rejected unverified Amazon tracking ID '{value}'. Update SSM /aiworkoutnow/amazon-associate-id. Refresh interval: 5 minutes.";
            return false;
        }

        if (!ValidTag.IsMatch(value))
        {
            error = "Amazon associate tracking ID is not a valid Associates tag. Links omit the tag. Refresh interval: 5 minutes.";
            return false;
        }

        tag = value;
        error = null;
        return true;
    }
}
