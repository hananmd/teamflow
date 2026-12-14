using Microsoft.AspNetCore.Http;
using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.Data;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Models;
using TeamFlow.Api.Services;

namespace TeamFlow.Tests;

public class ProjectServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    private static async Task<(User Owner, User Member, User Outsider)> SeedUsersAsync(AppDbContext db)
    {
        var owner = new User { FirebaseUid = "uid-owner", Name = "Alice Owner", Email = "owner@example.com" };
        var member = new User { FirebaseUid = "uid-member", Name = "Bob Member", Email = "member@example.com" };
        var outsider = new User { FirebaseUid = "uid-outsider", Name = "Eve Outsider", Email = "outsider@example.com" };
        db.Users.AddRange(owner, member, outsider);
        await db.SaveChangesAsync();
        return (owner, member, outsider);
    }

    [Fact]
    public async Task CreateProjectAsync_AddsCreatorAsOwnerAndIsolatesProjects()
    {
        await using var db = CreateDbContext();
        var (owner, _, outsider) = await SeedUsersAsync(db);
        var service = new ProjectService(db);

        var created = await service.CreateProjectAsync(
            owner.Id,
            new CreateProjectRequest("  Alpha Board  ", "  Sprint tracking  "));

        Assert.Equal("Alpha Board", created.Name);
        Assert.Equal("Sprint tracking", created.Description);
        Assert.Equal(ProjectRoles.Owner, created.CurrentUserRole);
        Assert.Equal(1, created.MemberCount);

        var ownerProjects = await service.GetProjectsForUserAsync(owner.Id);
        var outsiderProjects = await service.GetProjectsForUserAsync(outsider.Id);

        Assert.Single(ownerProjects);
        Assert.Empty(outsiderProjects);
    }

    [Fact]
    public async Task GetProjectByIdAsync_Outsider_Throws404NotFound()
    {
        await using var db = CreateDbContext();
        var (owner, _, outsider) = await SeedUsersAsync(db);
        var service = new ProjectService(db);

        var project = await service.CreateProjectAsync(owner.Id, new CreateProjectRequest("Private Project"));

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            service.GetProjectByIdAsync(project.Id, outsider.Id));

        Assert.Equal(StatusCodes.Status404NotFound, ex.StatusCode);
        Assert.Equal("PROJECT_NOT_FOUND", ex.Code);
    }

    [Fact]
    public async Task AddMemberByEmailAsync_GrantsAccessAndEnforcesValidation()
    {
        await using var db = CreateDbContext();
        var (owner, member, _) = await SeedUsersAsync(db);
        var service = new ProjectService(db);

        var project = await service.CreateProjectAsync(owner.Id, new CreateProjectRequest("Team Project"));

        var missingEx = await Assert.ThrowsAsync<AppException>(() =>
            service.AddMemberByEmailAsync(project.Id, owner.Id, new AddProjectMemberRequest("unknown@example.com")));
        Assert.Equal(StatusCodes.Status404NotFound, missingEx.StatusCode);
        Assert.Equal("USER_NOT_FOUND", missingEx.Code);

        var added = await service.AddMemberByEmailAsync(
            project.Id,
            owner.Id,
            new AddProjectMemberRequest("MEMBER@example.com"));
        Assert.Equal(member.Id, added.UserId);
        Assert.Equal(ProjectRoles.Member, added.Role);

        var duplicateEx = await Assert.ThrowsAsync<AppException>(() =>
            service.AddMemberByEmailAsync(project.Id, owner.Id, new AddProjectMemberRequest("member@example.com")));
        Assert.Equal(StatusCodes.Status400BadRequest, duplicateEx.StatusCode);
        Assert.Equal("ALREADY_MEMBER", duplicateEx.Code);

        var memberView = await service.GetProjectByIdAsync(project.Id, member.Id);
        Assert.Equal(ProjectRoles.Member, memberView.CurrentUserRole);
        Assert.Equal(2, memberView.Members.Count);
    }

    [Fact]
    public async Task MemberRole_CannotManageMembershipOrDeleteProject()
    {
        await using var db = CreateDbContext();
        var (owner, member, outsider) = await SeedUsersAsync(db);
        var service = new ProjectService(db);

        var project = await service.CreateProjectAsync(owner.Id, new CreateProjectRequest("Protected Project"));
        await service.AddMemberByEmailAsync(project.Id, owner.Id, new AddProjectMemberRequest(member.Email));

        var addEx = await Assert.ThrowsAsync<AppException>(() =>
            service.AddMemberByEmailAsync(project.Id, member.Id, new AddProjectMemberRequest(outsider.Email)));
        Assert.Equal(StatusCodes.Status403Forbidden, addEx.StatusCode);

        var removeEx = await Assert.ThrowsAsync<AppException>(() =>
            service.RemoveMemberAsync(project.Id, owner.Id, member.Id));
        Assert.Equal(StatusCodes.Status403Forbidden, removeEx.StatusCode);

        var deleteEx = await Assert.ThrowsAsync<AppException>(() =>
            service.DeleteProjectAsync(project.Id, member.Id));
        Assert.Equal(StatusCodes.Status403Forbidden, deleteEx.StatusCode);
    }

    [Fact]
    public async Task Owner_CanRemoveMemberAndDeleteProject_ButCannotRemoveSelf()
    {
        await using var db = CreateDbContext();
        var (owner, member, _) = await SeedUsersAsync(db);
        var service = new ProjectService(db);

        var project = await service.CreateProjectAsync(owner.Id, new CreateProjectRequest("Managed Project"));
        await service.AddMemberByEmailAsync(project.Id, owner.Id, new AddProjectMemberRequest(member.Email));

        var selfRemoveEx = await Assert.ThrowsAsync<AppException>(() =>
            service.RemoveMemberAsync(project.Id, owner.Id, owner.Id));
        Assert.Equal(StatusCodes.Status400BadRequest, selfRemoveEx.StatusCode);
        Assert.Equal("CANNOT_REMOVE_OWNER", selfRemoveEx.Code);

        await service.RemoveMemberAsync(project.Id, member.Id, owner.Id);
        Assert.Empty(await service.GetProjectsForUserAsync(member.Id));

        await service.DeleteProjectAsync(project.Id, owner.Id);
        Assert.Empty(await service.GetProjectsForUserAsync(owner.Id));
    }
}
