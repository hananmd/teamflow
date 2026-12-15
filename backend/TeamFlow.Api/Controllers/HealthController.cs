using Microsoft.AspNetCore.Mvc;
using Microsoft.Extensions.DependencyInjection;
using TeamFlow.Api.Data;
using TeamFlow.Api.DTOs;

namespace TeamFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class HealthController : ControllerBase
{
    private readonly IServiceProvider _serviceProvider;

    public HealthController(IServiceProvider serviceProvider)
    {
        _serviceProvider = serviceProvider;
    }

    [HttpGet]
    public ActionResult<HealthResponse> Get()
    {
        return Ok(new HealthResponse("ok", DateTime.UtcNow));
    }

    [HttpGet("db")]
    public async Task<IActionResult> GetDatabaseHealth(CancellationToken cancellationToken)
    {
        var dbContext = _serviceProvider.GetService<AppDbContext>();
        if (dbContext is null)
        {
            return StatusCode(
                StatusCodes.Status503ServiceUnavailable,
                new { status = "degraded", database = "unavailable", timestampUtc = DateTime.UtcNow });
        }

        try
        {
            var canConnect = await dbContext.Database.CanConnectAsync(cancellationToken);
            if (canConnect)
            {
                return Ok(new { status = "ok", database = "connected", timestampUtc = DateTime.UtcNow });
            }
        }
        catch
        {
            // Return degraded 503 status without leaking connection string details.
        }

        return StatusCode(
            StatusCodes.Status503ServiceUnavailable,
            new { status = "degraded", database = "unavailable", timestampUtc = DateTime.UtcNow });
    }
}
