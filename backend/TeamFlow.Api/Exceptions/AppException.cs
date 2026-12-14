namespace TeamFlow.Api.Exceptions;

public class AppException : Exception
{
    public int StatusCode { get; }
    public string Code { get; }
    public IDictionary<string, string[]>? Details { get; }

    public AppException(
        int statusCode,
        string code,
        string message,
        IDictionary<string, string[]>? details = null)
        : base(message)
    {
        StatusCode = statusCode;
        Code = code;
        Details = details;
    }
}
