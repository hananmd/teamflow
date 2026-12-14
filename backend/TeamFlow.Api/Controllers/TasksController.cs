using Microsoft.AspNetCore.Mvc;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Services;

namespace TeamFlow.Api.Controllers;

[ApiController]
public class TasksController : ControllerBase
{
    private readonly ITaskService _taskService;

    public TasksController(ITaskService taskService)
    {
        _taskService = taskService;
    }

    [HttpGet("/api/projects/{projectId:int}/tasks")]
    public async Task<ActionResult<PagedResponse<TaskResponse>>> GetProjectTasks(
        int projectId,
        [FromQuery] string? status,
        [FromQuery] string? priority,
        [FromQuery] string? search,
        [FromQuery] int page = 1,
        [FromQuery] int pageSize = 50,
        CancellationToken cancellationToken = default)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var query = new TaskQueryParameters(status, priority, search, page, pageSize);
        var result = await _taskService.GetProjectTasksAsync(projectId, currentUser.Id, query, cancellationToken);
        return Ok(result);
    }

    [HttpPost("/api/projects/{projectId:int}/tasks")]
    public async Task<ActionResult<TaskResponse>> CreateTask(
        int projectId,
        [FromBody] CreateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var created = await _taskService.CreateTaskAsync(projectId, currentUser.Id, request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, created);
    }

    [HttpPut("/api/tasks/{id:int}")]
    public async Task<ActionResult<TaskResponse>> UpdateTask(
        int id,
        [FromBody] UpdateTaskRequest request,
        CancellationToken cancellationToken = default)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var updated = await _taskService.UpdateTaskAsync(id, currentUser.Id, request, cancellationToken);
        return Ok(updated);
    }

    [HttpDelete("/api/tasks/{id:int}")]
    public async Task<IActionResult> DeleteTask(
        int id,
        CancellationToken cancellationToken = default)
    {
        var currentUser = HttpContext.GetCurrentUser();
        await _taskService.DeleteTaskAsync(id, currentUser.Id, cancellationToken);
        return NoContent();
    }

    [HttpPost("/api/tasks/{id:int}/comments-access")]
    public async Task<IActionResult> SyncCommentsAccess(
        int id,
        CancellationToken cancellationToken = default)
    {
        var currentUser = HttpContext.GetCurrentUser();
        await _taskService.SyncTaskCommentsAccessAsync(id, currentUser.Id, cancellationToken);
        return NoContent();
    }
}
