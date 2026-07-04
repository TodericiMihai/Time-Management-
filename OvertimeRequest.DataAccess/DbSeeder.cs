namespace OvertimeRequest.DataAccess;

/// <summary>
/// Database seeder. Seeding is intentionally disabled — the application
/// starts with an empty database.
/// </summary>
public static class DbSeeder
{
    /// <summary>
    /// No-op. The database is not seeded with any sample data.
    /// </summary>
    public static System.Threading.Tasks.Task SeedAsync(OvertimeDbContext context)
    {
        return System.Threading.Tasks.Task.CompletedTask;
    }
}
