using Microsoft.EntityFrameworkCore;
using OvertimeRequest.DataAccess;
using FluentValidation;
using FluentValidation.AspNetCore;
using System.Reflection;
using System.Threading.RateLimiting;
using OvertimeRequest.Api.Repositories;
using OvertimeRequest.Api.Services.Projects;
using Microsoft.Identity.Web;
using Microsoft.AspNetCore.Authentication.JwtBearer;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.RateLimiting;
using OvertimeRequest.Api.Authorization;
using OvertimeRequest.Api.Common;
using static OvertimeRequest.Api.Common.Constants;

var builder = WebApplication.CreateBuilder(args);

// ============================================
// Authentication & Authorization Configuration
// ============================================

// Add Authentication with JWT Bearer
builder.Services.AddAuthentication(JwtBearerDefaults.AuthenticationScheme)
    .AddMicrosoftIdentityWebApi(builder.Configuration.GetSection("AzureAd"))
    .EnableTokenAcquisitionToCallDownstreamApi()
    .AddInMemoryTokenCaches();

// Add Authorization Policies
builder.Services.AddAuthorization(options =>
{
    // Default policy: require authenticated user
    options.FallbackPolicy = new AuthorizationPolicyBuilder()
        .RequireAuthenticatedUser()
        .Build();

    // Role-based policies
    options.AddPolicy("RequireUserRole", policy =>
        policy.RequireRole("User", "PM", "GM", "Admin"));

    options.AddPolicy("RequirePMRole", policy =>
        policy.RequireRole("PM", "GM", "Admin"));

    options.AddPolicy("RequireGMRole", policy =>
        policy.RequireRole("GM", "Admin"));

    options.AddPolicy("RequireAdminRole", policy =>
        policy.RequireRole("Admin"));

    // Custom policies
    options.AddPolicy("CanApproveOvertime", policy =>
        policy.RequireRole("PM", "GM", "Admin"));

    options.AddPolicy("CanManageUsers", policy =>
        policy.RequireRole("Admin"));

    // Permission-based policies
    options.AddPolicy("CanAccessStatistics", policy =>
        policy.Requirements.Add(new CanAccessStatisticsRequirement()));
});

// Add HttpContextAccessor for accessing user claims
builder.Services.AddHttpContextAccessor();

// Add services to the container
builder.Services.AddDbContext<OvertimeDbContext>(options =>
    options.UseNpgsql(
        builder.Configuration.GetConnectionString("DefaultConnection"),
        npgsqlOptions => npgsqlOptions.MigrationsAssembly("OvertimeRequest.DataAccess")));

// Add AutoMapper
builder.Services.AddAutoMapper(Assembly.GetExecutingAssembly());

// Add FluentValidation
builder.Services.AddFluentValidationAutoValidation();
builder.Services.AddFluentValidationClientsideAdapters();
builder.Services.AddValidatorsFromAssembly(Assembly.GetExecutingAssembly());

// Register Authentication Services
builder.Services.AddScoped<OvertimeRequest.Api.Services.Auth.IUserClaimsService, OvertimeRequest.Api.Services.Auth.UserClaimsService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Auth.IUserProvisioningService, OvertimeRequest.Api.Services.Auth.UserProvisioningService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Auth.IAuthorizationHelper, OvertimeRequest.Api.Services.Auth.AuthorizationHelper>();
builder.Services.AddScoped<IAuthorizationHandler, CanAccessStatisticsHandler>();

// Register Services
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.IUserService, OvertimeRequest.Api.Services.Implementations.UserService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.IOvertimeRequestService, OvertimeRequest.Api.Services.Implementations.OvertimeRequestService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.IReportingLineService, OvertimeRequest.Api.Services.Implementations.ReportingLineService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.ITaskService, OvertimeRequest.Api.Services.Implementations.TaskService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.ITimeEntryService, OvertimeRequest.Api.Services.Implementations.TimeEntryService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.IProjectAssignmentService, OvertimeRequest.Api.Services.Implementations.ProjectAssignmentService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.IWorkloadService, OvertimeRequest.Api.Services.Implementations.WorkloadService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Interfaces.ITabletAttendanceService, OvertimeRequest.Api.Services.Implementations.TabletAttendanceService>();

// ============================================
// Teams Notification Integration (see integration-guide 1.md)
// ============================================
// Configuration sources, in priority order:
//   1. Env vars TEAMS_NOTIFY_API_KEY / TEAMS_NOTIFY_API_URL (set in Azure).
//   2. "TeamsNotify" section in appsettings.json.
builder.Services
    .AddOptions<OvertimeRequest.Api.Services.Notifications.TeamsNotifyOptions>()
    .Configure<IConfiguration>((opts, cfg) =>
    {
        cfg.GetSection(OvertimeRequest.Api.Services.Notifications.TeamsNotifyOptions.SectionName)
            .Bind(opts);

        // Env var overrides (Azure-style names, flat).
        var envKey = cfg["TEAMS_NOTIFY_API_KEY"];
        if (!string.IsNullOrWhiteSpace(envKey)) opts.ApiKey = envKey;

        var envSiteUrl = cfg["TEAMS_NOTIFY_API_URL"];
        if (!string.IsNullOrWhiteSpace(envSiteUrl)) opts.SiteBaseUrl = envSiteUrl;
    })
    .Validate(o => !string.IsNullOrWhiteSpace(o.ApiEndpoint),
        "TeamsNotify:ApiEndpoint must be configured.");

builder.Services.AddHttpClient("TeamsNotify", (sp, client) =>
{
    var opts = sp.GetRequiredService<
        Microsoft.Extensions.Options.IOptions<
            OvertimeRequest.Api.Services.Notifications.TeamsNotifyOptions>>().Value;
    var log = sp.GetRequiredService<ILogger<Program>>();

    client.BaseAddress = new Uri(opts.ApiEndpoint);
    if (!string.IsNullOrWhiteSpace(opts.ApiKey))
    {
        client.DefaultRequestHeaders.Add("X-Api-Key", opts.ApiKey);
    }
    else
    {
        log.LogWarning("TEAMS_NOTIFY_API_KEY is not configured — notifications will fail with 401");
    }
    client.Timeout = TimeSpan.FromSeconds(opts.RequestTimeoutSeconds);

    // Force HTTP/1.1 — avoids ALPN negotiation issues observed in some
    // container/network combinations where HTTP/2 handshake stalls.
    client.DefaultRequestVersion = new Version(1, 1);
    client.DefaultVersionPolicy = System.Net.Http.HttpVersionPolicy.RequestVersionExact;

    log.LogInformation("Teams notify client configured: endpoint={Endpoint}, site={Site}, keyPresent={KeyPresent}",
        opts.ApiEndpoint, opts.SiteBaseUrl, !string.IsNullOrWhiteSpace(opts.ApiKey));
})
.ConfigurePrimaryHttpMessageHandler(() =>
{
    // Explicit SocketsHttpHandler with saner defaults for the container
    // environment (short connect timeout, pooled connection lifetime, IPv4-first).
    return new SocketsHttpHandler
    {
        ConnectTimeout = TimeSpan.FromSeconds(10),
        PooledConnectionLifetime = TimeSpan.FromMinutes(5),
        PooledConnectionIdleTimeout = TimeSpan.FromSeconds(30),
        AutomaticDecompression = System.Net.DecompressionMethods.All,
    };
});

// Singleton: the service is stateless and is invoked fire-and-forget from the
// task-creation path, so it must outlive the originating HTTP request scope.
builder.Services.AddSingleton<
    OvertimeRequest.Api.Services.Notifications.ITeamsNotificationService,
    OvertimeRequest.Api.Services.Notifications.TeamsNotificationService>();

// ============================================
// Projects Services (Local Database)
// ============================================

// Register Project Repository
builder.Services.AddScoped<IProjectRepository, ProjectRepository>();

// Register Projects Service
builder.Services.AddScoped<IProjectsService, ProjectsService>();

Console.WriteLine("Projects services registered (local database)");

// Register Report Services
builder.Services.AddScoped<OvertimeRequest.Api.Services.Reports.IHoursWorkedReportService, OvertimeRequest.Api.Services.Reports.HoursWorkedReportService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Reports.IReportExcelExportService, OvertimeRequest.Api.Services.Reports.ReportExcelExportService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Reports.IReportPdfExportService, OvertimeRequest.Api.Services.Reports.ReportPdfExportService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Reports.IOvertimeReportService, OvertimeRequest.Api.Services.Reports.OvertimeReportService>();
builder.Services.AddScoped<OvertimeRequest.Api.Services.Reports.IProjectsReportService, OvertimeRequest.Api.Services.Reports.ProjectsReportService>();

// Add CORS for frontend
builder.Services.AddCors(options =>
{
    options.AddPolicy("AllowFrontend", policy =>
    {
        policy.WithOrigins(
                "http://localhost:3000",  // Development frontend
                "https://your-production-domain.com"  // Production frontend (update this)
            )
            .AllowAnyHeader()
            .AllowAnyMethod()
            .AllowCredentials();
    });
});

// ============================================
// Rate Limiting Configuration
// ============================================
builder.Services.AddRateLimiter(options =>
{
    options.RejectionStatusCode = StatusCodes.Status429TooManyRequests;

    // Fixed window rate limiter for general API access
    options.AddFixedWindowLimiter(RateLimiting.FixedPolicy, limiterOptions =>
    {
        limiterOptions.PermitLimit = RateLimiting.FixedWindowPermitLimit;
        limiterOptions.Window = TimeSpan.FromSeconds(RateLimiting.FixedWindowSeconds);
        limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        limiterOptions.QueueLimit = 5;
    });

    // Sliding window rate limiter for sensitive endpoints (approvals, user management)
    options.AddSlidingWindowLimiter(RateLimiting.SlidingPolicy, limiterOptions =>
    {
        limiterOptions.PermitLimit = RateLimiting.SlidingWindowPermitLimit;
        limiterOptions.Window = TimeSpan.FromSeconds(RateLimiting.SlidingWindowSeconds);
        limiterOptions.SegmentsPerWindow = RateLimiting.SlidingWindowSegmentsPerWindow;
        limiterOptions.QueueProcessingOrder = QueueProcessingOrder.OldestFirst;
        limiterOptions.QueueLimit = 2;
    });

    // Kiosk endpoints — partitioned by caller IP, generous limit for a busy shift-change.
    // 120 requests / minute is enough for ~60 employees clocking in back-to-back
    // plus the 30-second status polls, and still clips a flood from a single bad client.
    options.AddPolicy("kiosk", httpContext =>
    {
        var key = httpContext.Connection.RemoteIpAddress?.ToString() ?? "anonymous";
        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: key,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = 120,
                Window = TimeSpan.FromMinutes(1),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 10,
            });
    });

    // Global limiter based on authenticated user or IP address
    options.GlobalLimiter = PartitionedRateLimiter.Create<HttpContext, string>(httpContext =>
    {
        // Use user ID for authenticated requests, IP address for anonymous
        var userId = httpContext.User?.Identity?.Name ?? httpContext.Connection.RemoteIpAddress?.ToString() ?? "anonymous";

        return RateLimitPartition.GetFixedWindowLimiter(
            partitionKey: userId,
            factory: _ => new FixedWindowRateLimiterOptions
            {
                PermitLimit = RateLimiting.FixedWindowPermitLimit,
                Window = TimeSpan.FromSeconds(RateLimiting.FixedWindowSeconds),
                QueueProcessingOrder = QueueProcessingOrder.OldestFirst,
                QueueLimit = 5
            });
    });

    options.OnRejected = async (context, cancellationToken) =>
    {
        context.HttpContext.Response.StatusCode = StatusCodes.Status429TooManyRequests;
        await context.HttpContext.Response.WriteAsJsonAsync(new
        {
            message = "Too many requests. Please try again later.",
            retryAfter = context.Lease.TryGetMetadata(MetadataName.RetryAfter, out var retryAfter)
                ? retryAfter.TotalSeconds
                : 60
        }, cancellationToken);
    };
});

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var app = builder.Build();

// Run database migrations automatically
using (var scope = app.Services.CreateScope())
{
    var dbContext = scope.ServiceProvider.GetRequiredService<OvertimeDbContext>();
    try
    {
        Console.WriteLine("Setting up database...");

        // Ensure database exists
        dbContext.Database.EnsureCreated();

        // Check if migrations history table exists and has entries
        var appliedMigrations = new List<string>();
        try
        {
            appliedMigrations = dbContext.Database.GetAppliedMigrations().ToList();
        }
        catch
        {
            // Table doesn't exist yet, will be created by first migration
        }

        // If database was created with EnsureCreated (no migrations applied),
        // we need to mark schema migrations as applied and only run data migrations
        if (!appliedMigrations.Any())
        {
            Console.WriteLine("Database was created without migrations. Marking schema migrations as applied...");

            // Create migrations history table and mark schema migrations as applied
            // These migrations created the schema that EnsureCreated already built
            var schemaMigrations = new[]
            {
                "20250116000000_InitialCreate",
                "20251105144041_AddProjectIdToReportingLines",
                "20251110115839_AddTimeTracking",
                "20251111132640_RemoveTimeEntryUniqueConstraint",
                "20251120000000_MakeEntraObjectIdNullable",
                "20251211204237_AddProjectsTable",
                "20251212120000_AddProjectAssignments",
                "20260107000000_AddTaskStatusAndPriority",
                "20260116102251_IncreaseCharacterLimits",
                "20260224000000_AddCanAccessStatisticsToUser",
                "20260407000000_AddCanFinalApproveOvertimeToUser"
            };

            // Create the history table if it doesn't exist
            await dbContext.Database.ExecuteSqlRawAsync(@"
                CREATE TABLE IF NOT EXISTS ""__EFMigrationsHistory"" (
                    ""MigrationId"" character varying(150) NOT NULL,
                    ""ProductVersion"" character varying(32) NOT NULL,
                    CONSTRAINT ""PK___EFMigrationsHistory"" PRIMARY KEY (""MigrationId"")
                );
            ");

            // Insert records for schema migrations that are already applied via EnsureCreated
            foreach (var migration in schemaMigrations)
            {
                await dbContext.Database.ExecuteSqlRawAsync($@"
                    INSERT INTO ""__EFMigrationsHistory"" (""MigrationId"", ""ProductVersion"")
                    SELECT '{migration}', '8.0.8'
                    WHERE NOT EXISTS (SELECT 1 FROM ""__EFMigrationsHistory"" WHERE ""MigrationId"" = '{migration}');
                ");
            }

            Console.WriteLine("Schema migrations marked as applied.");
        }

        // Now apply any pending migrations (should only be data migrations like ImportProductionUsers)
        var pendingMigrations = dbContext.Database.GetPendingMigrations().ToList();
        if (pendingMigrations.Any())
        {
            Console.WriteLine($"Found {pendingMigrations.Count} pending migrations: {string.Join(", ", pendingMigrations)}");
            dbContext.Database.Migrate();
            Console.WriteLine("Database migrations completed successfully.");
        }
        else
        {
            Console.WriteLine("No pending migrations.");
        }

        // Seed database with initial data (only runs if no users exist)
        await DbSeeder.SeedAsync(dbContext);

        Console.WriteLine("Database setup completed successfully.");
    }
    catch (Exception ex)
    {
        Console.WriteLine($"Error setting up database: {ex.Message}");
        throw;
    }
}

// Configure the HTTP request pipeline
if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("AllowFrontend");
app.UseHttpsRedirection();

// Rate limiting should come early in the pipeline
app.UseRateLimiter();

// IMPORTANT: Authentication must come before Authorization
app.UseAuthentication();
app.UseAuthorization();

app.MapControllers();

app.Run();
