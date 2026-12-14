using TeamFlow.Api.DTOs;

namespace TeamFlow.Api.Services;

public interface IProjectService
{
    Task<IReadOnlyList<ProjectSummaryResponse>> GetProjectsForUserAsync(
        int currentUserId,
        CancellationToken cancellationToken = default);

    Task<ProjectSummaryResponse> CreateProjectAsync(
        int currentUserId,
        CreateProjectRequest request,
        CancellationToken cancellationToken = default);

    Task<ProjectDetailResponse> GetProjectByIdAsync(
        int projectId,
        int currentUserId,
        CancellationToken cancellationToken = default);

    Task DeleteProjectAsync(
        int projectId,
        int currentUserId,
        CancellationToken cancellationToken = default);

    Task<ProjectMemberResponse> AddMemberByEmailAsync(
        int projectId,
        int currentUserId,
        AddProjectMemberRequest request,
        CancellationToken cancellationToken = default);

    Task RemoveMemberAsync(
        int projectId,
        int memberUserId,
        int currentUserId,
        CancellationToken cancellationToken = default);
}
