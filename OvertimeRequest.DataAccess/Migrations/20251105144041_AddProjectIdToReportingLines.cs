using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OvertimeRequest.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class AddProjectIdToReportingLines : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_ReportingLines_Manager",
                table: "ReportingLines");

            migrationBuilder.DropIndex(
                name: "IX_ReportingLines_Reporter_Role",
                table: "ReportingLines");

            migrationBuilder.AddColumn<string>(
                name: "ProjectId",
                table: "ReportingLines",
                type: "character varying(50)",
                maxLength: 50,
                nullable: false,
                defaultValue: "");

            migrationBuilder.CreateIndex(
                name: "IX_ReportingLines_ManagerId_ProjectId",
                table: "ReportingLines",
                columns: new[] { "ManagerId", "ProjectId" });

            migrationBuilder.CreateIndex(
                name: "IX_ReportingLines_ReporterId_ProjectId",
                table: "ReportingLines",
                columns: new[] { "ReporterId", "ProjectId" });

            migrationBuilder.CreateIndex(
                name: "IX_ReportingLines_ReporterId_ProjectId_ManagerRole",
                table: "ReportingLines",
                columns: new[] { "ReporterId", "ProjectId", "ManagerRole" },
                unique: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_ReportingLines_ManagerId_ProjectId",
                table: "ReportingLines");

            migrationBuilder.DropIndex(
                name: "IX_ReportingLines_ReporterId_ProjectId",
                table: "ReportingLines");

            migrationBuilder.DropIndex(
                name: "IX_ReportingLines_ReporterId_ProjectId_ManagerRole",
                table: "ReportingLines");

            migrationBuilder.DropColumn(
                name: "ProjectId",
                table: "ReportingLines");

            migrationBuilder.CreateIndex(
                name: "IX_ReportingLines_Manager",
                table: "ReportingLines",
                columns: new[] { "ManagerId", "ManagerRole" });

            migrationBuilder.CreateIndex(
                name: "IX_ReportingLines_Reporter_Role",
                table: "ReportingLines",
                columns: new[] { "ReporterId", "ManagerRole" },
                unique: true);
        }
    }
}
