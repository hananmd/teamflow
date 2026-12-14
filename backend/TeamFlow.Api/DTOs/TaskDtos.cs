using System.ComponentModel.DataAnnotations;

namespace TeamFlow.Api.DTOs;

public record TaskQueryParameters(
    string? Status = null,
    string? Priority = null,
    string? Search = null,
    int Page = 1,
    int PageSize = 50);

public record CreateTaskRequest(
    [property: Required(ErrorMessage = "Task title is required.")]
    [property: MaxLength(200, ErrorMessage = "Title must be 200 characters or fewer.")]
    string Title,
    [property: MaxLength(2000, ErrorMessage = "Description must be 2000 characters or fewer.")]
    string? Description = null,
    string? Status = null,
    string Priority = "Medium",
    DateOnly? DueDate = null,
    int? AssigneeId = null);

public record UpdateTaskRequest(
    [property: Required(ErrorMessage = "Task title is required.")]
    [property: MaxLength(200, ErrorMessage = "Title must be 200 characters or fewer.")]
    string Title,
    [property: MaxLength(2000, ErrorMessage = "Description must be 2000 characters or fewer.")]
    string? Description,
    [property: Required(ErrorMessage = "Status is required.")]
    string Status,
    [property: Required(ErrorMessage = "Priority is required.")]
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
