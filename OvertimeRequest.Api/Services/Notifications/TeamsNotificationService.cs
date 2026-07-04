using System.Net;
using System.Net.Http.Json;
using System.Text.RegularExpressions;
using Microsoft.Extensions.Options;

namespace OvertimeRequest.Api.Services.Notifications;

public interface ITeamsNotificationService
{
    Task NotifyTaskAssignedAsync(string recipientEmail, TaskAssignedNotification payload);
    Task NotifyOvertimeRequestAsync(string recipientEmail, OvertimeRequestNotification payload);
    Task NotifyRequesterStatusAsync(string recipientEmail, OvertimeRequestStatusNotification payload);
}

public enum OvertimeRequestOutcome
{
    PMDenied,
    PMApprovedPendingGM,
    GMDenied,
    FullyApproved
}

public record OvertimeRequestStatusNotification(
    int RequestId,
    string RequesterName,
    string ProjectId,
    string ProjectName,
    decimal EstimatedHours,
    decimal? ActualHours,
    string? Reason,
    string? ApproverName,
    OvertimeRequestOutcome Outcome);

public record TaskAssignedNotification(
    string ProjectId,
    string ProjectName,
    string TaskName,
    string? Description,
    DateTime StartDate,
    DateTime EndDate,
    decimal EstimatedHours,
    string Priority,
    string Status,
    string AssignerName,
    string AssigneeName,
    int TaskId);

public record OvertimeRequestNotification(
    int RequestId,
    string RequesterName,
    string ProjectId,
    string ProjectName,
    decimal EstimatedHours,
    DateTime RequestedAt,
    string? Reason,
    string ApproverName,
    string ApproverRole);

/// <summary>
/// Sends Adaptive Card notifications via the Example Teams Notify API.
/// Registered as Singleton: the service has no per-request state and is
/// invoked in fire-and-forget style from task creation, which can outlive
/// the originating HTTP request scope.
/// </summary>
public class TeamsNotificationService : ITeamsNotificationService
{
    // Email format check — matches the most common cases and is good enough
    // for catching programmer errors before hitting the notify API's own validation.
    private static readonly Regex EmailPattern = new(
        @"^[^@\s]+@[^@\s]+\.[^@\s]+$",
        RegexOptions.Compiled | RegexOptions.IgnoreCase);

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly TeamsNotifyOptions _options;
    private readonly ILogger<TeamsNotificationService> _logger;

    public TeamsNotificationService(
        IHttpClientFactory httpClientFactory,
        IOptions<TeamsNotifyOptions> options,
        ILogger<TeamsNotificationService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _options = options.Value;
        _logger = logger;
    }

    public async Task NotifyTaskAssignedAsync(string recipientEmail, TaskAssignedNotification p)
    {
        if (string.IsNullOrWhiteSpace(recipientEmail) || !EmailPattern.IsMatch(recipientEmail))
        {
            _logger.LogWarning("Skipping Teams notification — invalid recipient email '{Email}' for task {TaskId}",
                recipientEmail, p.TaskId);
            return;
        }

        try
        {
            var body = BuildRequestBody(recipientEmail, p);
            await PostWithRetryAsync(body, recipientEmail, p.TaskId);
        }
        catch (Exception ex)
        {
            // Fire-and-forget: never let notifications break task creation.
            _logger.LogError(ex, "Failed to send Teams notification to {Email}", recipientEmail);
        }
    }

    public async Task NotifyOvertimeRequestAsync(string recipientEmail, OvertimeRequestNotification p)
    {
        if (string.IsNullOrWhiteSpace(recipientEmail) || !EmailPattern.IsMatch(recipientEmail))
        {
            _logger.LogWarning("Skipping Teams notification — invalid recipient email '{Email}' for overtime request {RequestId}",
                recipientEmail, p.RequestId);
            return;
        }

        try
        {
            var body = BuildOvertimeRequestBody(recipientEmail, p);
            await PostWithRetryAsync(body, recipientEmail, p.RequestId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send Teams overtime notification to {Email}", recipientEmail);
        }
    }

    public async Task NotifyRequesterStatusAsync(string recipientEmail, OvertimeRequestStatusNotification p)
    {
        if (string.IsNullOrWhiteSpace(recipientEmail) || !EmailPattern.IsMatch(recipientEmail))
        {
            _logger.LogWarning("Skipping Teams notification — invalid recipient email '{Email}' for overtime status {RequestId}",
                recipientEmail, p.RequestId);
            return;
        }

        try
        {
            var body = BuildRequesterStatusBody(recipientEmail, p);
            await PostWithRetryAsync(body, recipientEmail, p.RequestId);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Failed to send Teams overtime status notification to {Email}", recipientEmail);
        }
    }

    private object BuildRequesterStatusBody(string recipientEmail, OvertimeRequestStatusNotification p)
    {
        var motiv = string.IsNullOrWhiteSpace(p.Reason) ? "—" : p.Reason;
        var decidentName = string.IsNullOrWhiteSpace(p.ApproverName) ? "—" : p.ApproverName;

        string heading;
        string rawTitle;
        string reasonLabel;
        bool showApprovedHours;

        switch (p.Outcome)
        {
            case OvertimeRequestOutcome.PMDenied:
                heading = $"Cererea ta de ore suplimentare a fost **respinsă de PM** ({decidentName}).";
                reasonLabel = "Motiv respingere";
                rawTitle = "Cerere de ore suplimentare respinsă de PM";
                showApprovedHours = false;
                break;

            case OvertimeRequestOutcome.PMApprovedPendingGM:
                heading = $"Cererea ta de ore suplimentare a fost **aprobată de PM** ({decidentName}) și așteaptă aprobarea finală de la GM.";
                reasonLabel = "Motiv PM";
                rawTitle = "Cerere aprobată de PM — în așteptarea GM";
                showApprovedHours = true;
                break;

            case OvertimeRequestOutcome.GMDenied:
                heading = $"Cererea ta de ore suplimentare a fost **respinsă de GM** ({decidentName}).";
                reasonLabel = "Motiv respingere";
                rawTitle = "Cerere de ore suplimentare respinsă de GM";
                showApprovedHours = false;
                break;

            case OvertimeRequestOutcome.FullyApproved:
                heading = $"Cererea ta de ore suplimentare a fost **aprobată** de {decidentName}. ✅";
                reasonLabel = "Motiv";
                rawTitle = "Cerere de ore suplimentare aprobată";
                showApprovedHours = true;
                break;

            default:
                throw new InvalidOperationException($"Unknown outcome: {p.Outcome}");
        }

        var approvedHoursLine = string.Empty;
        if (showApprovedHours)
        {
            var oreAprobate = p.ActualHours.HasValue
                ? $"{p.ActualHours.Value:0.##}"
                : $"{p.EstimatedHours:0.##}";
            approvedHoursLine = $"**Ore aprobate:** {oreAprobate}\n\n";
        }

        var message =
            $"Bună, **{p.RequesterName}**!\n\n" +
            $"{heading}\n\n" +
            $"**Proiect:** {p.ProjectId} — {p.ProjectName}\n\n" +
            $"**Ore estimate:** {p.EstimatedHours:0.##}\n\n" +
            approvedHoursLine +
            $"**{reasonLabel}:** {motiv}\n\n" +
            $"Apasă pe butonul de mai jos pentru a deschide aplicația.";

        var url = _options.SiteBaseUrl.TrimEnd('/');

        return new
        {
            recipients = new[] { recipientEmail },
            message = Truncate(message, _options.MaxMessageLength),
            url,
            title = Truncate(rawTitle, _options.MaxTitleLength)
        };
    }

    private object BuildOvertimeRequestBody(string recipientEmail, OvertimeRequestNotification p)
    {
        var motiv = string.IsNullOrWhiteSpace(p.Reason) ? "—" : p.Reason;

        var message =
            $"Bună, **{p.ApproverName}**!\n\n" +
            $"Ai o nouă cerere de ore suplimentare care așteaptă aprobarea ta ca **{p.ApproverRole}**.\n\n" +
            $"**Solicitant:** {p.RequesterName}\n\n" +
            $"**Proiect:** {p.ProjectId} — {p.ProjectName}\n\n" +
            $"**Ore estimate:** {p.EstimatedHours:0.##}\n\n" +
            $"**Data cererii:** {p.RequestedAt:dd.MM.yyyy}\n\n" +
            $"**Motiv:** {motiv}\n\n" +
            $"Apasă pe butonul de mai jos pentru a deschide aplicația.";

        var url = _options.SiteBaseUrl.TrimEnd('/');

        var rawTitle = $"Cerere nouă de ore suplimentare de la {p.RequesterName}";

        return new
        {
            recipients = new[] { recipientEmail },
            message = Truncate(message, _options.MaxMessageLength),
            url,
            title = Truncate(rawTitle, _options.MaxTitleLength)
        };
    }

    private object BuildRequestBody(string recipientEmail, TaskAssignedNotification p)
    {
        var descriere = string.IsNullOrWhiteSpace(p.Description) ? "—" : p.Description;
        var prioritate = TranslatePriority(p.Priority);
        var status = TranslateStatus(p.Status);

        var message =
            $"Bună, **{p.AssigneeName}**!\n\n" +
            $"**{p.AssignerName}** ți-a atribuit o nouă sarcină.\n\n" +
            $"**Proiect:** {p.ProjectId} — {p.ProjectName}\n\n" +
            $"**Sarcină:** {p.TaskName}\n\n" +
            $"**Descriere:** {descriere}\n\n" +
            $"**Data început:** {p.StartDate:dd.MM.yyyy}\n\n" +
            $"**Data sfârșit:** {p.EndDate:dd.MM.yyyy}\n\n" +
            $"**Ore estimate:** {p.EstimatedHours:0.##}\n\n" +
            $"**Prioritate:** {prioritate}\n\n" +
            $"**Status inițial:** {status}\n\n" +
            $"Apasă pe butonul de mai jos pentru a deschide sarcina.";

        var url = _options.SiteBaseUrl.TrimEnd('/');

        var rawTitle = $"Sarcină nouă atribuită: {p.TaskName}";

        return new
        {
            recipients = new[] { recipientEmail },
            message = Truncate(message, _options.MaxMessageLength),
            url,
            title = Truncate(rawTitle, _options.MaxTitleLength)
        };
    }

    private async Task PostWithRetryAsync(object body, string recipientEmail, int taskId)
    {
        var client = _httpClientFactory.CreateClient("TeamsNotify");
        var attempts = 1 + Math.Max(0, _options.ServiceUnavailableRetries);

        for (var attempt = 1; attempt <= attempts; attempt++)
        {
            var response = await client.PostAsJsonAsync("/api/notify", body);

            if (response.StatusCode == HttpStatusCode.ServiceUnavailable && attempt < attempts)
            {
                _logger.LogWarning(
                    "Teams notify 503 for {Email} (attempt {Attempt}/{Total}) — retrying in {Delay}ms",
                    recipientEmail, attempt, attempts, _options.ServiceUnavailableRetryDelayMs);
                await Task.Delay(_options.ServiceUnavailableRetryDelayMs);
                continue;
            }

            await LogResponseAsync(response, recipientEmail, taskId);
            return;
        }
    }

    private async Task LogResponseAsync(HttpResponseMessage response, string recipientEmail, int taskId)
    {
        var errBody = response.IsSuccessStatusCode
            ? null
            : await response.Content.ReadAsStringAsync();

        switch ((int)response.StatusCode)
        {
            case 202:
                var responseBody = await response.Content.ReadAsStringAsync();
                _logger.LogInformation(
                    "Teams notification queued for {Email}, task {TaskId}, response: {Body}",
                    recipientEmail, taskId, responseBody);
                break;
            case 400:
                _logger.LogWarning("Teams notify 400 Bad Request for {Email}: {Body}",
                    recipientEmail, errBody);
                break;
            case 401:
                _logger.LogError("Teams notify 401 Unauthorized — check TEAMS_NOTIFY_API_KEY");
                break;
            case 503:
                _logger.LogWarning("Teams notify 503 Service Unavailable — retries exhausted for {Email}",
                    recipientEmail);
                break;
            default:
                _logger.LogWarning("Teams notify unexpected {Status} for {Email}: {Body}",
                    response.StatusCode, recipientEmail, errBody);
                break;
        }
    }

    private static string Truncate(string value, int max) =>
        value.Length > max ? value.Substring(0, max) : value;

    private static string TranslatePriority(string priority) => priority switch
    {
        "Low" => "Scăzută",
        "Medium" => "Medie",
        "High" => "Ridicată",
        "Critical" => "Critică",
        _ => priority
    };

    private static string TranslateStatus(string status) => status switch
    {
        "ToDo" => "De făcut",
        "InProgress" => "În lucru",
        "Completed" => "Finalizată",
        _ => status
    };
}
