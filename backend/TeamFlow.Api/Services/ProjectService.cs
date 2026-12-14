using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.Data;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Models;

namespace TeamFlow.Api.Services;

public class ProjectService : IProjectService
{
    private readonly AppDbContext _dbContext;
    private readonly IFirestoreTaskAccessSyncService? _firestoreSync;

    public ProjectService(
        AppDbContext dbContext,
        IFirestoreTaskAccessSyncService? firestoreSync = null)
    {
        _dbContext = dbContext;
        _firestoreSync = firestoreSync;
    }

    public async Task<IReadOnlyList<ProjectSummaryResponse>> GetProjectsForUserAsync(
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        return await _dbContext.Projects
            .AsNoTracking()
            .Where(p => p.Members.Any(m => m.UserId == currentUserId))
            .OrderByDescending(p => p.CreatedAt)
            .Select(p => new ProjectSummaryResponse(
                p.Id,
                p.Name,
                p.Description,
                p.OwnerId,
                p.Owner.Name,
                p.Members
                    .Where(m => m.UserId == currentUserId)
                    .Select(m => m.Role)
                    .First(),
                p.Members.Count,
                p.CreatedAt))
            .ToListAsync(cancellationToken);
    }

    public async Task<ProjectSummaryResponse> CreateProjectAsync(
        int currentUserId,
        CreateProjectRequest request,
        CancellationToken cancellationToken = default)
    {
        var trimmedName = request.Name?.Trim() ?? string.Empty;
        if (string.IsNullOrWhiteSpace(trimmedName))
        {
            throw new AppException(
                StatusCodes.Status400BadRequest,
                "VALIDATION_ERROR",
                "One or more validation errors occurred.",
                new Dictionary<string, string[]> { ["name"] = ["Project name is required."] });
        }

        var owner = await _dbContext.Users
            .AsNoTracking()
            .FirstOrDefaultAsync(u => u.Id == currentUserId, cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status401Unauthorized,
                "UNAUTHORIZED",
                "Authenticated user profile was not found.");

        var now = DateTime.UtcNow;
        var project = new Project
        {
            Name = trimmedName,
            Description = string.IsNullOrWhiteSpace(request.Description)
                ? null
                : request.Description.Trim(),
            OwnerId = currentUserId,
            CreatedAt = now
        };

        project.Members.Add(new ProjectMember
        {
            UserId = currentUserId,
            Role = ProjectRoles.Owner,
            JoinedAt = now
        });

        _dbContext.Projects.Add(project);
        await _dbContext.SaveChangesAsync(cancellationToken);

        return new ProjectSummaryResponse(
            project.Id,
            project.Name,
            project.Description,
            project.OwnerId,
            owner.Name,
            ProjectRoles.Owner,
            1,
            project.CreatedAt);
    }

    public async Task<ProjectDetailResponse> GetProjectByIdAsync(
        int projectId,
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        var project = await _dbContext.Projects
            .AsNoTracking()
            .Include(p => p.Owner)
            .Include(p => p.Members)
                .ThenInclude(m => m.User)
            .FirstOrDefaultAsync(
                p => p.Id == projectId && p.Members.Any(m => m.UserId == currentUserId),
                cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "PROJECT_NOT_FOUND",
                "Project not found.");

        var callerMembership = project.Members.First(m => m.UserId == currentUserId);
        var members = project.Members
            .OrderByDescending(m => m.Role == ProjectRoles.Owner)
            .ThenBy(m => m.User.Name)
            .Select(m => new ProjectMemberResponse(
                m.UserId,
                m.User.Name,
                m.User.Email,
                m.Role,
                m.JoinedAt))
            .ToList();

        return new ProjectDetailResponse(
            project.Id,
            project.Name,
            project.Description,
            project.OwnerId,
            project.Owner.Name,
            callerMembership.Role,
            project.CreatedAt,
            members);
    }

    public async Task DeleteProjectAsync(
        int projectId,
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        var (project, membership) = await GetAuthorizedProjectAsync(projectId, currentUserId, cancellationToken);
        RequireOwnerRole(membership, "Only project owners can delete a project.");

        var taskIds = await _dbContext.Tasks
            .AsNoTracking()
            .Where(t => t.ProjectId == project.Id)
            .Select(t => t.Id)
            .ToListAsync(cancellationToken);

        _dbContext.Projects.Remove(project);
        await _dbContext.SaveChangesAsync(cancellationToken);

        if (_firestoreSync is not null)
        {
            foreach (var taskId in taskIds)
            {
                await _firestoreSync.DeleteTaskDocumentAsync(taskId, cancellationToken);
            }
        }
    }

    public async Task<ProjectMemberResponse> AddMemberByEmailAsync(
        int projectId,
        int currentUserId,
        AddProjectMemberRequest request,
        CancellationToken cancellationToken = default)
    {
        var (project, membership) = await GetAuthorizedProjectAsync(projectId, currentUserId, cancellationToken);
        RequireOwnerRole(membership, "Only project owners can manage project members.");

        var normalizedEmail = request.Email.Trim().ToLowerInvariant();
        var userToAdd = await _dbContext.Users
            .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "USER_NOT_FOUND",
                "No registered user found with that email. Ask them to register first.");

        var alreadyMember = await _dbContext.ProjectMembers
            .AnyAsync(pm => pm.ProjectId == project.Id && pm.UserId == userToAdd.Id, cancellationToken);

        if (alreadyMember)
        {
            throw new AppException(
                StatusCodes.Status400BadRequest,
                "ALREADY_MEMBER",
                "That user is already a member of this project.");
        }

        var newMember = new ProjectMember
        {
            ProjectId = project.Id,
            UserId = userToAdd.Id,
            Role = ProjectRoles.Member,
            JoinedAt = DateTime.UtcNow
        };

        _dbContext.ProjectMembers.Add(newMember);
        await _dbContext.SaveChangesAsync(cancellationToken);

        await SyncAllProjectTasksAccessAsync(project.Id, cancellationToken);

        return new ProjectMemberResponse(
            userToAdd.Id,
            userToAdd.Name,
            userToAdd.Email,
            newMember.Role,
            newMember.JoinedAt);
    }

    public async Task RemoveMemberAsync(
        int projectId,
        int memberUserId,
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        var (project, callerMembership) = await GetAuthorizedProjectAsync(projectId, currentUserId, cancellationToken);
        RequireOwnerRole(callerMembership, "Only project owners can manage project members.");

        if (memberUserId == project.OwnerId)
        {
            throw new AppException(
                StatusCodes.Status400BadRequest,
                "CANNOT_REMOVE_OWNER",
                "The project owner cannot be removed from the project.");
        }

        var targetMembership = await _dbContext.ProjectMembers
            .FirstOrDefaultAsync(
                pm => pm.ProjectId == project.Id && pm.UserId == memberUserId,
                cancellationToken)
            ?? throw new AppException(
                StatusCodes.Status404NotFound,
                "MEMBER_NOT_FOUND",
                "Project member not found.");

        _dbContext.ProjectMembers.Remove(targetMembership);
        await _dbContext.SaveChangesAsync(cancellationToken);

        await SyncAllProjectTasksAccessAsync(project.Id, cancellationToken);
    }

    private async Task SyncAllProjectTasksAccessAsync(
        int projectId,
        CancellationToken cancellationToken)
    {
        if (_firestoreSync is null)
        {
            return;
        }

        var taskIds = await _dbContext.Tasks
            .AsNoTracking()
            .Where(t => t.ProjectId == projectId)
            .Select(t => t.Id)
            .ToListAsync(cancellationToken);

        if (taskIds.Count == 0)
        {
            return;
        }

        var memberUids = await _dbContext.ProjectMembers
            .AsNoTracking()
            .Where(pm => pm.ProjectId == projectId)
            .Select(pm => pm.User.FirebaseUid)
            .ToListAsync(cancellationToken);

        foreach (var taskId in taskIds)
        {
            await _firestoreSync.SyncTaskMembersAsync(taskId, projectId, memberUids, cancellationToken);
        }
    }

    private async Task<(Project Project, ProjectMember Membership)> GetAuthorizedProjectAsync(
        int projectId,
        int currentUserId,
        CancellationToken cancellationToken)
    {
        var project = await _dbContext.Projects
            .FirstOrDefaultAsync(p => p.Id == projectId, cancellationToken);

        if (project is null)
        {
            throw new AppException(
                StatusCodes.Status404NotFound,
                "PROJECT_NOT_FOUND",
                "Project not found.");
        }

        var membership = await _dbContext.ProjectMembers
            .FirstOrDefaultAsync(
                pm => pm.ProjectId == projectId && pm.UserId == currentUserId,
                cancellationToken);

        if (membership is null)
        {
            throw new AppException(
                StatusCodes.Status404NotFound,
                "PROJECT_NOT_FOUND",
                "Project not found.");
        }

        return (project, membership);
    }

    private static void RequireOwnerRole(ProjectMember membership, string message)
    {
        if (!string.Equals(membership.Role, ProjectRoles.Owner, StringComparison.Ordinal))
        {
            throw new AppException(
                StatusCodes.Status403Forbidden,
                "FORBIDDEN",
                message);
        }
    }
}
