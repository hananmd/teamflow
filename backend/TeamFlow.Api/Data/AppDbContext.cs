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
    public DbSet<TaskItem> Tasks => Set<TaskItem>();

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

        modelBuilder.Entity<TaskItem>(entity =>
        {
            entity.ToTable("Tasks");
            entity.HasKey(t => t.Id);

            entity.Property(t => t.Title)
                .IsRequired()
                .HasMaxLength(200);

            entity.Property(t => t.Description)
                .HasMaxLength(2000);

            entity.Property(t => t.Status)
                .IsRequired()
                .HasMaxLength(30);

            entity.Property(t => t.Priority)
                .IsRequired()
                .HasMaxLength(20);

            entity.Property(t => t.DueDate)
                .HasColumnType("date");

            entity.Property(t => t.CreatedAt)
                .IsRequired();

            entity.Property(t => t.UpdatedAt)
                .IsRequired();

            entity.HasOne(t => t.Project)
                .WithMany()
                .HasForeignKey(t => t.ProjectId)
                .OnDelete(DeleteBehavior.Cascade);

            entity.HasOne(t => t.Assignee)
                .WithMany()
                .HasForeignKey(t => t.AssigneeId)
                .OnDelete(DeleteBehavior.SetNull);

            entity.HasIndex(t => new { t.ProjectId, t.Priority, t.Status })
                .HasDatabaseName("IX_Tasks_ProjectId_Priority_Status");

            entity.HasIndex(t => new { t.AssigneeId, t.Status, t.DueDate })
                .HasDatabaseName("IX_Tasks_AssigneeId_Status_DueDate");
        });
    }
}
