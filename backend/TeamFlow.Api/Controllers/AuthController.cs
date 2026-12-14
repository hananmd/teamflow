using System.Security.Claims;
using Microsoft.AspNetCore.Mvc;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Services;

namespace TeamFlow.Api.Controllers;

[ApiController]
[Route("api/[controller]")]
public class AuthController : ControllerBase
{
    private readonly IUserProvisioningService _provisioningService;

    public AuthController(IUserProvisioningService provisioningService)
    {
        _provisioningService = provisioningService;
    }

    [HttpPost("sync")]
    public async Task<ActionResult<UserProfileResponse>> Sync(
        [FromBody] SyncUserRequest? request,
        CancellationToken cancellationToken)
    {
        var currentUser = HttpContext.GetCurrentUser();
        var claimEmail = User.FindFirstValue(ClaimTypes.Email) ?? currentUser.Email;
        var claimName = User.FindFirstValue(ClaimTypes.Name);
        var desiredName = string.IsNullOrWhiteSpace(request?.Name) ? claimName : request.Name;

        var result = await _provisioningService.ProvisionUserAsync(
            currentUser.FirebaseUid,
            claimEmail,
            desiredName,
            cancellationToken);

        var response = ToResponse(result.User);
        if (result.Created)
        {
            return StatusCode(StatusCodes.Status201Created, response);
        }

        return Ok(response);
    }

    [HttpGet("me")]
    public ActionResult<UserProfileResponse> Me()
    {
        var currentUser = HttpContext.GetCurrentUser();
        return Ok(ToResponse(currentUser));
    }

    private static UserProfileResponse ToResponse(Models.User user)
        => new(user.Id, user.FirebaseUid, user.Name, user.Email, user.CreatedAt);
}
