namespace OvertimeRequest.Api.Common;

/// <summary>
/// Application-wide constants to avoid magic numbers and strings
/// </summary>
public static class Constants
{
    /// <summary>
    /// Constants for statistics and dashboard displays
    /// </summary>
    public static class Statistics
    {
        /// <summary>
        /// Number of top items to display in statistics breakdowns (employees, projects)
        /// </summary>
        public const int TopItemsCount = 5;
    }

    /// <summary>
    /// Constants for time entries and task displays
    /// </summary>
    public static class TimeTracking
    {
        /// <summary>
        /// Number of recent time entries to include when fetching task details
        /// </summary>
        public const int RecentTimeEntriesCount = 5;
    }

    /// <summary>
    /// Constants for rate limiting
    /// </summary>
    public static class RateLimiting
    {
        /// <summary>
        /// Policy name for the fixed window rate limiter
        /// </summary>
        public const string FixedPolicy = "fixed";

        /// <summary>
        /// Policy name for the sliding window rate limiter (for sensitive endpoints)
        /// </summary>
        public const string SlidingPolicy = "sliding";

        /// <summary>
        /// Maximum number of requests per window for the fixed policy
        /// </summary>
        public const int FixedWindowPermitLimit = 500;

        /// <summary>
        /// Window duration in seconds for the fixed policy
        /// </summary>
        public const int FixedWindowSeconds = 60;

        /// <summary>
        /// Maximum number of requests per window for the sliding policy
        /// </summary>
        public const int SlidingWindowPermitLimit = 30;

        /// <summary>
        /// Window duration in seconds for the sliding policy
        /// </summary>
        public const int SlidingWindowSeconds = 60;

        /// <summary>
        /// Number of segments per window for the sliding policy
        /// </summary>
        public const int SlidingWindowSegmentsPerWindow = 6;
    }
}
