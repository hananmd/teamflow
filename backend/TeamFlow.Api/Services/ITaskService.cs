using TeamFlow.Api.DTOs;

namespace TeamFlow.Api.Services;

public interface ITaskService
{
    Task<PagedResponse<TaskResponse>> GetProjectTasksAsync(
        int projectId,
        int currentUserId,
        TaskQueryParameters query,
        CancellationToken cancellationToken = default);

    Task<TaskResponse> CreateTaskAsync(
        int projectId,
        int currentUserId,
        CreateTaskRequest request,
        CancellationToken cancellationToken = default);

    Task<TaskResponse> UpdateTaskAsync(
        int taskId,
        int currentUserId,
        UpdateTaskRequest request,
        CancellationToken cancellationToken = default);

    Task DeleteTaskAsync(
        int taskId,
        int currentUserId,
        CancellationToken cancellationToken = default);

    Task SyncTaskCommentsAccessAsync(
        int taskId,
        int currentUserId,
        CancellationToken cancellationToken = default);
}
