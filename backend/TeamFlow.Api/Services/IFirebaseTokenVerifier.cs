namespace TeamFlow.Api.Services;

public record VerifiedFirebaseUser(string Uid, string Email, string? Name);

public interface IFirebaseTokenVerifier
{
    Task<VerifiedFirebaseUser> VerifyIdTokenAsync(string idToken, CancellationToken cancellationToken = default);
}
