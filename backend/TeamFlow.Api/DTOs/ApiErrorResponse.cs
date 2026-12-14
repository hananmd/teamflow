namespace TeamFlow.Api.DTOs;

public record ApiErrorDetail(
    string Code,
    string Message,
    IDictionary<string, string[]>? Details = null);

public record ApiErrorResponse(ApiErrorDetail Error);
