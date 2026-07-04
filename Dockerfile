# Build stage
FROM mcr.microsoft.com/dotnet/sdk:8.0 AS build
WORKDIR /src

# Copy project files
COPY ["OvertimeRequest.Api/OvertimeRequest.Api.csproj", "OvertimeRequest.Api/"]
COPY ["OvertimeRequest.DataAccess/OvertimeRequest.DataAccess.csproj", "OvertimeRequest.DataAccess/"]

# Restore dependencies
RUN dotnet restore "OvertimeRequest.Api/OvertimeRequest.Api.csproj"

# Copy all source files
COPY . .

# Build the application
WORKDIR "/src/OvertimeRequest.Api"
RUN dotnet build "OvertimeRequest.Api.csproj" -c Release -o /app/build

# Publish stage
FROM build AS publish
RUN dotnet publish "OvertimeRequest.Api.csproj" -c Release -o /app/publish /p:UseAppHost=false

# Runtime stage
FROM mcr.microsoft.com/dotnet/aspnet:8.0 AS final
WORKDIR /app
EXPOSE 8080

COPY --from=publish /app/publish .

ENTRYPOINT ["dotnet", "OvertimeRequest.Api.dll"]
