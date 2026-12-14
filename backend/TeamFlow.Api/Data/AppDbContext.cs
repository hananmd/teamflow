using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Models;

namespace TeamFlow.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options)
        : base(options)
    {
    }

    public DbSet<User> Users => Set<User>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);

        modelBuilder.Entity<User>(entity =>
        {
            entity.ToTable("Users");
            entity.HasKey(u => u.Id);

            entity.Property(u => u.FirebaseUid)
                .IsRequired()
                .HasMaxLength(128);

            entity.Property(u => u.Name)
                .IsRequired()
                .HasMaxLength(120);

            entity.Property(u => u.Email)
                .IsRequired()
                .HasMaxLength(255);

            entity.Property(u => u.CreatedAt)
                .IsRequired();

            entity.HasIndex(u => u.FirebaseUid)
                .IsUnique()
                .HasDatabaseName("UX_Users_FirebaseUid");

            entity.HasIndex(u => u.Email)
                .IsUnique()
                .HasDatabaseName("UX_Users_Email");
        });
    }
}
