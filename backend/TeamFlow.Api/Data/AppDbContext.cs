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
    public DbSet<Project> Projects => Set<Project>();
    public DbSet<ProjectMember> ProjectMembers => Set<ProjectMember>();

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

        modelBuilder.Entity<Project>(entity =>
        {
            entity.ToTable("Projects");
            entity.HasKey(p => p.Id);

            entity.Property(p => p.Name)
                .IsRequired()
                .HasMaxLength(150);

            entity.Property(p => p.Description)
                .HasMaxLength(1000);

            entity.Property(p => p.CreatedAt)
                .IsRequired();

            entity.HasOne(p => p.Owner)
                .WithMany()
                .HasForeignKey(p => p.OwnerId)
                .OnDelete(DeleteBehavior.Restrict);

            entity.HasIndex(p => p.OwnerId)
                .HasDatabaseName("IX_Projects_OwnerId");
        });

        modelBuilder.Entity<ProjectMember>(entity =>
        {
            entity.ToTable("ProjectMembers");
            entity.HasKey(pm => pm.Id);

            entity.Property(pm => pm.Role)
                .IsRequired()
                .HasMaxLength(20);

            entity.Property(pm => pm.JoinedAt)
                .IsRequired();

            entity.HasIndex(pm => new { pm.ProjectId, pm.UserId })
                .IsUnique()
                .HasDatabaseName("UX_ProjectMembers_ProjectId_UserId");

            entity.HasOne(pm => pm.Project)
                .WithMany(p => p.Members)
                .HasForeignKey(pm => pm.ProjectId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(pm => pm.User)
                .WithMany()
                .HasForeignKey(pm => pm.UserId)
                .OnDelete(DeleteBehavior.Cascade);
        });
    }
}
