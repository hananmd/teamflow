using TeamFlow.Api.Models;

namespace TeamFlow.Api.Services;

public record ProvisionUserResult(User User, bool Created);

public interface IUserProvisioningService
{
    Task<ProvisionUserResult> ProvisionUserAsync(
        string firebaseUid,
        string email,
        string? displayName,
        CancellationToken cancellationToken = default);
}
