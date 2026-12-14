using Microsoft.AspNetCore.Mvc;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Services;

namespace TeamFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ReportsController : ControllerBase
{
    private readonly IReportService _reportService;

    public ReportsController(IReportService reportService)
    {
        _reportService = reportService;
    }

    [HttpGet("overdue-by-user")]
    public async Task<ActionResult<IReadOnlyList<OverdueByUserResponse>>> GetOverdueByUser(
        CancellationToken cancellationToken = default)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var report = await _reportService.GetOverdueTasksByUserAsync(currentUser.Id, cancellationToken);
        return Ok(report);
    }
}
