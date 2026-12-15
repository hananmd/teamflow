using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.Data;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Models;

namespace TeamFlow.Api.Services;

public class TaskService : ITaskService
{
    private readonly AppDbContext _dbContext;
    private readonly IFirestoreTaskAccessSyncService? _firestoreSync;

    public TaskService(
        AppDbContext dbContext,
        IFirestoreTaskAccessSyncService? firestoreSync = null)
    {
        _dbContext = dbContext;
        _firestoreSync = firestoreSync;
    }

    public async Task<PagedResponse<TaskResponse>> GetProjectTasksAsync(
        int projectId,
        int currentUserId,
        TaskQueryParameters query,
        CancellationToken cancellationToken = default)
    {
        await RequireProjectMembershipAsync(projectId, currentUserId, cancellationToken);

        var validationErrors = new Dictionary<string, string[]>();
        string? statusFilter = null;
        string? priorityFilter = null;

        if (!string.IsNullOrWhiteSpace(query.Status))
        {
            var trimmedStatus = query.Status.Trim();
            if (!TaskStatuses.IsValid(trimmedStatus))
            {
                validationErrors["status"] = [$"Status must be one of: {string.Join(", ", TaskStatuses.All)}."];
            }
            else
            {
                statusFilter = trimmedStatus;
            }
        }

        if (!string.IsNullOrWhiteSpace(query.Priority))
        {
            var trimmedPriority = query.Priority.Trim();
            if (!TaskPriorities.IsValid(trimmedPriority))
            {
                validationErrors["priority"] = [$"Priority must be one of: {string.Join(", ", TaskPriorities.All)}."];
            }
            else
            {
                priorityFilter = trimmedPriority;
            }
        }

        if (validationErrors.Count > 0)
        {
            throw new AppException(
                StatusCodes.Status400BadRequest,
                "VALIDATION_ERROR",
                "Invalid task filter parameters.",
                validationErrors);
        }

        var page = Math.Max(1, query.Page);
        var pageSize = Math.Clamp(query.PageSize, 1, 100);

        var tasksQuery = _dbContext.Tasks
            .AsNoTracking()
            .Where(t => t.ProjectId == projectId);

        if (priorityFilter is not null)
        {
            tasksQuery = tasksQuery.Where(t => t.Priority == priorityFilter);
        }

        if (statusFilter is not null)
        {
            tasksQuery = tasksQuery.Where(t => t.Status == statusFilter);
        }

        if (!string.IsNullOrWhiteSpace(query.Search))
        {
            var normalizedSearch = query.Search.Trim().ToLowerInvariant();
            tasksQuery = tasksQuery.Where(t => t.Title.ToLower().Contains(normalizedSearch));
        }

        var totalCount = await tasksQuery.CountAsync(cancellationToken);
        var totalPages = totalCount == 0
            ? 0
            : (int)Math.Ceiling(totalCount / (double)pageSize);

        var rows = await tasksQuery
            .OrderByDescending(t => t.CreatedAt)
            .ThenByDescending(t => t.Id)
            .Skip((page - 1) * pageSize)
            .Take(pageSize)
            .Select(t => new TaskProjection(
                t.Id,
                t.ProjectId,
                t.Title,
                t.Description,
                t.Status,
                t.Priority,
                t.DueDate,
                t.AssigneeId,
                t.Assignee != null ? t.Assignee.Name : null,
                t.Assignee != null ? t.Assignee.Email : null,
                t.CreatedAt,
                t.UpdatedAt))
            .ToListAsync(cancellationToken);

        var items = rows.Select(MapToResponse).ToList();

        return new PagedResponse<TaskResponse>(items, page, pageSize, totalCount, totalPages);
    }

    public async Task<TaskResponse> CreateTaskAsync(
        int projectId,
        int currentUserId,
        CreateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var membership = await RequireProjectMembershipAsync(projectId, currentUserId, cancellationToken);
        if (!string.Equals(membership.Role, ProjectRoles.Owner, StringComparison.Ordinal))
        {
            throw new AppException(
                StatusCodes.Status403Forbidden,
                "FORBIDDEN",
                "Only project owners can create tasks.");
        }

        var desiredStatus = string.IsNullOrWhiteSpace(request.Status)
            ? TaskStatuses.ToDo
            : request.Status.Trim();
        var desiredPriority = request.Priority?.Trim() ?? string.Empty;

        var errors = ValidateTaskFields(
            request.Title,
            desiredStatus,
            desiredPriority,
            request.DueDate,
            previousDueDate: null);

        await ValidateAssigneeMembershipAsync(projectId, request.AssigneeId, errors, cancellationToken);

        if (errors.Count > 0)
        {
            throw new AppException(
                StatusCodes.Status400BadRequest,
                "VALIDATION_ERROR",
                "Task validation failed.",
                errors);
        }

        var now = DateTime.UtcNow;
        var task = new TaskItem
        {
            ProjectId = projectId,
            Title = request.Title.Trim(),
            Description = string.IsNullOrWhiteSpace(request.Description)
                ? null
                : request.Description.Trim(),
            Status = desiredStatus,
            Priority = desiredPriority,
            DueDate = request.DueDate?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc),
            AssigneeId = request.AssigneeId,
            CreatedAt = now,
            UpdatedAt = now
        };

        _dbContext.Tasks.Add(task);
        await _dbContext.SaveChangesAsync(cancellationToken);

        await SyncProjectMemberUidsForTaskAsync(task.Id, projectId, cancellationToken);

        return await LoadTaskResponseAsync(task.Id, cancellationToken);
    }

    public async Task<TaskResponse> UpdateTaskAsync(
        int taskId,
        int currentUserId,
        UpdateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var task = await _dbContext.Tasks
            .FirstOrDefaultAsync(t => t.Id == taskId, cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "TASK_NOT_FOUND",
                "Task not found.");

        var membership = await _dbContext.ProjectMembers
            .AsNoTracking()
            .FirstOrDefaultAsync(
                pm => pm.ProjectId == task.ProjectId && pm.UserId == currentUserId,
                cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "TASK_NOT_FOUND",
                "Task not found.");

        var isOwner = string.Equals(membership.Role, ProjectRoles.Owner, StringComparison.Ordinal);
        if (!isOwner)
        {
            if (task.AssigneeId != currentUserId)
            {
                throw new AppException(
                    StatusCodes.Status403Forbidden,
                    "FORBIDDEN",
                    "Members can only edit tasks assigned to them.");
            }

            if (request.AssigneeId != task.AssigneeId)
            {
                throw new AppException(
                    StatusCodes.Status403Forbidden,
                    "FORBIDDEN",
                    "Only project owners can reassign tasks.");
            }
        }

        var existingDueDate = task.DueDate.HasValue
            ? DateOnly.FromDateTime(task.DueDate.Value)
            : (DateOnly?)null;

        var desiredStatus = request.Status?.Trim() ?? string.Empty;
        var desiredPriority = request.Priority?.Trim() ?? string.Empty;

        var errors = ValidateTaskFields(
            request.Title,
            desiredStatus,
            desiredPriority,
            request.DueDate,
            existingDueDate);

        if (isOwner)
        {
            await ValidateAssigneeMembershipAsync(task.ProjectId, request.AssigneeId, errors, cancellationToken);
        }

        if (errors.Count > 0)
        {
            throw new AppException(
                StatusCodes.Status400BadRequest,
                "VALIDATION_ERROR",
                "Task validation failed.",
                errors);
        }

        task.Title = request.Title.Trim();
        task.Description = string.IsNullOrWhiteSpace(request.Description)
            ? null
            : request.Description.Trim();
        task.Status = desiredStatus;
        task.Priority = desiredPriority;
        task.DueDate = request.DueDate?.ToDateTime(TimeOnly.MinValue, DateTimeKind.Utc);
        task.AssigneeId = request.AssigneeId;
        task.UpdatedAt = DateTime.UtcNow;

        await _dbContext.SaveChangesAsync(cancellationToken);

        return await LoadTaskResponseAsync(task.Id, cancellationToken);
    }

    public async Task DeleteTaskAsync(
        int taskId,
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        var task = await _dbContext.Tasks
            .FirstOrDefaultAsync(t => t.Id == taskId, cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "TASK_NOT_FOUND",
                "Task not found.");

        var membership = await _dbContext.ProjectMembers
            .AsNoTracking()
            .FirstOrDefaultAsync(
                pm => pm.ProjectId == task.ProjectId && pm.UserId == currentUserId,
                cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "TASK_NOT_FOUND",
                "Task not found.");

        if (!string.Equals(membership.Role, ProjectRoles.Owner, StringComparison.Ordinal))
        {
            throw new AppException(
                StatusCodes.Status403Forbidden,
                "FORBIDDEN",
                "Only project owners can delete tasks.");
        }

        _dbContext.Tasks.Remove(task);
        await _dbContext.SaveChangesAsync(cancellationToken);

        if (_firestoreSync is not null)
        {
            await _firestoreSync.DeleteTaskDocumentAsync(taskId, cancellationToken);
        }
    }

    public async Task SyncTaskCommentsAccessAsync(
        int taskId,
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        var task = await _dbContext.Tasks
            .AsNoTracking()
            .FirstOrDefaultAsync(t => t.Id == taskId, cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "TASK_NOT_FOUND",
                "Task not found.");

        var isMember = await _dbContext.ProjectMembers
            .AsNoTracking()
            .AnyAsync(
                pm => pm.ProjectId == task.ProjectId && pm.UserId == currentUserId,
                cancellationToken);

        if (!isMember)
        {
            throw new AppException(
                StatusCodes.Status404NotFound,
                "TASK_NOT_FOUND",
                "Task not found.");
        }

        await SyncProjectMemberUidsForTaskAsync(task.Id, task.ProjectId, cancellationToken);
    }

    private async Task SyncProjectMemberUidsForTaskAsync(
        int taskId,
        int projectId,
        CancellationToken cancellationToken)
    {
        if (_firestoreSync is null)
        {
            return;
        }

        var memberUids = await _dbContext.ProjectMembers
            .AsNoTracking()
            .Where(pm => pm.ProjectId == projectId)
            .Select(pm => pm.User.FirebaseUid)
            .ToListAsync(cancellationToken);

        await _firestoreSync.SyncTaskMembersAsync(taskId, projectId, memberUids, cancellationToken);
    }

    private async Task<ProjectMember> RequireProjectMembershipAsync(
        int projectId,
        int currentUserId,
        CancellationToken cancellationToken)
    {
        var membership = await _dbContext.ProjectMembers
            .AsNoTracking()
            .FirstOrDefaultAsync(
                pm => pm.ProjectId == projectId && pm.UserId == currentUserId,
                cancellationToken);

        return membership ?? throw new AppException(
            StatusCodes.Status404NotFound,
            "PROJECT_NOT_FOUND",
            "Project not found.");
    }

    private static Dictionary<string, string[]> ValidateTaskFields(
        string? title,
        string status,
        string priority,
        DateOnly? dueDate,
        DateOnly? previousDueDate)
    {
        var errors = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(title))
        {
            errors["title"] = ["Task title is required."];
        }
        else if (title.Trim().Length > 200)
        {
            errors["title"] = ["Title must be 200 characters or fewer."];
        }

        if (!TaskStatuses.IsValid(status))
        {
            errors["status"] = [$"Status must be one of: {string.Join(", ", TaskStatuses.All)}."];
        }

        if (!TaskPriorities.IsValid(priority))
        {
            errors["priority"] = [$"Priority must be one of: {string.Join(", ", TaskPriorities.All)}."];
        }

        if (dueDate.HasValue && dueDate != previousDueDate)
        {
            var today = DateOnly.FromDateTime(DateTime.UtcNow);
            if (dueDate.Value < today)
            {
                errors["dueDate"] = ["Due date cannot be in the past."];
            }
        }

        return errors;
    }

    private async Task ValidateAssigneeMembershipAsync(
        int projectId,
        int? assigneeId,
        Dictionary<string, string[]> errors,
        CancellationToken cancellationToken)
    {
        if (!assigneeId.HasValue)
        {
            return;
        }

        var isMember = await _dbContext.ProjectMembers
            .AsNoTracking()
            .AnyAsync(pm => pm.ProjectId == projectId && pm.UserId == assigneeId.Value, cancellationToken);

        if (!isMember)
        {
            errors["assigneeId"] = ["Assignee must belong to the project."];
        }
    }

    private async Task<TaskResponse> LoadTaskResponseAsync(int taskId, CancellationToken cancellationToken)
    {
        var row = await _dbContext.Tasks
            .AsNoTracking()
            .Where(t => t.Id == taskId)
            .Select(t => new TaskProjection(
                t.Id,
                t.ProjectId,
                t.Title,
                t.Description,
                t.Status,
                t.Priority,
                t.DueDate,
                t.AssigneeId,
                t.Assignee != null ? t.Assignee.Name : null,
                t.Assignee != null ? t.Assignee.Email : null,
                t.CreatedAt,
                t.UpdatedAt))
            .FirstAsync(cancellationToken);

        return MapToResponse(row);
    }

    private static TaskResponse MapToResponse(TaskProjection row)
        => new(
            row.Id,
            row.ProjectId,
            row.Title,
            row.Description,
            row.Status,
            row.Priority,
            row.DueDate.HasValue ? DateOnly.FromDateTime(row.DueDate.Value) : null,
            row.AssigneeId,
            row.AssigneeName,
            row.AssigneeEmail,
            row.CreatedAt,
            row.UpdatedAt);

    private sealed record TaskProjection(
        int Id,
        int ProjectId,
        string Title,
        string? Description,
        string Status,
        string Priority,
        DateTime? DueDate,
        int? AssigneeId,
        string? AssigneeName,
        string? AssigneeEmail,
        DateTime CreatedAt,
        DateTime UpdatedAt);
}
