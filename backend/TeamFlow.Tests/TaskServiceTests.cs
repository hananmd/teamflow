using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.Data;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Models;
using TeamFlow.Api.Services;

namespace TeamFlow.Tests;

public class TaskServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    private static async Task<(User Owner, User Member, User Outsider, Project Project)> SeedProjectAsync(AppDbContext db)
    {
        var owner = new User { FirebaseUid = "uid-owner", Name = "Alice Owner", Email = "owner@example.com" };
        var member = new User { FirebaseUid = "uid-member", Name = "Bob Member", Email = "member@example.com" };
        var outsider = new User { FirebaseUid = "uid-outsider", Name = "Eve Outsider", Email = "outsider@example.com" };
        db.Users.AddRange(owner, member, outsider);
        await db.SaveChangesAsync();

        var project = new Project { Name = "Sprint Board", OwnerId = owner.Id };
        project.Members.Add(new ProjectMember { UserId = owner.Id, Role = ProjectRoles.Owner });
        project.Members.Add(new ProjectMember { UserId = member.Id, Role = ProjectRoles.Member });
        db.Projects.Add(project);
        await db.SaveChangesAsync();

        return (owner, member, outsider, project);
    }

    [Fact]
    public async Task CreateAndListTasks_SupportsPriorityStatusSearchAndPagination()
    {
        await using var db = CreateDbContext();
        var (owner, member, _, project) = await SeedProjectAsync(db);
        var service = new TaskService(db);
        var tomorrow = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1));

        await service.CreateTaskAsync(project.Id, owner.Id, new CreateTaskRequest(
            "Build auth middleware", "Verify tokens", TaskStatuses.ToDo, TaskPriorities.High, tomorrow, member.Id));
        await service.CreateTaskAsync(project.Id, owner.Id, new CreateTaskRequest(
            "Design schema", null, TaskStatuses.InProgress, TaskPriorities.Medium, tomorrow, owner.Id));
        await service.CreateTaskAsync(project.Id, owner.Id, new CreateTaskRequest(
            "Write auth unit tests", null, TaskStatuses.Done, TaskPriorities.High, tomorrow, member.Id));

        var highAuth = await service.GetProjectTasksAsync(
            project.Id,
            member.Id,
            new TaskQueryParameters(Priority: TaskPriorities.High, Search: "AUTH", Page: 1, PageSize: 1));

        Assert.Equal(2, highAuth.TotalCount);
        Assert.Equal(2, highAuth.TotalPages);
        Assert.Single(highAuth.Items);
    }

    [Fact]
    public async Task CreateTaskAsync_ValidatesTitlePastDueDatePriorityAndProjectMembership()
    {
        await using var db = CreateDbContext();
        var (owner, _, outsider, project) = await SeedProjectAsync(db);
        var service = new TaskService(db);
        var yesterday = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(-1));

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateTaskAsync(project.Id, owner.Id, new CreateTaskRequest(
                "   ", null, TaskStatuses.ToDo, "Urgent", yesterday, outsider.Id)));

        Assert.Equal(StatusCodes.Status400BadRequest, ex.StatusCode);
        Assert.Equal("VALIDATION_ERROR", ex.Code);
        Assert.NotNull(ex.Details);
        Assert.True(ex.Details.ContainsKey("title"));
        Assert.True(ex.Details.ContainsKey("priority"));
        Assert.True(ex.Details.ContainsKey("dueDate"));
        Assert.True(ex.Details.ContainsKey("assigneeId"));
    }

    [Fact]
    public async Task UpdateAndDeleteTask_EnforcesOwnerAndAssignedMemberPermissions()
    {
        await using var db = CreateDbContext();
        var (owner, member, outsider, project) = await SeedProjectAsync(db);
        var service = new TaskService(db);
        var tomorrow = DateOnly.FromDateTime(DateTime.UtcNow.AddDays(1));

        var memberTask = await service.CreateTaskAsync(project.Id, owner.Id, new CreateTaskRequest(
            "Assigned to member", null, TaskStatuses.ToDo, TaskPriorities.Medium, tomorrow, member.Id));
        var ownerTask = await service.CreateTaskAsync(project.Id, owner.Id, new CreateTaskRequest(
            "Assigned to owner", null, TaskStatuses.ToDo, TaskPriorities.Low, tomorrow, owner.Id));

        // Outsider cannot view or edit
        var outsiderEx = await Assert.ThrowsAsync<AppException>(() =>
            service.GetProjectTasksAsync(project.Id, outsider.Id, new TaskQueryParameters()));
        Assert.Equal(StatusCodes.Status404NotFound, outsiderEx.StatusCode);

        // Member cannot create tasks
        var memberCreateEx = await Assert.ThrowsAsync<AppException>(() =>
            service.CreateTaskAsync(project.Id, member.Id, new CreateTaskRequest("Unauthorized", null)));
        Assert.Equal(StatusCodes.Status403Forbidden, memberCreateEx.StatusCode);

        // Member cannot edit another user's task
        var editOtherEx = await Assert.ThrowsAsync<AppException>(() =>
            service.UpdateTaskAsync(ownerTask.Id, member.Id, new UpdateTaskRequest(
                "Hacked", null, TaskStatuses.Done, TaskPriorities.Low, tomorrow, owner.Id)));
        Assert.Equal(StatusCodes.Status403Forbidden, editOtherEx.StatusCode);

        // Member cannot reassign their own task
        var reassignEx = await Assert.ThrowsAsync<AppException>(() =>
            service.UpdateTaskAsync(memberTask.Id, member.Id, new UpdateTaskRequest(
                "Reassign", null, TaskStatuses.InProgress, TaskPriorities.Medium, tomorrow, owner.Id)));
        Assert.Equal(StatusCodes.Status403Forbidden, reassignEx.StatusCode);

        // Member can update status of their assigned task
        var updated = await service.UpdateTaskAsync(memberTask.Id, member.Id, new UpdateTaskRequest(
            "Assigned to member", "Moving forward", TaskStatuses.InProgress, TaskPriorities.High, tomorrow, member.Id));
        Assert.Equal(TaskStatuses.InProgress, updated.Status);
        Assert.Equal(TaskPriorities.High, updated.Priority);

        // Member cannot delete tasks
        var deleteEx = await Assert.ThrowsAsync<AppException>(() =>
            service.DeleteTaskAsync(memberTask.Id, member.Id));
        Assert.Equal(StatusCodes.Status403Forbidden, deleteEx.StatusCode);

        // Owner can delete any task
        await service.DeleteTaskAsync(memberTask.Id, owner.Id);
        var remaining = await service.GetProjectTasksAsync(project.Id, owner.Id, new TaskQueryParameters());
        Assert.Equal(1, remaining.TotalCount);
    }

    [Fact]
    public async Task Member_CanCompleteAlreadyOverdueAssignedTask()
    {
        await using var db = CreateDbContext();
        var (_, member, _, project) = await SeedProjectAsync(db);

        var pastDueTask = new TaskItem
        {
            ProjectId = project.Id,
            Title = "Overdue task",
            Status = TaskStatuses.InProgress,
            Priority = TaskPriorities.High,
            DueDate = DateTime.UtcNow.Date.AddDays(-2),
            AssigneeId = member.Id
        };
        db.Tasks.Add(pastDueTask);
        await db.SaveChangesAsync();

        var service = new TaskService(db);
        var updated = await service.UpdateTaskAsync(pastDueTask.Id, member.Id, new UpdateTaskRequest(
            "Overdue task",
            null,
            TaskStatuses.Done,
            TaskPriorities.High,
            DateOnly.FromDateTime(pastDueTask.DueDate.Value),
            member.Id));

        Assert.Equal(TaskStatuses.Done, updated.Status);
    }

    [Fact]
    public async Task CreateSyncAndDelete_InvokesFirestoreTaskAccessSync()
    {
        await using var db = CreateDbContext();
        var (owner, member, outsider, project) = await SeedProjectAsync(db);
        var spy = new SpyFirestoreTaskAccessSyncService();
        var service = new TaskService(db, spy);

        var created = await service.CreateTaskAsync(project.Id, owner.Id, new CreateTaskRequest(
            "Discuss API contract", null, TaskStatuses.ToDo, TaskPriorities.Medium, null, member.Id));

        Assert.Single(spy.SyncedCalls);
        Assert.Equal(created.Id, spy.SyncedCalls[0].TaskId);
        Assert.Equal(project.Id, spy.SyncedCalls[0].ProjectId);
        Assert.Contains("uid-owner", spy.SyncedCalls[0].MemberUids);
        Assert.Contains("uid-member", spy.SyncedCalls[0].MemberUids);
        Assert.DoesNotContain("uid-outsider", spy.SyncedCalls[0].MemberUids);

        await service.SyncTaskCommentsAccessAsync(created.Id, member.Id);
        Assert.Equal(2, spy.SyncedCalls.Count);

        var outsiderEx = await Assert.ThrowsAsync<AppException>(() =>
            service.SyncTaskCommentsAccessAsync(created.Id, outsider.Id));
        Assert.Equal(StatusCodes.Status404NotFound, outsiderEx.StatusCode);

        await service.DeleteTaskAsync(created.Id, owner.Id);
        Assert.Single(spy.DeletedTaskIds);
        Assert.Equal(created.Id, spy.DeletedTaskIds[0]);
    }

    private sealed class SpyFirestoreTaskAccessSyncService : IFirestoreTaskAccessSyncService
    {
        public List<(int TaskId, int ProjectId, IReadOnlyCollection<string> MemberUids)> SyncedCalls { get; } = [];
        public List<int> DeletedTaskIds { get; } = [];

        public Task SyncTaskMembersAsync(
            int taskId,
            int projectId,
            IReadOnlyCollection<string> memberFirebaseUids,
            CancellationToken cancellationToken = default)
        {
            SyncedCalls.Add((taskId, projectId, memberFirebaseUids.ToArray()));
            return Task.CompletedTask;
        }

        public Task DeleteTaskDocumentAsync(int taskId, CancellationToken cancellationToken = default)
        {
            DeletedTaskIds.Add(taskId);
            return Task.CompletedTask;
        }
    }
}
