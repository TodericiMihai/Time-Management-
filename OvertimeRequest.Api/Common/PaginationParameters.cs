namespace OvertimeRequest.Api.Common;

/// <summary>
/// Query parameters for pagination, filtering, and sorting
/// </summary>
public class PaginationParameters
{
    private const int MaxPageSize = 100;
    private int _pageSize = 20;

    /// <summary>
    /// Page number (starts from 1)
    /// </summary>
    public int Page { get; set; } = 1;

    /// <summary>
    /// Number of items per page (max 100)
    /// </summary>
    public int PageSize
    {
        get => _pageSize;
        set => _pageSize = value > 0 ? (value > MaxPageSize ? MaxPageSize : value) : 20;
    }

    /// <summary>
    /// Field to sort by (optional)
    /// </summary>
    public string? SortBy { get; set; }

    /// <summary>
    /// Sort order: asc or desc (default: desc)
    /// </summary>
    public string SortOrder { get; set; } = "desc";

    /// <summary>
    /// Filter by status (optional)
    /// </summary>
    public string? Status { get; set; }

    /// <summary>
    /// Search term for ProjectName or UserReason (optional)
    /// </summary>
    public string? Search { get; set; }

    /// <summary>
    /// Filter by date from (optional)
    /// </summary>
    public DateTime? FromDate { get; set; }

    /// <summary>
    /// Filter by date to (optional)
    /// </summary>
    public DateTime? ToDate { get; set; }
}
