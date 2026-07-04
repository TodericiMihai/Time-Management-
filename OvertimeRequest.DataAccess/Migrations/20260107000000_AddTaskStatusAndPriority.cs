using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OvertimeRequest.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class AddTaskStatusAndPriority : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // Add Status column (INT, NOT NULL, DEFAULT 0 = ToDo)
            migrationBuilder.AddColumn<int>(
                name: "Status",
                table: "Tasks",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Add Priority column (INT, NOT NULL, DEFAULT 0 = Low)
            migrationBuilder.AddColumn<int>(
                name: "Priority",
                table: "Tasks",
                type: "integer",
                nullable: false,
                defaultValue: 0);

            // Create indexes for filtering performance
            migrationBuilder.CreateIndex(
                name: "IX_Tasks_Status",
                table: "Tasks",
                column: "Status");

            migrationBuilder.CreateIndex(
                name: "IX_Tasks_Priority",
                table: "Tasks",
                column: "Priority");

            migrationBuilder.CreateIndex(
                name: "IX_Tasks_UserId_Status",
                table: "Tasks",
                columns: new[] { "UserId", "Status" });

            migrationBuilder.CreateIndex(
                name: "IX_Tasks_UserId_Priority",
                table: "Tasks",
                columns: new[] { "UserId", "Priority" });

            migrationBuilder.CreateIndex(
                name: "IX_Tasks_Status_Priority",
                table: "Tasks",
                columns: new[] { "Status", "Priority" });

            // Migrate existing tasks with sensible defaults based on current state
            // Archived tasks: Set to Completed status (2)
            migrationBuilder.Sql(@"
                UPDATE ""Tasks"" SET ""Status"" = 2 WHERE ""IsArchived"" = true;
            ");

            // Active tasks with any logged hours: Set to InProgress status (1)
            migrationBuilder.Sql(@"
                UPDATE ""Tasks"" SET ""Status"" = 1
                WHERE ""IsArchived"" = false
                AND ""ActualHours"" > 0;
            ");

            // Remaining active tasks (0 hours logged): Keep as ToDo (default 0)
            // Priority remains Low (default 0) for all existing tasks
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Drop indexes
            migrationBuilder.DropIndex(
                name: "IX_Tasks_Status",
                table: "Tasks");

            migrationBuilder.DropIndex(
                name: "IX_Tasks_Priority",
                table: "Tasks");

            migrationBuilder.DropIndex(
                name: "IX_Tasks_UserId_Status",
                table: "Tasks");

            migrationBuilder.DropIndex(
                name: "IX_Tasks_UserId_Priority",
                table: "Tasks");

            migrationBuilder.DropIndex(
                name: "IX_Tasks_Status_Priority",
                table: "Tasks");

            // Drop columns
            migrationBuilder.DropColumn(
                name: "Status",
                table: "Tasks");

            migrationBuilder.DropColumn(
                name: "Priority",
                table: "Tasks");
        }
    }
}
