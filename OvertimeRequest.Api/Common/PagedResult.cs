namespace OvertimeRequest.Api.Common;

/// <summary>
/// Wrapper for paginated API responses
/// </summary>
/// <typeparam name="T">The type of items in the page</typeparam>
public class PagedResult<T>
{
    /// <summary>
    /// The data items for the current page
    /// </summary>
    public List<T> Data { get; set; } = new();

    /// <summary>
    /// Pagination metadata
    /// </summary>
    public PaginationMetadata Pagination { get; set; }

    public PagedResult(List<T> data, int currentPage, int pageSize, int totalCount)
    {
        Data = data;
        Pagination = new PaginationMetadata(currentPage, pageSize, totalCount);
    }
}
