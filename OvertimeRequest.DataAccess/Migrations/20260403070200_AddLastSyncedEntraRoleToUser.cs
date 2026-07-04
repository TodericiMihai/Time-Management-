using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OvertimeRequest.DataAccess.Migrations
{
    /// <inheritdoc />
    public partial class AddLastSyncedEntraRoleToUser : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.AddColumn<string>(
                name: "LastSyncedEntraRole",
                table: "Users",
                type: "character varying(20)",
                maxLength: 20,
                nullable: true);

            // Seed existing users: assume current Role was set from Entra
            migrationBuilder.Sql("""UPDATE "Users" SET "LastSyncedEntraRole" = "Role" """);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "LastSyncedEntraRole",
                table: "Users");
        }
    }
}
