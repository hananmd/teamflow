using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Data;
using TeamFlow.Api.Services;

namespace TeamFlow.Tests;

public class UserProvisioningServiceTests
{
    private static AppDbContext CreateDbContext()
    {
        var options = new DbContextOptionsBuilder<AppDbContext>()
            .UseInMemoryDatabase(Guid.NewGuid().ToString())
            .Options;

        return new AppDbContext(options);
    }

    [Fact]
    public async Task ProvisionUserAsync_FirstCall_CreatesUserAndIsIdempotentOnRepeat()
    {
        await using var db = CreateDbContext();
        var service = new UserProvisioningService(db);

        var first = await service.ProvisionUserAsync("uid-1", "Alice@Example.com", "Alice Smith");
        var second = await service.ProvisionUserAsync("uid-1", "alice@example.com", "Alice Smith");

        Assert.True(first.Created);
        Assert.False(second.Created);
        Assert.Equal(first.User.Id, second.User.Id);
        Assert.Equal("alice@example.com", second.User.Email);
        Assert.Equal("Alice Smith", second.User.Name);
        Assert.Equal(1, await db.Users.CountAsync());
    }

    [Fact]
    public async Task ProvisionUserAsync_WhenDisplayNameMissing_UsesEmailPrefixAndUpdatesLater()
    {
        await using var db = CreateDbContext();
        var service = new UserProvisioningService(db);

        var initial = await service.ProvisionUserAsync("uid-2", "bob.jones@example.com", null);
        Assert.True(initial.Created);
        Assert.Equal("bob.jones", initial.User.Name);

        var updated = await service.ProvisionUserAsync("uid-2", "bob.jones@example.com", "Bob Jones");
        Assert.False(updated.Created);
        Assert.Equal("Bob Jones", updated.User.Name);
    }
}
