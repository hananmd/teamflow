using System.Text.Json;
using Google.Apis.Auth.OAuth2;
using Microsoft.AspNetCore.Http;
using TeamFlow.Api.Configuration;
using TeamFlow.Api.Exceptions;

namespace TeamFlow.Api.Services;

internal static class FirebaseCredentialHelper
{
    public static GoogleCredential ResolveRequiredCredential(
        FirebaseOptions options,
        IHostEnvironment environment,
        ILogger logger)
    {
        var resolved = TryLoadCredential(options, environment, logger, throwOnMissingFile: true);
        if (resolved is not null)
        {
            return resolved.Value.Credential;
        }

        try
        {
            return GoogleCredential.GetApplicationDefault();
        }
        catch (Exception ex)
        {
            logger.LogError(ex, "Firebase Admin SDK credentials are not configured.");
            throw new AppException(
                StatusCodes.Status500InternalServerError,
                "AUTH_CONFIG_ERROR",
                "Firebase Admin SDK is not configured on the server.");
        }
    }

    public static async Task<(string ProjectId, string AccessToken)?> TryResolveScopedAccessTokenAsync(
        FirebaseOptions options,
        IHostEnvironment environment,
        ILogger logger,
        string scope,
        CancellationToken cancellationToken)
    {
        try
        {
            var projectId = options.ProjectId?.Trim() ?? string.Empty;
            var loaded = TryLoadCredential(options, environment, logger, throwOnMissingFile: false);

            GoogleCredential credential;
            if (loaded is not null)
            {
                credential = loaded.Value.Credential.CreateScoped(scope);
                if (string.IsNullOrWhiteSpace(projectId))
                {
                    projectId = loaded.Value.ProjectId;
                }
            }
            else
            {
                credential = GoogleCredential.GetApplicationDefault().CreateScoped(scope);
            }

            if (string.IsNullOrWhiteSpace(projectId))
            {
                logger.LogDebug("Firebase ProjectId is not configured; skipping Firestore sync.");
                return null;
            }

            var accessToken = await ((ITokenAccess)credential).GetAccessTokenForRequestAsync(
                null,
                cancellationToken);

            return (projectId, accessToken);
        }
        catch (Exception ex)
        {
            logger.LogDebug(ex, "Skipping Firestore sync because Firebase credentials are unavailable.");
            return null;
        }
    }

    private static (GoogleCredential Credential, string ProjectId)? TryLoadCredential(
        FirebaseOptions options,
        IHostEnvironment environment,
        ILogger logger,
        bool throwOnMissingFile)
    {
        if (!string.IsNullOrWhiteSpace(options.CredentialsJson))
        {
            try
            {
                var credential = CredentialFactory
                    .FromJson<ServiceAccountCredential>(options.CredentialsJson)
                    .ToGoogleCredential();
                var projectId = ExtractProjectIdFromJson(options.CredentialsJson);
                return (credential, projectId);
            }
            catch (Exception ex)
            {
                logger.LogError(ex, "Invalid Firebase CredentialsJson configuration.");
                if (throwOnMissingFile)
                {
                    throw new AppException(
                        StatusCodes.Status500InternalServerError,
                        "AUTH_CONFIG_ERROR",
                        "Firebase Admin SDK credentials JSON is invalid.");
                }
                return null;
            }
        }

        if (!string.IsNullOrWhiteSpace(options.CredentialsPath))
        {
            var resolvedPath = Path.IsPathRooted(options.CredentialsPath)
                ? options.CredentialsPath
                : Path.GetFullPath(Path.Combine(environment.ContentRootPath, options.CredentialsPath));

            if (!File.Exists(resolvedPath))
            {
                if (throwOnMissingFile)
                {
                    logger.LogError("Firebase service account file not found at {Path}", resolvedPath);
                    throw new AppException(
                        StatusCodes.Status500InternalServerError,
                        "AUTH_CONFIG_ERROR",
                        "Firebase Admin SDK is not configured on the server.");
                }

                logger.LogDebug("Firebase service account file not found at {Path}; skipping Firestore sync.", resolvedPath);
                return null;
            }

            var json = File.ReadAllText(resolvedPath);
            var credential = CredentialFactory
                .FromFile<ServiceAccountCredential>(resolvedPath)
                .ToGoogleCredential();
            var projectId = ExtractProjectIdFromJson(json);
            return (credential, projectId);
        }

        return null;
    }

    private static string ExtractProjectIdFromJson(string json)
    {
        try
        {
            using var doc = JsonDocument.Parse(json);
            if (doc.RootElement.TryGetProperty("project_id", out var projectIdElem))
            {
                return projectIdElem.GetString()?.Trim() ?? string.Empty;
            }
        }
        catch (JsonException)
        {
            // Ignore parse errors; caller falls back to configured ProjectId.
        }

        return string.Empty;
    }
}
