using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.Logging.Abstractions;
using Microsoft.Extensions.Options;
using Moq;
using Moq.Protected;
using OvertimeRequest.Api.Services.Notifications;
using Xunit;

namespace OvertimeRequest.Api.Tests.Notifications;

/// <summary>
/// Unit tests for <see cref="TeamsNotificationService"/>. The HTTP boundary
/// is mocked via a fake <see cref="HttpMessageHandler"/> so no real calls
/// are made to the notify API.
/// </summary>
public class TeamsNotificationServiceTests
{
    private static TaskAssignedNotification SamplePayload(int taskId = 42) => new(
        ProjectId: "000_2025",
        ProjectName: "Formare Continuă 2025",
        TaskName: "Implementare autentificare",
        Description: "Detalii despre sarcină",
        StartDate: new DateTime(2026, 4, 15),
        EndDate: new DateTime(2026, 5, 1),
        EstimatedHours: 40m,
        Priority: "Low",
        Status: "ToDo",
        AssignerName: "Mihai Toderici",
        AssigneeName: "Ion Popescu",
        TaskId: taskId);

    private static OvertimeRequestNotification SampleOvertimePayload(int requestId = 101) => new(
        RequestId: requestId,
        RequesterName: "Ion Popescu",
        ProjectId: "000_2025",
        ProjectName: "Formare Continuă 2025",
        EstimatedHours: 4.5m,
        RequestedAt: new DateTime(2026, 4, 20),
        Reason: "Finalizare modul autentificare",
        ApproverName: "Mihai Toderici",
        ApproverRole: "GM");

    private static OvertimeRequestStatusNotification SampleStatusPayload(
        OvertimeRequestOutcome outcome,
        int requestId = 202,
        string? reason = "Motivul deciziei",
        decimal? actualHours = 4.0m) => new(
        RequestId: requestId,
        RequesterName: "Ion Popescu",
        ProjectId: "000_2025",
        ProjectName: "Formare Continuă 2025",
        EstimatedHours: 4.5m,
        ActualHours: actualHours,
        Reason: reason,
        ApproverName: "Mihai Toderici",
        Outcome: outcome);

    private static (TeamsNotificationService svc, CapturingHandler handler) BuildService(
        HttpStatusCode[] responseSequence,
        TeamsNotifyOptions? options = null)
    {
        options ??= new TeamsNotifyOptions
        {
            ApiEndpoint = "https://notify.test",
            ApiKey = "test-key",
            SiteBaseUrl = "https://pontaj.test",
            RequestTimeoutSeconds = 5,
            MaxMessageLength = 4000,
            MaxTitleLength = 200,
            ServiceUnavailableRetries = 2,
            ServiceUnavailableRetryDelayMs = 1 // fast tests
        };

        var handler = new CapturingHandler(responseSequence);
        var httpClient = new HttpClient(handler) { BaseAddress = new Uri(options.ApiEndpoint) };
        httpClient.DefaultRequestHeaders.Add("X-Api-Key", options.ApiKey);

        var factory = new Mock<IHttpClientFactory>();
        factory.Setup(f => f.CreateClient("TeamsNotify")).Returns(httpClient);

        var svc = new TeamsNotificationService(
            factory.Object,
            Options.Create(options),
            NullLogger<TeamsNotificationService>.Instance);

        return (svc, handler);
    }

    [Fact]
    public async Task NotifyTaskAssignedAsync_PostsExpectedPayload_WhenRecipientIsValid()
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        await svc.NotifyTaskAssignedAsync("ion@example.com", SamplePayload());

        Assert.Single(handler.Requests);
        var req = handler.Requests[0];

        Assert.Equal(HttpMethod.Post, req.Method);
        Assert.EndsWith("/api/notify", req.RequestUri!.AbsolutePath);

        var json = handler.RequestBodies[0];
        using var doc = JsonDocument.Parse(json);
        var root = doc.RootElement;

        Assert.Equal("ion@example.com", root.GetProperty("recipients")[0].GetString());
        Assert.Contains("Ion Popescu", root.GetProperty("message").GetString());
        Assert.Contains("Mihai Toderici", root.GetProperty("message").GetString());
        Assert.Contains("000_2025", root.GetProperty("message").GetString());
        Assert.Contains("15.04.2026", root.GetProperty("message").GetString());
        Assert.Equal("https://pontaj.test", root.GetProperty("url").GetString());
        Assert.StartsWith("Sarcină nouă atribuită:", root.GetProperty("title").GetString());
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("not-an-email")]
    [InlineData("missing-domain@")]
    [InlineData("@missing-local.com")]
    public async Task NotifyTaskAssignedAsync_SkipsHttpCall_WhenRecipientIsInvalid(string email)
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        await svc.NotifyTaskAssignedAsync(email, SamplePayload());

        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task NotifyTaskAssignedAsync_TruncatesMessage_ToMaxLength()
    {
        var opts = new TeamsNotifyOptions
        {
            ApiEndpoint = "https://notify.test",
            ApiKey = "k",
            SiteBaseUrl = "https://pontaj.test",
            MaxMessageLength = 200,
            MaxTitleLength = 200,
            ServiceUnavailableRetryDelayMs = 1
        };
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted }, opts);

        // Long description forces the full message past 200 chars.
        var payload = SamplePayload() with { Description = new string('x', 5000) };
        await svc.NotifyTaskAssignedAsync("ion@example.com", payload);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var message = doc.RootElement.GetProperty("message").GetString()!;
        Assert.Equal(200, message.Length);
    }

    [Fact]
    public async Task NotifyTaskAssignedAsync_Retries_On503_AndSucceedsAfterRetry()
    {
        var (svc, handler) = BuildService(new[]
        {
            HttpStatusCode.ServiceUnavailable,
            HttpStatusCode.ServiceUnavailable,
            HttpStatusCode.Accepted
        });

        await svc.NotifyTaskAssignedAsync("ion@example.com", SamplePayload());

        Assert.Equal(3, handler.Requests.Count);
    }

    [Fact]
    public async Task NotifyTaskAssignedAsync_StopsAfterConfiguredRetries_When503Persists()
    {
        var opts = new TeamsNotifyOptions
        {
            ApiEndpoint = "https://notify.test",
            ApiKey = "k",
            SiteBaseUrl = "https://pontaj.test",
            MaxMessageLength = 4000,
            MaxTitleLength = 200,
            ServiceUnavailableRetries = 2, // initial + 2 retries = 3 total attempts
            ServiceUnavailableRetryDelayMs = 1
        };
        var (svc, handler) = BuildService(Enumerable.Repeat(
            HttpStatusCode.ServiceUnavailable, 10).ToArray(), opts);

        await svc.NotifyTaskAssignedAsync("ion@example.com", SamplePayload());

        Assert.Equal(3, handler.Requests.Count);
    }

    [Fact]
    public async Task NotifyTaskAssignedAsync_SwallowsExceptions_DoesNotThrow()
    {
        var options = new TeamsNotifyOptions
        {
            ApiEndpoint = "https://notify.test",
            ApiKey = "k",
            SiteBaseUrl = "https://pontaj.test",
            MaxMessageLength = 4000,
            MaxTitleLength = 200,
            ServiceUnavailableRetries = 0,
            ServiceUnavailableRetryDelayMs = 1
        };

        var factory = new Mock<IHttpClientFactory>();
        var throwingHandler = new ThrowingHandler();
        var httpClient = new HttpClient(throwingHandler) { BaseAddress = new Uri(options.ApiEndpoint) };
        factory.Setup(f => f.CreateClient("TeamsNotify")).Returns(httpClient);

        var svc = new TeamsNotificationService(
            factory.Object,
            Options.Create(options),
            NullLogger<TeamsNotificationService>.Instance);

        // Must not throw even when the HTTP layer blows up — fire-and-forget guarantee.
        await svc.NotifyTaskAssignedAsync("ion@example.com", SamplePayload());
    }

    [Fact]
    public async Task NotifyOvertimeRequestAsync_PostsExpectedPayload_WhenRecipientIsValid()
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        await svc.NotifyOvertimeRequestAsync("mihai@example.com", SampleOvertimePayload());

        Assert.Single(handler.Requests);
        var req = handler.Requests[0];

        Assert.Equal(HttpMethod.Post, req.Method);
        Assert.EndsWith("/api/notify", req.RequestUri!.AbsolutePath);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var root = doc.RootElement;

        Assert.Equal("mihai@example.com", root.GetProperty("recipients")[0].GetString());
        var message = root.GetProperty("message").GetString()!;
        Assert.Contains("Mihai Toderici", message);
        Assert.Contains("Ion Popescu", message);
        Assert.Contains("**GM**", message);
        Assert.Contains("000_2025", message);
        Assert.Contains("Finalizare modul autentificare", message);
        Assert.Contains("20.04.2026", message);
        Assert.Equal("https://pontaj.test", root.GetProperty("url").GetString());
        Assert.StartsWith("Cerere nouă de ore suplimentare de la", root.GetProperty("title").GetString());
    }

    [Fact]
    public async Task NotifyOvertimeRequestAsync_FallsBackToDash_WhenReasonIsBlank()
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        var payload = SampleOvertimePayload() with { Reason = "   " };
        await svc.NotifyOvertimeRequestAsync("mihai@example.com", payload);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var message = doc.RootElement.GetProperty("message").GetString()!;
        Assert.Contains("**Motiv:** —", message);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("not-an-email")]
    [InlineData("missing-domain@")]
    [InlineData("@missing-local.com")]
    public async Task NotifyOvertimeRequestAsync_SkipsHttpCall_WhenRecipientIsInvalid(string email)
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        await svc.NotifyOvertimeRequestAsync(email, SampleOvertimePayload());

        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task NotifyOvertimeRequestAsync_TruncatesMessage_ToMaxLength()
    {
        var opts = new TeamsNotifyOptions
        {
            ApiEndpoint = "https://notify.test",
            ApiKey = "k",
            SiteBaseUrl = "https://pontaj.test",
            MaxMessageLength = 200,
            MaxTitleLength = 200,
            ServiceUnavailableRetryDelayMs = 1
        };
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted }, opts);

        var payload = SampleOvertimePayload() with { Reason = new string('x', 5000) };
        await svc.NotifyOvertimeRequestAsync("mihai@example.com", payload);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var message = doc.RootElement.GetProperty("message").GetString()!;
        Assert.Equal(200, message.Length);
    }

    [Fact]
    public async Task NotifyOvertimeRequestAsync_SwallowsExceptions_DoesNotThrow()
    {
        var options = new TeamsNotifyOptions
        {
            ApiEndpoint = "https://notify.test",
            ApiKey = "k",
            SiteBaseUrl = "https://pontaj.test",
            MaxMessageLength = 4000,
            MaxTitleLength = 200,
            ServiceUnavailableRetries = 0,
            ServiceUnavailableRetryDelayMs = 1
        };

        var factory = new Mock<IHttpClientFactory>();
        var throwingHandler = new ThrowingHandler();
        var httpClient = new HttpClient(throwingHandler) { BaseAddress = new Uri(options.ApiEndpoint) };
        factory.Setup(f => f.CreateClient("TeamsNotify")).Returns(httpClient);

        var svc = new TeamsNotificationService(
            factory.Object,
            Options.Create(options),
            NullLogger<TeamsNotificationService>.Instance);

        // Fire-and-forget guarantee must also hold for the overtime path.
        await svc.NotifyOvertimeRequestAsync("mihai@example.com", SampleOvertimePayload());
    }

    [Theory]
    [InlineData(OvertimeRequestOutcome.PMDenied, "respinsă de PM", "Cerere de ore suplimentare respinsă de PM")]
    [InlineData(OvertimeRequestOutcome.PMApprovedPendingGM, "aprobată de PM", "Cerere aprobată de PM — în așteptarea GM")]
    [InlineData(OvertimeRequestOutcome.GMDenied, "respinsă de GM", "Cerere de ore suplimentare respinsă de GM")]
    [InlineData(OvertimeRequestOutcome.FullyApproved, "aprobată", "Cerere de ore suplimentare aprobată")]
    public async Task NotifyRequesterStatusAsync_RendersExpectedHeadingAndTitle_PerOutcome(
        OvertimeRequestOutcome outcome, string expectedHeadingFragment, string expectedTitle)
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        await svc.NotifyRequesterStatusAsync("ion@example.com", SampleStatusPayload(outcome));

        Assert.Single(handler.Requests);
        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var root = doc.RootElement;

        Assert.Equal("ion@example.com", root.GetProperty("recipients")[0].GetString());
        var message = root.GetProperty("message").GetString()!;
        Assert.Contains("Ion Popescu", message);
        Assert.Contains(expectedHeadingFragment, message);
        Assert.Contains("Mihai Toderici", message);
        Assert.Contains("000_2025", message);
        Assert.Contains("Motivul deciziei", message);
        Assert.Equal(expectedTitle, root.GetProperty("title").GetString());
        Assert.Equal("https://pontaj.test", root.GetProperty("url").GetString());
    }

    [Fact]
    public async Task NotifyRequesterStatusAsync_FallsBackToEstimatedHours_WhenActualIsNull()
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        var payload = SampleStatusPayload(OvertimeRequestOutcome.FullyApproved, actualHours: null);
        await svc.NotifyRequesterStatusAsync("ion@example.com", payload);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var message = doc.RootElement.GetProperty("message").GetString()!;
        Assert.Contains("**Ore aprobate:** 4.5", message);
    }

    [Fact]
    public async Task NotifyRequesterStatusAsync_UsesActualHours_WhenProvided()
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        var payload = SampleStatusPayload(OvertimeRequestOutcome.PMApprovedPendingGM, actualHours: 3.25m);
        await svc.NotifyRequesterStatusAsync("ion@example.com", payload);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var message = doc.RootElement.GetProperty("message").GetString()!;
        Assert.Contains("**Ore aprobate:** 3.25", message);
    }

    [Theory]
    [InlineData(OvertimeRequestOutcome.PMDenied)]
    [InlineData(OvertimeRequestOutcome.GMDenied)]
    public async Task NotifyRequesterStatusAsync_OmitsApprovedHours_OnDenialOutcomes(OvertimeRequestOutcome outcome)
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        // ActualHours is non-null on purpose: the PM/GM may record hours worked
        // even while denying. The message must still not advertise "Ore aprobate".
        var payload = SampleStatusPayload(outcome, actualHours: 2.0m);
        await svc.NotifyRequesterStatusAsync("ion@example.com", payload);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var message = doc.RootElement.GetProperty("message").GetString()!;
        Assert.DoesNotContain("Ore aprobate", message);
        Assert.Contains("**Ore estimate:**", message);
    }

    [Fact]
    public async Task NotifyRequesterStatusAsync_UsesDashForMissingReason_AndMissingApproverName()
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        var payload = new OvertimeRequestStatusNotification(
            RequestId: 1,
            RequesterName: "Ion Popescu",
            ProjectId: "X",
            ProjectName: "Proj",
            EstimatedHours: 1m,
            ActualHours: null,
            Reason: null,
            ApproverName: null,
            Outcome: OvertimeRequestOutcome.PMDenied);

        await svc.NotifyRequesterStatusAsync("ion@example.com", payload);

        using var doc = JsonDocument.Parse(handler.RequestBodies[0]);
        var message = doc.RootElement.GetProperty("message").GetString()!;
        Assert.Contains("**Motiv respingere:** —", message);
        Assert.Contains("respinsă de PM** (—)", message);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("not-an-email")]
    public async Task NotifyRequesterStatusAsync_SkipsHttpCall_WhenRecipientIsInvalid(string email)
    {
        var (svc, handler) = BuildService(new[] { HttpStatusCode.Accepted });

        await svc.NotifyRequesterStatusAsync(email, SampleStatusPayload(OvertimeRequestOutcome.FullyApproved));

        Assert.Empty(handler.Requests);
    }

    [Fact]
    public async Task NotifyRequesterStatusAsync_SwallowsExceptions_DoesNotThrow()
    {
        var options = new TeamsNotifyOptions
        {
            ApiEndpoint = "https://notify.test",
            ApiKey = "k",
            SiteBaseUrl = "https://pontaj.test",
            MaxMessageLength = 4000,
            MaxTitleLength = 200,
            ServiceUnavailableRetries = 0,
            ServiceUnavailableRetryDelayMs = 1
        };

        var factory = new Mock<IHttpClientFactory>();
        var throwingHandler = new ThrowingHandler();
        var httpClient = new HttpClient(throwingHandler) { BaseAddress = new Uri(options.ApiEndpoint) };
        factory.Setup(f => f.CreateClient("TeamsNotify")).Returns(httpClient);

        var svc = new TeamsNotificationService(
            factory.Object,
            Options.Create(options),
            NullLogger<TeamsNotificationService>.Instance);

        await svc.NotifyRequesterStatusAsync(
            "ion@example.com",
            SampleStatusPayload(OvertimeRequestOutcome.FullyApproved));
    }

    // --- helpers ---

    private sealed class CapturingHandler : HttpMessageHandler
    {
        private readonly Queue<HttpStatusCode> _sequence;
        public List<HttpRequestMessage> Requests { get; } = new();
        public List<string> RequestBodies { get; } = new();

        public CapturingHandler(IEnumerable<HttpStatusCode> sequence)
        {
            _sequence = new Queue<HttpStatusCode>(sequence);
        }

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request);
            RequestBodies.Add(request.Content == null
                ? string.Empty
                : await request.Content.ReadAsStringAsync(cancellationToken));

            var status = _sequence.Count > 0 ? _sequence.Dequeue() : HttpStatusCode.Accepted;
            return new HttpResponseMessage(status)
            {
                Content = JsonContent.Create(new { ok = status == HttpStatusCode.Accepted })
            };
        }
    }

    private sealed class ThrowingHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken) =>
            throw new HttpRequestException("network down");
    }
}
