using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using OvertimeRequest.Api.Services.Projects;
using OvertimeRequest.DataAccess;

namespace OvertimeRequest.Api.Scripts;

/// <summary>
/// One-time script to populate ProjectId in ReportingLine table
/// Run this after the Projects API integration is deployed
/// Follows Single Responsibility Principle - focused solely on data migration
/// </summary>
public class PopulateReportingLineProjects
{
    /// <summary>
    /// Executes the population script
    /// Distributes existing reporting lines across active projects
    /// </summary>
    /// <param name="serviceProvider">DI service provider</param>
    /// <returns>Task representing the async operation</returns>
    public static async Task ExecuteAsync(IServiceProvider serviceProvider)
    {
        var context = serviceProvider.GetRequiredService<OvertimeDbContext>();
        var projectsService = serviceProvider.GetRequiredService<IProjectsService>();
        var logger = serviceProvider.GetRequiredService<ILogger<PopulateReportingLineProjects>>();

        logger.LogInformation("Starting ReportingLine ProjectId population...");

        try
        {
            // Step 1: Get all reporting lines with empty ProjectId
            var emptyReportingLines = await context.ReportingLines
                .Where(rl => string.IsNullOrEmpty(rl.ProjectId))
                .Include(rl => rl.Reporter)
                .Include(rl => rl.Manager)
                .ToListAsync();

            if (!emptyReportingLines.Any())
            {
                logger.LogInformation("No reporting lines need ProjectId population. Exiting.");
                return;
            }

            logger.LogInformation("Found {Count} reporting lines with empty ProjectId",
                emptyReportingLines.Count);

            // Step 2: Get active projects from API
            var activeProjects = await projectsService.GetActiveProjectsAsync();

            if (!activeProjects.Any())
            {
                logger.LogError("No active projects found in API. Cannot populate ProjectId.");
                throw new InvalidOperationException(
                    "No active projects available. Please ensure the Projects API is accessible.");
            }

            logger.LogInformation("Found {Count} active projects", activeProjects.Count);

            // Step 3: Assign projects to reporting lines
            // Strategy: Distribute evenly across available projects (round-robin)
            // This ensures balanced distribution for testing/demo purposes
            var projectCodes = activeProjects.Select(p => p.ProjectCode).ToList();
            var projectIndex = 0;

            foreach (var reportingLine in emptyReportingLines)
            {
                // Round-robin assignment
                reportingLine.ProjectId = projectCodes[projectIndex % projectCodes.Count];
                projectIndex++;

                logger.LogDebug(
                    "Assigned project {ProjectId} to ReportingLine {Id} (Reporter: {ReporterId}, Manager: {ManagerId}, Role: {Role})",
                    reportingLine.ProjectId,
                    reportingLine.Id,
                    reportingLine.ReporterId,
                    reportingLine.ManagerId,
                    reportingLine.ManagerRole);
            }

            // Step 4: Save changes
            var updatedCount = await context.SaveChangesAsync();
            logger.LogInformation(
                "Successfully updated {Count} reporting lines with ProjectId",
                updatedCount);

            // Step 5: Verify and display summary
            var summary = await context.ReportingLines
                .GroupBy(rl => rl.ProjectId)
                .Select(g => new { ProjectId = g.Key, Count = g.Count() })
                .OrderBy(x => x.ProjectId)
                .ToListAsync();

            logger.LogInformation("ReportingLine distribution by project:");
            foreach (var item in summary)
            {
                logger.LogInformation(
                    "  {ProjectId}: {Count} reporting line(s)",
                    item.ProjectId ?? "(null)",
                    item.Count);
            }
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Error during ReportingLine ProjectId population");
            throw;
        }
    }
}
