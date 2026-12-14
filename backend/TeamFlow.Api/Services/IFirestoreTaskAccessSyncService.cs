namespace TeamFlow.Api.Services;

public interface IFirestoreTaskAccessSyncService
{
    Task SyncTaskMembersAsync(
        int taskId,
        int projectId,
        IReadOnlyCollection<string> memberFirebaseUids,
        CancellationToken cancellationToken = default);

    Task DeleteTaskDocumentAsync(
        int taskId,
        CancellationToken cancellationToken = default);
}
