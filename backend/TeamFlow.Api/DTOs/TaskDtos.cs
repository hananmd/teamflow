using System.ComponentModel.DataAnnotations;

namespace TeamFlow.Api.DTOs;

public record TaskQueryParameters(
    string? Status = null,
    string? Priority = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 50);

public record CreateTaskRequest(
    [Required(ErrorMessage = "Task title is required.")]
    [MaxLength(200, ErrorMessage = "Title must be 200 characters or fewer.")]
    string Title,
    [MaxLength(2000, ErrorMessage = "Description must be 2000 characters or fewer.")]
    string? Description = null,
    string? Status = null,
    string Priority = "Medium",
    DateOnly? DueDate = null,
    int? AssigneeId = null);

public record UpdateTaskRequest(
    [Required(ErrorMessage = "Task title is required.")]
    [MaxLength(200, ErrorMessage = "Title must be 200 characters or fewer.")]
    string Title,
    [MaxLength(2000, ErrorMessage = "Description must be 2000 characters or fewer.")]
    string? Description,
    [Required(ErrorMessage = "Status is required.")]
    string Status,
    [Required(ErrorMessage = "Priority is required.")]
    string Priority,
    DateOnly? DueDate,
    int? AssigneeId);

public record TaskResponse(
    int Id,
    int ProjectId,
    string Title,
    string? Description,
    string Status,
    string Priority,
    DateOnly? DueDate,
    int? AssigneeId,
    string? AssigneeName,
    string? AssigneeEmail,
    DateTime CreatedAt,
    DateTime UpdatedAt);

public record PagedResponse<T>(
    IReadOnlyList<T> Items,
    int Page,
    int PageSize,
    int TotalCount,
    int TotalPages);
