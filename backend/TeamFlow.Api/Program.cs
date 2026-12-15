using Microsoft.AspNetCore.Mvc;
using Microsoft.EntityFrameworkCore;
using TeamFlow.Api.Configuration;
using TeamFlow.Api.Data;
using TeamFlow.Api.DTOs;
using TeamFlow.Api.Middleware;
using TeamFlow.Api.Services;

var builder = WebApplication.CreateBuilder(args);

var renderPort = Environment.GetEnvironmentVariable("PORT");
if (!string.IsNullOrWhiteSpace(renderPort))
{
    builder.WebHost.UseUrls($"http://0.0.0.0:{renderPort}");
}

if (builder.Environment.IsDevelopment())
{
    builder.Configuration.AddJsonFile("appsettings.Local.json", optional: true, reloadOnChange: true);
}

builder.Services.Configure<CorsOptions>(
    builder.Configuration.GetSection(CorsOptions.SectionName));
builder.Services.Configure<FirebaseOptions>(
    builder.Configuration.GetSection(FirebaseOptions.SectionName));

var corsSection = builder.Configuration.GetSection(CorsOptions.SectionName);
var configuredArrayOrigins = corsSection.Get<CorsOptions>()?.AllowedOrigins ?? [];
var rawCsvOrigins = builder.Configuration[$"{CorsOptions.SectionName}:AllowedOrigins"];
var csvOrigins = string.IsNullOrWhiteSpace(rawCsvOrigins)
    ? []
    : rawCsvOrigins.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries);

var allowedOrigins = configuredArrayOrigins
    .Concat(csvOrigins)
    .Select(origin => origin.Trim().TrimEnd('/'))
    .Where(origin => !string.IsNullOrWhiteSpace(origin))
    .Distinct(StringComparer.OrdinalIgnoreCase)
    .ToArray();

builder.Services.AddCors(options =>
{
    options.AddPolicy("FrontendPolicy", policy =>
    {
        if (allowedOrigins.Length > 0)
        {
            policy.WithOrigins(allowedOrigins)
                .AllowAnyHeader()
                .AllowAnyMethod();
        }
    });
});

builder.Services.AddControllers()
    .ConfigureApiBehaviorOptions(options =>
    {
        options.InvalidModelStateResponseFactory = context =>
        {
            var errors = context.ModelState
                .Where(entry => entry.Value?.Errors.Count > 0)
                .ToDictionary(
                    entry => string.IsNullOrEmpty(entry.Key)
                        ? "request"
                        : char.ToLowerInvariant(entry.Key[0]) + entry.Key[1..],
                    entry => entry.Value!.Errors
                        .Select(e => string.IsNullOrWhiteSpace(e.ErrorMessage) ? "Invalid value." : e.ErrorMessage)
                        .ToArray());

            var payload = new ApiErrorResponse(
                new ApiErrorDetail(
                    "VALIDATION_ERROR",
                    "One or more validation errors occurred.",
                    errors));

            return new BadRequestObjectResult(payload);
        };
    });

builder.Services.AddOpenApi();

var connectionString = builder.Configuration.GetConnectionString("DefaultConnection");
if (!string.IsNullOrWhiteSpace(connectionString))
{
    builder.Services.AddDbContext<AppDbContext>(options =>
        options.UseMySQL(connectionString, mySqlOptions =>
        {
            mySqlOptions.EnableRetryOnFailure(
                maxRetryCount: 5,
                maxRetryDelay: TimeSpan.FromSeconds(10),
                errorNumbersToAdd: null);
            mySqlOptions.CommandTimeout(30);
        }));
}

builder.Services.AddHttpClient();
builder.Services.AddSingleton<IFirebaseTokenVerifier, FirebaseTokenVerifier>();
builder.Services.AddScoped<IFirestoreTaskAccessSyncService, FirestoreTaskAccessSyncService>();
builder.Services.AddScoped<IUserProvisioningService, UserProvisioningService>();
builder.Services.AddScoped<IProjectService, ProjectService>();
builder.Services.AddScoped<ITaskService, TaskService>();
builder.Services.AddScoped<IReportService, ReportService>();

var app = builder.Build();

app.Logger.LogInformation(
    "Configured CORS allowed origins ({Count}): {Origins}",
    allowedOrigins.Length,
    allowedOrigins.Length > 0 ? string.Join(", ", allowedOrigins) : "(none)");

if (app.Environment.IsDevelopment())
{
    app.MapOpenApi();
}

app.UseCors("FrontendPolicy");
app.UseMiddleware<GlobalExceptionMiddleware>();
app.UseMiddleware<FirebaseAuthMiddleware>();
app.UseAuthorization();
app.MapControllers();

if (!string.IsNullOrWhiteSpace(connectionString))
{
    using var scope = app.Services.CreateScope();
    var logger = scope.ServiceProvider.GetRequiredService<ILoggerFactory>().CreateLogger("DatabaseStartup");
    try
    {
        var dbContext = scope.ServiceProvider.GetRequiredService<AppDbContext>();
        var created = await dbContext.Database.EnsureCreatedAsync();
        logger.LogInformation(
            created
                ? "Database schema initialized successfully."
                : "Database connection verified; schema already exists.");
    }
    catch (Exception ex)
    {
        logger.LogError(ex, "Failed to verify or initialize database schema on startup.");
    }
}

app.Run();
