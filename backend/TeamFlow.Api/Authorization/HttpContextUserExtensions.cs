using Microsoft.AspNetCore.Http;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Models;

namespace TeamFlow.Api.Authorization;

public static class HttpContextUserExtensions
{
    public const string CurrentUserKey = "CurrentUser";

    public static User GetCurrentUser(this HttpContext context)
    {
        if (context.Items.TryGetValue(CurrentUserKey, out var value) && value is User user)
        {
            return user;
        }

        throw new AppException(
            StatusCodes.Status401Unauthorized,
            "UNAUTHORIZED",
            "Authenticated user context is unavailable.");
    }
}
