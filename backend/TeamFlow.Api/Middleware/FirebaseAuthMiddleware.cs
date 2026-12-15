using System.Security.Claims;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Services;

namespace TeamFlow.Api.Middleware;

public class FirebaseAuthMiddleware
{
    private const string BearerPrefix = "Bearer ";
    private readonly RequestDelegate _next;

    public FirebaseAuthMiddleware(RequestDelegate next)
    {
        _next = next;
    }

    public async Task InvokeAsync(
        HttpContext context,
        IFirebaseTokenVerifier tokenVerifier,
        IUserProvisioningService provisioningService)
    {
        if (ShouldBypass(context))
        {
            await _next(context);
            return;
        }

        var authHeader = context.Request.Headers.Authorization.ToString();
        if (string.IsNullOrWhiteSpace(authHeader) ||
            !authHeader.StartsWith(BearerPrefix, StringComparison.OrdinalIgnoreCase))
        {
            throw new AppException(
                StatusCodes.Status401Unauthorized,
                "UNAUTHORIZED",
                "Authorization Bearer token is required.");
        }

        var token = authHeader[BearerPrefix.Length..].Trim();
        if (string.IsNullOrWhiteSpace(token))
        {
            throw new AppException(
                StatusCodes.Status401Unauthorized,
                "UNAUTHORIZED",
                "Authorization Bearer token is required.");
        }

        var verifiedUser = await tokenVerifier.VerifyIdTokenAsync(token, context.RequestAborted);
        var provisioned = await provisioningService.ProvisionUserAsync(
            verifiedUser.Uid,
            verifiedUser.Email,
            verifiedUser.Name,
            context.RequestAborted);

        var claims = new List<Claim>
        {
            new(ClaimTypes.NameIdentifier, verifiedUser.Uid),
            new(ClaimTypes.Email, verifiedUser.Email),
            new(ClaimTypes.Name, provisioned.User.Name)
        };

        context.User = new ClaimsPrincipal(new ClaimsIdentity(claims, "FirebaseBearer"));
        context.Items[HttpContextUserExtensions.CurrentUserKey] = provisioned.User;

        await _next(context);
    }

    private static bool ShouldBypass(HttpContext context)
    {
        if (HttpMethods.IsOptions(context.Request.Method))
        {
            return true;
        }

        var path = context.Request.Path.Value ?? string.Empty;

        if (!path.StartsWith("/api", StringComparison.OrdinalIgnoreCase))
        {
            return true;
        }

        return path.Equals("/api/health", StringComparison.OrdinalIgnoreCase) ||
               path.Equals("/api/health/db", StringComparison.OrdinalIgnoreCase);
    }
}
