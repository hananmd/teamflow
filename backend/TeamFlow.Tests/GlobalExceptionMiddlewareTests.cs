using System.Text.Json;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Logging.Abstractions;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Middleware;

namespace TeamFlow.Tests;

public class GlobalExceptionMiddlewareTests
{
    private static readonly JsonSerializerOptions JsonOptions = new()
    {
        PropertyNameCaseInsensitive = true
    };

    [Fact]
    public async Task InvokeAsync_WhenAppExceptionThrown_ReturnsConsistentJsonErrorShape()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        var details = new Dictionary<string, string[]>
        {
            ["title"] = ["Title is required."]
        };

        var middleware = new GlobalExceptionMiddleware(
            _ => throw new AppException(StatusCodes.Status400BadRequest, "VALIDATION_ERROR", "Task validation failed.", details),
            NullLogger<GlobalExceptionMiddleware>.Instance);

        await middleware.InvokeAsync(context);

        Assert.Equal(StatusCodes.Status400BadRequest, context.Response.StatusCode);
        Assert.Equal("application/json", context.Response.ContentType);

        context.Response.Body.Position = 0;
        var payload = await JsonSerializer.DeserializeAsync<ApiErrorResponse>(context.Response.Body, JsonOptions);

        Assert.NotNull(payload);
        Assert.Equal("VALIDATION_ERROR", payload.Error.Code);
        Assert.Equal("Task validation failed.", payload.Error.Message);
        Assert.NotNull(payload.Error.Details);
        Assert.Equal(["Title is required."], payload.Error.Details["title"]);
    }

    [Fact]
    public async Task InvokeAsync_WhenUnhandledExceptionThrown_Returns500WithoutLeakingDetails()
    {
        var context = new DefaultHttpContext();
        context.Response.Body = new MemoryStream();

        var middleware = new GlobalExceptionMiddleware(
            _ => throw new InvalidOperationException("Sensitive database connection string detail"),
            NullLogger<GlobalExceptionMiddleware>.Instance);

        await middleware.InvokeAsync(context);

        Assert.Equal(StatusCodes.Status500InternalServerError, context.Response.StatusCode);
        Assert.Equal("application/json", context.Response.ContentType);

        context.Response.Body.Position = 0;
        var body = await new StreamReader(context.Response.Body).ReadToEndAsync();
        var payload = JsonSerializer.Deserialize<ApiErrorResponse>(body, JsonOptions);

        Assert.NotNull(payload);
        Assert.Equal("INTERNAL_SERVER_ERROR", payload.Error.Code);
        Assert.Equal("An unexpected error occurred.", payload.Error.Message);
        Assert.DoesNotContain("Sensitive database connection string detail", body);
    }
}
