using FirebaseAdmin;
using FirebaseAdmin.Auth;
using Google.Apis.Auth.OAuth2;
using Microsoft.AspNetCore.Http;
using Microsoft.Extensions.Options;
using TeamFlow.Api.Configuration;
using TeamFlow.Api.Exceptions;

namespace TeamFlow.Api.Services;

public class FirebaseTokenVerifier : IFirebaseTokenVerifier
{
    private readonly FirebaseOptions _options;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<FirebaseTokenVerifier> _logger;
    private readonly Lock _initLock = new();
    private FirebaseAuth? _firebaseAuth;

    public FirebaseTokenVerifier(
        IOptions<FirebaseOptions> options,
        IHostEnvironment environment,
        ILogger<FirebaseTokenVerifier> logger)
    {
        _options = options.Value;
        _environment = environment;
        _logger = logger;
    }

    public async Task<VerifiedFirebaseUser> VerifyIdTokenAsync(
        string idToken,
        CancellationToken cancellationToken = default)
    {
        var auth = GetOrCreateFirebaseAuth();

        FirebaseToken decoded;
        try
        {
            decoded = await auth.VerifyIdTokenAsync(idToken, cancellationToken);
        }
        catch (FirebaseAuthException ex)
        {
            _logger.LogWarning(ex, "Firebase ID token verification failed: {ErrorCode}", ex.AuthErrorCode);
            throw new AppException(
                StatusCodes.Status401Unauthorized,
                "UNAUTHORIZED",
                "Invalid or expired authentication token.");
        }

        var email = decoded.Claims.TryGetValue("email", out var emailObj)
            ? emailObj?.ToString()?.Trim() ?? string.Empty
            : string.Empty;

        if (string.IsNullOrWhiteSpace(decoded.Uid) || string.IsNullOrWhiteSpace(email))
        {
            throw new AppException(
                StatusCodes.Status401Unauthorized,
                "UNAUTHORIZED",
                "Authentication token is missing required identity claims.");
        }

        var name = decoded.Claims.TryGetValue("name", out var nameObj)
            ? nameObj?.ToString()?.Trim()
            : null;

        return new VerifiedFirebaseUser(decoded.Uid, email, name);
    }

    private FirebaseAuth GetOrCreateFirebaseAuth()
    {
        if (_firebaseAuth is not null)
        {
            return _firebaseAuth;
        }

        lock (_initLock)
        {
            if (_firebaseAuth is not null)
            {
                return _firebaseAuth;
            }

            if (FirebaseApp.DefaultInstance is not null)
            {
                _firebaseAuth = FirebaseAuth.DefaultInstance;
                return _firebaseAuth;
            }

            GoogleCredential credential = ResolveCredential();
            var appOptions = new AppOptions
            {
                Credential = credential
            };

            if (!string.IsNullOrWhiteSpace(_options.ProjectId))
            {
                appOptions.ProjectId = _options.ProjectId.Trim();
            }

            var app = FirebaseApp.Create(appOptions);
            _firebaseAuth = FirebaseAuth.GetAuth(app);
            return _firebaseAuth;
        }
    }

    private GoogleCredential ResolveCredential()
    {
        if (!string.IsNullOrWhiteSpace(_options.CredentialsPath))
        {
            var resolvedPath = Path.IsPathRooted(_options.CredentialsPath)
                ? _options.CredentialsPath
                : Path.GetFullPath(Path.Combine(_environment.ContentRootPath, _options.CredentialsPath));

            if (!File.Exists(resolvedPath))
            {
                _logger.LogError("Firebase service account file not found at {Path}", resolvedPath);
                throw new AppException(
                    StatusCodes.Status500InternalServerError,
                    "AUTH_CONFIG_ERROR",
                    "Firebase Admin SDK is not configured on the server.");
            }

            return CredentialFactory.FromFile<ServiceAccountCredential>(resolvedPath)
                .ToGoogleCredential();
        }

        try
        {
            return GoogleCredential.GetApplicationDefault();
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Firebase Admin SDK credentials are not configured.");
            throw new AppException(
                StatusCodes.Status500InternalServerError,
                "AUTH_CONFIG_ERROR",
                "Firebase Admin SDK is not configured on the server.");
        }
    }
}
