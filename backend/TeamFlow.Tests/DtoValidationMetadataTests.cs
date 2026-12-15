using Microsoft.AspNetCore.Http;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.Abstractions;
using Microsoft.AspNetCore.Mvc.ModelBinding.Validation;
using Microsoft.AspNetCore.Routing;
using Microsoft.Extensions.DependencyInjection;
using TeamFlow.Api.DTOs;

namespace TeamFlow.Tests;

public class DtoValidationMetadataTests
{
    private static ActionContext ValidateModel(object model)
    {
        var services = new ServiceCollection();
        services.AddLogging();
        services.AddControllers();

        using var provider = services.BuildServiceProvider();
        var validator = provider.GetRequiredService<IObjectModelValidator>();
        var actionContext = new ActionContext(
            new DefaultHttpContext(),
            new RouteData(),
            new ActionDescriptor());

        validator.Validate(
            actionContext,
            validationState: null,
            prefix: string.Empty,
            model: model);

        return actionContext;
    }

    [Fact]
    public void RequestRecords_ValidateCleanly_WithoutRecordPropertyMetadataExceptions()
    {
        Assert.True(ValidateModel(new SyncUserRequest("Alice")).ModelState.IsValid);
        Assert.True(ValidateModel(new CreateProjectRequest("TeamFlow", "Board")).ModelState.IsValid);
        Assert.True(ValidateModel(new AddProjectMemberRequest("alice@example.com")).ModelState.IsValid);
        Assert.True(ValidateModel(new CreateTaskRequest("Ship fix")).ModelState.IsValid);
        Assert.True(ValidateModel(new UpdateTaskRequest("Ship fix", null, "To Do", "High", null, null)).ModelState.IsValid);
    }

    [Fact]
    public void RequestRecords_ReportExpectedValidationErrors_WhenInvalid()
    {
        var tooLongName = new string('a', 121);
        var syncContext = ValidateModel(new SyncUserRequest(tooLongName));
        Assert.False(syncContext.ModelState.IsValid);
        Assert.True(syncContext.ModelState.ContainsKey("Name"));

        var projectContext = ValidateModel(new CreateProjectRequest(""));
        Assert.False(projectContext.ModelState.IsValid);
        Assert.True(projectContext.ModelState.ContainsKey("Name"));

        var memberContext = ValidateModel(new AddProjectMemberRequest("not-an-email"));
        Assert.False(memberContext.ModelState.IsValid);
        Assert.True(memberContext.ModelState.ContainsKey("Email"));

        var taskContext = ValidateModel(new CreateTaskRequest(""));
        Assert.False(taskContext.ModelState.IsValid);
        Assert.True(taskContext.ModelState.ContainsKey("Title"));
    }
}
