namespace TeamFlow.Api.DTOs;

public record OverdueByUserResponse(
    int AssigneeId,
    string AssigneeName,
    string AssigneeEmail,
    long OverdueTaskCount);
