using Microsoft.AspNetCore.Hosting;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Filters;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Hosting;
using Microsoft.Extensions.Logging;
using System.Security.Cryptography;
using System.Text;

namespace OvertimeRequest.Api.Services.Auth;

/// <summary>
/// Gate an endpoint behind a shared kiosk API key (header: X-Kiosk-Api-Key).
///
/// Config key: KioskAuth:ApiKey (usually injected via env var KIOSKAUTH__APIKEY).
///
/// Behavior when the config key is blank:
///   - Development: log a warning and allow the request (keeps local dev ergonomic).
///   - Any other environment (Staging/Test/Production): fail closed with 401.
///     A misconfigured server MUST NOT silently accept unauthenticated kiosk calls.
///
/// Comparison is constant-time to prevent timing side-channels.
/// </summary>
public class KioskApiKeyAttribute : Attribute, IAsyncAuthorizationFilter
{
    private const string HeaderName = "X-Kiosk-Api-Key";

    public async Task OnAuthorizationAsync(AuthorizationFilterContext context)
    {
        var services = context.HttpContext.RequestServices;
        var config = services.GetRequiredService<IConfiguration>();
        var env = services.GetRequiredService<IHostEnvironment>();
        var logger = services.GetRequiredService<ILoggerFactory>()
            .CreateLogger<KioskApiKeyAttribute>();

        var expectedKey = config["KioskAuth:ApiKey"];
        if (string.IsNullOrWhiteSpace(expectedKey))
        {
            if (env.IsDevelopment())
            {
                logger.LogWarning(
                    "KioskAuth:ApiKey is not configured — allowing kiosk request without auth (Development only).");
                await Task.CompletedTask;
                return;
            }

            // Fail closed on non-dev environments so a misconfigured server doesn't
            // silently disable auth on the kiosk endpoints.
            logger.LogError(
                "KioskAuth:ApiKey is not configured in environment '{Environment}' — rejecting kiosk request.",
                env.EnvironmentName);
            context.Result = new ObjectResult(new
            {
                error = "Server misconfiguration: kiosk authentication is not set up."
            })
            {
                StatusCode = StatusCodes.Status503ServiceUnavailable,
            };
            return;
        }

        if (!context.HttpContext.Request.Headers.TryGetValue(HeaderName, out var provided)
            || string.IsNullOrWhiteSpace(provided))
        {
            context.Result = new UnauthorizedObjectResult(new { error = "Missing kiosk API key." });
            return;
        }

        var providedBytes = Encoding.UTF8.GetBytes(provided.ToString());
        var expectedBytes = Encoding.UTF8.GetBytes(expectedKey);
        if (providedBytes.Length != expectedBytes.Length
            || !CryptographicOperations.FixedTimeEquals(providedBytes, expectedBytes))
        {
            // Log the lengths so a misconfigured key (length mismatch) is obvious in server logs
            // without exposing either value. If you see "provided=N expected=M" with N != M,
            // the APK and server were built/configured with different key values.
            logger.LogWarning(
                "Invalid kiosk API key from {IP} (provided length={ProvidedLen}, expected length={ExpectedLen})",
                context.HttpContext.Connection.RemoteIpAddress,
                providedBytes.Length,
                expectedBytes.Length);
            context.Result = new UnauthorizedObjectResult(new { error = "Invalid kiosk API key." });
            return;
        }

        await Task.CompletedTask;
    }
}
