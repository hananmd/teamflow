using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Data;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Models;

namespace TeamFlow.Api.Services;

public class ReportService : IReportService
{
    public const string OverdueByUserSql = """
        SELECT
            u.Id AS AssigneeId,
            u.Name AS AssigneeName,
            u.Email AS AssigneeEmail,
            COUNT(t.Id) AS OverdueTaskCount
        FROM Tasks t
        INNER JOIN ProjectMembers pm
            ON pm.ProjectId = t.ProjectId
            AND pm.UserId = {0}
        INNER JOIN Users u
            ON u.Id = t.AssigneeId
        WHERE t.Status <> {1}
            AND t.DueDate IS NOT NULL
            AND t.DueDate < {2}
        GROUP BY u.Id, u.Name, u.Email
        ORDER BY OverdueTaskCount DESC, u.Name ASC
        """;

    private readonly AppDbContext _dbContext;

    public ReportService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<IReadOnlyList<OverdueByUserResponse>> GetOverdueTasksByUserAsync(
        int currentUserId,
        CancellationToken cancellationToken = default)
    {
        var todayUtc = DateTime.UtcNow.Date;

        if (_dbContext.Database.IsRelational())
        {
            return await _dbContext.Database
                .SqlQueryRaw<OverdueByUserResponse>(
                    OverdueByUserSql,
                    currentUserId,
                    TaskStatuses.Done,
                    todayUtc)
                .ToListAsync(cancellationToken);
        }

        // In-memory EF provider does not support raw SQL; execute equivalent JOIN + GROUP BY query for unit tests.
        var overdueAssignments = await _dbContext.Tasks
            .AsNoTracking()
            .Where(t =>
                t.AssigneeId != null &&
                t.Status != TaskStatuses.Done &&
                t.DueDate != null &&
                t.DueDate.Value.Date < todayUtc &&
                t.Project.Members.Any(pm => pm.UserId == currentUserId))
            .Select(t => new
            {
                AssigneeId = t.AssigneeId!.Value,
                AssigneeName = t.Assignee!.Name,
                AssigneeEmail = t.Assignee!.Email
            })
            .ToListAsync(cancellationToken);

        return overdueAssignments
            .GroupBy(x => new { x.AssigneeId, x.AssigneeName, x.AssigneeEmail })
            .Select(g => new OverdueByUserResponse(
                g.Key.AssigneeId,
                g.Key.AssigneeName,
                g.Key.AssigneeEmail,
                g.LongCount()))
            .OrderByDescending(r => r.OverdueTaskCount)
            .ThenBy(r => r.AssigneeName)
            .ToList();
    }
}
