using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Data;
using TeamFlow.Api.Models;

namespace TeamFlow.Api.Services;

public class UserProvisioningService : IUserProvisioningService
{
    private readonly AppDbContext _dbContext;

    public UserProvisioningService(AppDbContext dbContext)
    {
        _dbContext = dbContext;
    }

    public async Task<ProvisionUserResult> ProvisionUserAsync(
        string firebaseUid,
        string email,
        string? displayName,
        CancellationToken cancellationToken = default)
    {
        var normalizedEmail = email.Trim().ToLowerInvariant();
        var fallbackName = DeriveNameFromEmail(normalizedEmail);
        var trimmedDisplayName = string.IsNullOrWhiteSpace(displayName)
            ? null
            : displayName.Trim();

        var existing = await _dbContext.Users
            .FirstOrDefaultAsync(u => u.FirebaseUid == firebaseUid, cancellationToken);

        if (existing is not null)
        {
            if (trimmedDisplayName is not null &&
                (string.IsNullOrWhiteSpace(existing.Name) ||
                 string.Equals(existing.Name, fallbackName, StringComparison.OrdinalIgnoreCase)))
            {
                existing.Name = Truncate(trimmedDisplayName, 120);
                await _dbContext.SaveChangesAsync(cancellationToken);
            }

            return new ProvisionUserResult(existing, false);
        }

        var user = new User
        {
            FirebaseUid = firebaseUid,
            Email = normalizedEmail,
            Name = Truncate(trimmedDisplayName ?? fallbackName, 120),
            CreatedAt = DateTime.UtcNow
        };

        _dbContext.Users.Add(user);

        try
        {
            await _dbContext.SaveChangesAsync(cancellationToken);
            return new ProvisionUserResult(user, true);
        }
        catch (DbUpdateException)
        {
            // Another concurrent request provisioned the same FirebaseUid first.
            _dbContext.Entry(user).State = EntityState.Detached;

            var concurrentUser = await _dbContext.Users
                .FirstOrDefaultAsync(u => u.FirebaseUid == firebaseUid, cancellationToken);

            if (concurrentUser is not null)
            {
                return new ProvisionUserResult(concurrentUser, false);
            }

            throw;
        }
    }

    private static string DeriveNameFromEmail(string email)
    {
        var atIndex = email.IndexOf('@');
        if (atIndex > 0)
        {
            return email[..atIndex];
        }

        return string.IsNullOrWhiteSpace(email) ? "User" : email;
    }

    private static string Truncate(string value, int maxLength)
        => value.Length <= maxLength ? value : value[..maxLength];
}
