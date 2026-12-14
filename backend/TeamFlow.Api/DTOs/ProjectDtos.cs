using System.ComponentModel.DataAnnotations;

namespace TeamFlow.Api.DTOs;

public record CreateProjectRequest(
    [property: Required(ErrorMessage = "Project name is required.")]
    [property: MaxLength(150, ErrorMessage = "Project name must be 150 characters or fewer.")]
    string Name,
    [property: MaxLength(1000, ErrorMessage = "Description must be 1000 characters or fewer.")]
    string? Description = null);

public record AddProjectMemberRequest(
    [property: Required(ErrorMessage = "Member email is required.")]
    [property: EmailAddress(ErrorMessage = "Enter a valid email address.")]
    [property: MaxLength(255)]
    string Email);

public record ProjectMemberResponse(
    int UserId,
    string Name,
    string Email,
    string Role,
    DateTime JoinedAt);

public record ProjectSummaryResponse(
    int Id,
    string Name,
    string? Description,
    int OwnerId,
    string OwnerName,
    string CurrentUserRole,
    int MemberCount,
    DateTime CreatedAt);

public record ProjectDetailResponse(
    int Id,
    string Name,
    string? Description,
    int OwnerId,
    string OwnerName,
    string CurrentUserRole,
    DateTime CreatedAt,
    IReadOnlyList<ProjectMemberResponse> Members);
