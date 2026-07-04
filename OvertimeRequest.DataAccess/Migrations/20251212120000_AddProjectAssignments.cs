using System;
using Microsoft.EntityFrameworkCore.Migrations;
using Npgsql.EntityFrameworkCore.PostgreSQL.Metadata;

#nullable disable

namespace OvertimeRequest.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class AddProjectAssignments : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "ProjectAssignments",
                columns: table => new
                {
                    Id = table.Column<int>(type: "integer", nullable: false)
                        .Annotation("Npgsql:ValueGenerationStrategy", NpgsqlValueGenerationStrategy.IdentityByDefaultColumn),
                    ProjectCode = table.Column<string>(type: "character varying(100)", maxLength: 100, nullable: false),
                    UserId = table.Column<int>(type: "integer", nullable: false),
                    AssignedByUserId = table.Column<int>(type: "integer", nullable: false),
                    AssignedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: false),
                    RemovedAt = table.Column<DateTime>(type: "timestamp with time zone", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_ProjectAssignments", x => x.Id);
                    table.ForeignKey(
                        name: "FK_ProjectAssignments_Projects_ProjectCode",
                        column: x => x.ProjectCode,
                        principalTable: "Projects",
                        principalColumn: "ProjectCode",
                        onDelete: ReferentialAction.Restrict);
                    table.ForeignKey(
                        name: "FK_ProjectAssignments_Users_UserId",
                        column: x => x.UserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Cascade);
                    table.ForeignKey(
                        name: "FK_ProjectAssignments_Users_AssignedByUserId",
                        column: x => x.AssignedByUserId,
                        principalTable: "Users",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.Restrict);
                });

            // Index for querying by user
            migrationBuilder.CreateIndex(
                name: "IX_ProjectAssignments_UserId",
                table: "ProjectAssignments",
                column: "UserId");

            // Index for querying by project
            migrationBuilder.CreateIndex(
                name: "IX_ProjectAssignments_ProjectCode",
                table: "ProjectAssignments",
                column: "ProjectCode");

            // Unique index on active assignments (ProjectCode + UserId where RemovedAt is null)
            migrationBuilder.CreateIndex(
                name: "IX_ProjectAssignments_ProjectCode_UserId",
                table: "ProjectAssignments",
                columns: new[] { "ProjectCode", "UserId" },
                unique: true,
                filter: "\"RemovedAt\" IS NULL");

            // Migrate existing ReportingLine data to ProjectAssignments
            // Create assignments for all users who are reporters in ReportingLines
            migrationBuilder.Sql(@"
                INSERT INTO ""ProjectAssignments"" (""ProjectCode"", ""UserId"", ""AssignedByUserId"", ""AssignedAt"")
                SELECT DISTINCT
                    rl.""ProjectId"" as ""ProjectCode"",
                    rl.""ReporterId"" as ""UserId"",
                    rl.""ManagerId"" as ""AssignedByUserId"",
                    NOW() as ""AssignedAt""
                FROM ""ReportingLines"" rl
                INNER JOIN ""Projects"" p ON p.""ProjectCode"" = rl.""ProjectId""
                WHERE NOT EXISTS (
                    SELECT 1 FROM ""ProjectAssignments"" pa
                    WHERE pa.""ProjectCode"" = rl.""ProjectId""
                    AND pa.""UserId"" = rl.""ReporterId""
                    AND pa.""RemovedAt"" IS NULL
                );
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropTable(
                name: "ProjectAssignments");
        }
    }
}
