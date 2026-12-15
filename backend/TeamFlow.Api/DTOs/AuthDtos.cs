using System.ComponentModel.DataAnnotations;

namespace TeamFlow.Api.DTOs;

public record SyncUserRequest(
    [MaxLength(120)] string? Name = null);

public record UserProfileResponse(
    int Id,
    string FirebaseUid,
    string Name,
    string Email,
    DateTime CreatedAt);
