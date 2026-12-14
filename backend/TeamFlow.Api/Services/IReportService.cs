using TeamFlow.Api.DTOs;

namespace TeamFlow.Api.Services;

public interface IReportService
{
    Task<IReadOnlyList<OverdueByUserResponse>> GetOverdueTasksByUserAsync(
        int currentUserId,
        CancellationToken cancellationToken = default);
}
