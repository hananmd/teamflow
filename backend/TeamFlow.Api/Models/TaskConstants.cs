namespace TeamFlow.Api.Models;

public static class TaskStatuses
{
    public const string ToDo = "To Do";
    public const string InProgress = "In Progress";
    public const string Done = "Done";

    public static readonly IReadOnlyList<string> All = [ToDo, InProgress, Done];

    public static bool IsValid(string? value)
        => !string.IsNullOrWhiteSpace(value) &&
           All.Contains(value.Trim(), StringComparer.Ordinal);
}

public static class TaskPriorities
{
    public const string Low = "Low";
    public const string Medium = "Medium";
    public const string High = "High";

    public static readonly IReadOnlyList<string> All = [Low, Medium, High];

    public static bool IsValid(string? value)
        => !string.IsNullOrWhiteSpace(value) &&
           All.Contains(value.Trim(), StringComparer.Ordinal);
}
