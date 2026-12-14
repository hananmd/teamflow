using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.Data;
using TeamFlow.Api.Models;
using TeamFlow.Api.Services;

namespace TeamFlow.Tests;

public class ReportServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    [Fact]
    public void OverdueByUserSql_UsesSingleJoinAndGroupByQuery()
    {
        Assert.Contains("JOIN", ReportService.OverdueByUserSql, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("GROUP BY", ReportService.OverdueByUserSql, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task GetOverdueTasksByUserAsync_GroupsOverdueNonDoneTasksAndRespectsProjectIsolation()
    {
        await using var db = CreateDbContext();

        var owner = new User { FirebaseUid = "uid-owner", Name = "Alice Owner", Email = "alice@example.com" };
        var bob = new User { FirebaseUid = "uid-bob", Name = "Bob Member", Email = "bob@example.com" };
        var outsider = new User { FirebaseUid = "uid-outsider", Name = "Eve Outsider", Email = "eve@example.com" };
        db.Users.AddRange(owner, bob, outsider);
        await db.SaveChangesAsync();

        var sharedProject = new Project { Name = "Shared Board", OwnerId = owner.Id };
        sharedProject.Members.Add(new ProjectMember { UserId = owner.Id, Role = ProjectRoles.Owner });
        sharedProject.Members.Add(new ProjectMember { UserId = bob.Id, Role = ProjectRoles.Member });

        var privateOutsiderProject = new Project { Name = "Outsider Board", OwnerId = outsider.Id };
        privateOutsiderProject.Members.Add(new ProjectMember { UserId = outsider.Id, Role = ProjectRoles.Owner });

        db.Projects.AddRange(sharedProject, privateOutsiderProject);
        await db.SaveChangesAsync();

        var yesterday = DateTime.UtcNow.Date.AddDays(-1);
        var today = DateTime.UtcNow.Date;
        var tomorrow = DateTime.UtcNow.Date.AddDays(1);

        db.Tasks.AddRange(
            // Included: 2 overdue non-Done tasks for Bob
            new TaskItem { ProjectId = sharedProject.Id, Title = "Overdue 1", Status = TaskStatuses.ToDo, Priority = TaskPriorities.High, DueDate = yesterday, AssigneeId = bob.Id },
            new TaskItem { ProjectId = sharedProject.Id, Title = "Overdue 2", Status = TaskStatuses.InProgress, Priority = TaskPriorities.Medium, DueDate = yesterday.AddDays(-2), AssigneeId = bob.Id },
            // Included: 1 overdue non-Done task for Alice
            new TaskItem { ProjectId = sharedProject.Id, Title = "Overdue Alice", Status = TaskStatuses.ToDo, Priority = TaskPriorities.Low, DueDate = yesterday, AssigneeId = owner.Id },
            // Excluded: Done even though past due
            new TaskItem { ProjectId = sharedProject.Id, Title = "Done past", Status = TaskStatuses.Done, Priority = TaskPriorities.High, DueDate = yesterday, AssigneeId = owner.Id },
            // Excluded: due today or future
            new TaskItem { ProjectId = sharedProject.Id, Title = "Due today", Status = TaskStatuses.ToDo, Priority = TaskPriorities.Medium, DueDate = today, AssigneeId = owner.Id },
            new TaskItem { ProjectId = sharedProject.Id, Title = "Due future", Status = TaskStatuses.ToDo, Priority = TaskPriorities.Medium, DueDate = tomorrow, AssigneeId = bob.Id },
            // Excluded: unassigned or no due date
            new TaskItem { ProjectId = sharedProject.Id, Title = "Unassigned overdue", Status = TaskStatuses.ToDo, Priority = TaskPriorities.High, DueDate = yesterday, AssigneeId = null },
            new TaskItem { ProjectId = sharedProject.Id, Title = "No due date", Status = TaskStatuses.ToDo, Priority = TaskPriorities.Low, DueDate = null, AssigneeId = bob.Id },
            // Excluded: belongs to private project of outsider
            new TaskItem { ProjectId = privateOutsiderProject.Id, Title = "Outsider overdue", Status = TaskStatuses.ToDo, Priority = TaskPriorities.High, DueDate = yesterday, AssigneeId = outsider.Id }
        );
        await db.SaveChangesAsync();

        var service = new ReportService(db);
        var report = await service.GetOverdueTasksByUserAsync(owner.Id);

        Assert.Equal(2, report.Count);
        Assert.Equal(bob.Id, report[0].AssigneeId);
        Assert.Equal(2, report[0].OverdueTaskCount);
        Assert.Equal(owner.Id, report[1].AssigneeId);
        Assert.Equal(1, report[1].OverdueTaskCount);
    }
}
