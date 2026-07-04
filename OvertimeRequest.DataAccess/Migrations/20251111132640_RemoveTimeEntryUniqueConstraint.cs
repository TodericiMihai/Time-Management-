using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OvertimeRequest.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class RemoveTimeEntryUniqueConstraint : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_TimeEntries_TaskId_Date",
                table: "TimeEntries");

            migrationBuilder.CreateIndex(
                name: "IX_TimeEntries_TaskId_Date",
                table: "TimeEntries",
                columns: new[] { "TaskId", "Date" });
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropIndex(
                name: "IX_TimeEntries_TaskId_Date",
                table: "TimeEntries");

            migrationBuilder.CreateIndex(
                name: "IX_TimeEntries_TaskId_Date",
                table: "TimeEntries",
                columns: new[] { "TaskId", "Date" },
                unique: true);
        }
    }
}
