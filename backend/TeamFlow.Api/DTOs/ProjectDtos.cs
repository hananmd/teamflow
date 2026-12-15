using System.ComponentModel.DataAnnotations;

namespace TeamFlow.Api.DTOs;

public record CreateProjectRequest(
    [Required(ErrorMessage = "Project name is required.")]
    [MaxLength(150, ErrorMessage = "Project name must be 150 characters or fewer.")]
    string Name,
    [MaxLength(1000, ErrorMessage = "Description must be 1000 characters or fewer.")]
    string? Description = null);

public record AddProjectMemberRequest(
    [Required(ErrorMessage = "Member email is required.")]
    [EmailAddress(ErrorMessage = "Enter a valid email address.")]
    [MaxLength(255)]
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
