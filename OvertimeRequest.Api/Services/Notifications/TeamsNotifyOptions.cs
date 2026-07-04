namespace OvertimeRequest.Api.Services.Notifications;

/// <summary>
/// Strongly-typed configuration for the Teams notification integration.
/// Bound from the "TeamsNotify" section of appsettings.json
/// and overridable via environment variables.
/// </summary>
public class TeamsNotifyOptions
{
    public const string SectionName = "TeamsNotify";

    /// <summary>Base URL of the notify API (per integration-guide).</summary>
    public string ApiEndpoint { get; set; } = string.Empty;

    /// <summary>API key sent as the X-Api-Key header.</summary>
    public string ApiKey { get; set; } = string.Empty;

    /// <summary>Base URL of the host app, used to build the card's "Open Link" target.</summary>
    public string SiteBaseUrl { get; set; } = "http://localhost:3000";

    public int RequestTimeoutSeconds { get; set; } = 10;
    public int MaxMessageLength { get; set; } = 4000;
    public int MaxTitleLength { get; set; } = 200;
    public int ServiceUnavailableRetries { get; set; } = 2;
    public int ServiceUnavailableRetryDelayMs { get; set; } = 1500;
}
