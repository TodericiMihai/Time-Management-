namespace OvertimeRequest.Api.DTOs.External;

/// <summary>
/// Standard API response wrapper from the Projects service
/// Follows the response format: { success, count, data }
/// </summary>
/// <typeparam name="T">Type of data being returned</typeparam>
public class ProjectsApiResponse<T>
{
    /// <summary>
    /// Indicates if the API call was successful
    /// </summary>
    public bool Success { get; set; }

    /// <summary>
    /// Count of items returned (for list responses)
    /// </summary>
    public int Count { get; set; }

    /// <summary>
    /// The actual data payload
    /// </summary>
    public T? Data { get; set; }

    /// <summary>
    /// Error message (if Success is false)
    /// </summary>
    public string? Message { get; set; }
}
