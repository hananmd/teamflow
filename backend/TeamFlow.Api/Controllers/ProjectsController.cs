using Microsoft.AspNetCore.Mvc;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Services;

namespace TeamFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class ProjectsController : ControllerBase
{
    private readonly IProjectService _projectService;

    public ProjectsController(IProjectService projectService)
    {
        _projectService = projectService;
    }

    [HttpGet]
    public async Task<ActionResult<IReadOnlyList<ProjectSummaryResponse>>> GetProjects(
        CancellationToken cancellationToken)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var projects = await _projectService.GetProjectsForUserAsync(currentUser.Id, cancellationToken);
        return Ok(projects);
    }

    [HttpPost]
    public async Task<ActionResult<ProjectSummaryResponse>> CreateProject(
        [FromBody] CreateProjectRequest request,
        CancellationToken cancellationToken)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var created = await _projectService.CreateProjectAsync(currentUser.Id, request, cancellationToken);
        return CreatedAtAction(nameof(GetProjectById), new { id = created.Id }, created);
    }

    [HttpGet("{id:int}")]
    public async Task<ActionResult<ProjectDetailResponse>> GetProjectById(
        int id,
        CancellationToken cancellationToken)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var project = await _projectService.GetProjectByIdAsync(id, currentUser.Id, cancellationToken);
        return Ok(project);
    }

    [HttpDelete("{id:int}")]
    public async Task<IActionResult> DeleteProject(
        int id,
        CancellationToken cancellationToken)
    {
        var currentUser = HttpContext.GetCurrentUser();
        await _projectService.DeleteProjectAsync(id, currentUser.Id, cancellationToken);
        return NoContent();
    }

    [HttpPost("{id:int}/members")]
    public async Task<ActionResult<ProjectMemberResponse>> AddMember(
        int id,
        [FromBody] AddProjectMemberRequest request,
        CancellationToken cancellationToken)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var member = await _projectService.AddMemberByEmailAsync(id, currentUser.Id, request, cancellationToken);
        return StatusCode(StatusCodes.Status201Created, member);
    }

    [HttpDelete("{id:int}/members/{userId:int}")]
    public async Task<IActionResult> RemoveMember(
        int id,
        int userId,
        CancellationToken cancellationToken)
    {
        var currentUser = HttpContext.GetCurrentUser();
        await _projectService.RemoveMemberAsync(id, userId, currentUser.Id, cancellationToken);
        return NoContent();
    }
}
