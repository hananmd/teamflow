using System.Security.Claims;
using Microsoft.AspNetCore.Http;
using TeamFlow.Api.Authorization;
using TeamFlow.Api.Exceptions;
using TeamFlow.Api.Middleware;
using TeamFlow.Api.Models;
using TeamFlow.Api.Services;

namespace TeamFlow.Tests;

public class FirebaseAuthMiddlewareTests
{
    [Fact]
    public async Task InvokeAsync_HealthEndpoint_BypassesAuth()
    {
        var nextCalled = false;
        var middleware = new FirebaseAuthMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var context = new DefaultHttpContext();
        context.Request.Path = "/api/health";

        await middleware.InvokeAsync(
            context,
            new StubTokenVerifier(),
            new StubProvisioningService());

        Assert.True(nextCalled);
    }

    [Fact]
    public async Task InvokeAsync_OptionsPreflight_BypassesAuth()
    {
        var nextCalled = false;
        var middleware = new FirebaseAuthMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var context = new DefaultHttpContext();
        context.Request.Method = HttpMethods.Options;
        context.Request.Path = "/api/projects";

        await middleware.InvokeAsync(
            context,
            new StubTokenVerifier(),
            new StubProvisioningService());

        Assert.True(nextCalled);
    }

    [Fact]
    public async Task InvokeAsync_MissingAuthorizationHeader_Throws401AppException()
    {
        var middleware = new FirebaseAuthMiddleware(_ => Task.CompletedTask);
        var context = new DefaultHttpContext();
        context.Request.Path = "/api/projects";

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            middleware.InvokeAsync(
                context,
                new StubTokenVerifier(),
                new StubProvisioningService()));

        Assert.Equal(StatusCodes.Status401Unauthorized, ex.StatusCode);
        Assert.Equal("UNAUTHORIZED", ex.Code);
    }

    [Fact]
    public async Task InvokeAsync_InvalidToken_Throws401AppException()
    {
        var middleware = new FirebaseAuthMiddleware(_ => Task.CompletedTask);
        var context = new DefaultHttpContext();
        context.Request.Path = "/api/projects";
        context.Request.Headers.Authorization = "Bearer bad-token";

        var verifier = new StubTokenVerifier
        {
            ExceptionToThrow = new AppException(StatusCodes.Status401Unauthorized, "UNAUTHORIZED", "Invalid token.")
        };

        var ex = await Assert.ThrowsAsync<AppException>(() =>
            middleware.InvokeAsync(context, verifier, new StubProvisioningService()));

        Assert.Equal(StatusCodes.Status401Unauthorized, ex.StatusCode);
    }

    [Fact]
    public async Task InvokeAsync_ValidToken_SetsClaimsAndCurrentUser()
    {
        var nextCalled = false;
        var middleware = new FirebaseAuthMiddleware(_ =>
        {
            nextCalled = true;
            return Task.CompletedTask;
        });

        var context = new DefaultHttpContext();
        context.Request.Path = "/api/auth/me";
        context.Request.Headers.Authorization = "Bearer valid-token";

        var verifier = new StubTokenVerifier
        {
            UserToReturn = new VerifiedFirebaseUser("uid-123", "alice@example.com", "Alice")
        };
        var provisioning = new StubProvisioningService();

        await middleware.InvokeAsync(context, verifier, provisioning);

        Assert.True(nextCalled);
        Assert.Equal("uid-123", context.User.FindFirstValue(ClaimTypes.NameIdentifier));
        Assert.Equal("alice@example.com", context.User.FindFirstValue(ClaimTypes.Email));

        var currentUser = context.GetCurrentUser();
        Assert.Equal("uid-123", currentUser.FirebaseUid);
        Assert.Equal("Alice", currentUser.Name);
    }

    private sealed class StubTokenVerifier : IFirebaseTokenVerifier
    {
        public VerifiedFirebaseUser UserToReturn { get; set; } = new("uid", "user@example.com", "User");
        public Exception? ExceptionToThrow { get; set; }

        public Task<VerifiedFirebaseUser> VerifyIdTokenAsync(string idToken, CancellationToken cancellationToken = default)
        {
            if (ExceptionToThrow is not null)
            {
                throw ExceptionToThrow;
            }

            return Task.FromResult(UserToReturn);
        }
    }

    private sealed class StubProvisioningService : IUserProvisioningService
    {
        public Task<ProvisionUserResult> ProvisionUserAsync(
            string firebaseUid,
            string email,
            string? displayName,
            CancellationToken cancellationToken = default)
        {
            var user = new User
            {
                Id = 1,
                FirebaseUid = firebaseUid,
                Email = email,
                Name = displayName ?? "User"
            };
            return Task.FromResult(new ProvisionUserResult(user, false));
        }
    }
}
