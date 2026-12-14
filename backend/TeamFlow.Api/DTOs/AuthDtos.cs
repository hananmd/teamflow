using System.ComponentModel.DataAnnotations;

namespace TeamFlow.Api.DTOs;

public record SyncUserRequest(
    [property: MaxLength(120)] string? Name = null);

public record UserProfileResponse(
    int Id,
    string FirebaseUid,
    string Name,
    string Email,
    DateTime CreatedAt);
