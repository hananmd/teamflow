using System.Net;
using System.Net.Http.Headers;
using System.Text;
using System.Text.Json;
using Microsoft.Extensions.Options;
using TeamFlow.Api.Configuration;

namespace TeamFlow.Api.Services;

public class FirestoreTaskAccessSyncService : IFirestoreTaskAccessSyncService
{
    private const string DatastoreScope = "https://www.googleapis.com/auth/datastore";

    private readonly IHttpClientFactory _httpClientFactory;
    private readonly FirebaseOptions _options;
    private readonly IHostEnvironment _environment;
    private readonly ILogger<FirestoreTaskAccessSyncService> _logger;

    public FirestoreTaskAccessSyncService(
        IHttpClientFactory httpClientFactory,
        IOptions<FirebaseOptions> options,
        IHostEnvironment environment,
        ILogger<FirestoreTaskAccessSyncService> logger)
    {
        _httpClientFactory = httpClientFactory;
        _options = options.Value;
        _environment = environment;
        _logger = logger;
    }

    public async Task SyncTaskMembersAsync(
        int taskId,
        int projectId,
        IReadOnlyCollection<string> memberFirebaseUids,
        CancellationToken cancellationToken = default)
    {
        var context = await FirebaseCredentialHelper.TryResolveScopedAccessTokenAsync(
            _options,
            _environment,
            _logger,
            DatastoreScope,
            cancellationToken);
        if (context is null)
        {
            return;
        }

        var (resolvedProjectId, accessToken) = context.Value;
        var url =
            $"https://firestore.googleapis.com/v1/projects/{Uri.EscapeDataString(resolvedProjectId)}/databases/(default)/documents/tasks/{taskId}";

        var distinctUids = memberFirebaseUids
            .Where(uid => !string.IsNullOrWhiteSpace(uid))
            .Distinct(StringComparer.Ordinal)
            .Select(uid => new Dictionary<string, string> { ["stringValue"] = uid })
            .ToArray();

        var payload = new
        {
            fields = new
            {
                projectId = new { integerValue = projectId.ToString() },
                memberUids = new
                {
                    arrayValue = new
                    {
                        values = distinctUids
                    }
                }
            }
        };

        try
        {
            using var client = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Patch, url)
            {
                Content = new StringContent(JsonSerializer.Serialize(payload), Encoding.UTF8, "application/json")
            };
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

            using var response = await client.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode)
            {
                var body = await response.Content.ReadAsStringAsync(cancellationToken);
                _logger.LogWarning(
                    "Failed to sync Firestore access for task {TaskId}. Status {StatusCode}: {Body}",
                    taskId,
                    (int)response.StatusCode,
                    body);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Error syncing Firestore access for task {TaskId}.", taskId);
        }
    }

    public async Task DeleteTaskDocumentAsync(
        int taskId,
        CancellationToken cancellationToken = default)
    {
        var context = await FirebaseCredentialHelper.TryResolveScopedAccessTokenAsync(
            _options,
            _environment,
            _logger,
            DatastoreScope,
            cancellationToken);
        if (context is null)
        {
            return;
        }

        var (resolvedProjectId, accessToken) = context.Value;
        var url =
            $"https://firestore.googleapis.com/v1/projects/{Uri.EscapeDataString(resolvedProjectId)}/databases/(default)/documents/tasks/{taskId}";

        try
        {
            using var client = _httpClientFactory.CreateClient();
            using var request = new HttpRequestMessage(HttpMethod.Delete, url);
            request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", accessToken);

            using var response = await client.SendAsync(request, cancellationToken);
            if (!response.IsSuccessStatusCode && response.StatusCode != HttpStatusCode.NotFound)
            {
                var body = await response.Content.ReadAsStringAsync(cancellationToken);
                _logger.LogWarning(
                    "Failed to delete Firestore access document for task {TaskId}. Status {StatusCode}: {Body}",
                    taskId,
                    (int)response.StatusCode,
                    body);
            }
        }
        catch (Exception ex)
        {
            _logger.LogWarning(ex, "Error deleting Firestore access document for task {TaskId}.", taskId);
        }
    }
}
