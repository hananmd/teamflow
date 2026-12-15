FROM mcr.microsoft.com/dotnet/sdk:10.0 AS build
WORKDIR /src

COPY TeamFlow.sln ./
COPY TeamFlow.Api/TeamFlow.Api.csproj TeamFlow.Api/
COPY TeamFlow.Tests/TeamFlow.Tests.csproj TeamFlow.Tests/
RUN dotnet restore TeamFlow.Api/TeamFlow.Api.csproj

COPY TeamFlow.Api/ TeamFlow.Api/
RUN dotnet publish TeamFlow.Api/TeamFlow.Api.csproj -c Release -o /app/publish --no-restore

FROM mcr.microsoft.com/dotnet/aspnet:10.0 AS runtime
WORKDIR /app
ENV ASPNETCORE_URLS=http://+:8080
EXPOSE 8080

COPY --from=build /app/publish .
ENTRYPOINT ["dotnet", "TeamFlow.Api.dll"]
