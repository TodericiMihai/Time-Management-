using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace OvertimeRequest.DataAccess.Migrations
{
    /// <summary>
    /// Removes the hardcoded dev/test users that were created by DbSeeder.
    /// These users have fake @company.com emails and dev-X EntraObjectIds.
    /// </summary>
    public partial class RemoveDevUsers : Migration
    {
        private static readonly string[] DevUserUpns = new[]
        {
            "john.doe@company.com",
            "jane.smith@company.com",
            "bob.manager@company.com",
            "alice.admin@company.com",
            "sarah.developer@company.com",
            "mike.engineer@company.com"
        };

        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            // First, delete related data to avoid FK constraint violations
            // Delete time entries for dev users
            migrationBuilder.Sql(@"
                DELETE FROM ""TimeEntries""
                WHERE ""UserId"" IN (
                    SELECT ""Id"" FROM ""Users""
                    WHERE ""UPN"" IN ('john.doe@company.com', 'jane.smith@company.com', 'bob.manager@company.com',
                                     'alice.admin@company.com', 'sarah.developer@company.com', 'mike.engineer@company.com')
                );
            ");

            // Delete tasks for dev users
            migrationBuilder.Sql(@"
                DELETE FROM ""Tasks""
                WHERE ""UserId"" IN (
                    SELECT ""Id"" FROM ""Users""
                    WHERE ""UPN"" IN ('john.doe@company.com', 'jane.smith@company.com', 'bob.manager@company.com',
                                     'alice.admin@company.com', 'sarah.developer@company.com', 'mike.engineer@company.com')
                );
            ");

            // Delete overtime request history for dev users
            migrationBuilder.Sql(@"
                DELETE FROM ""OvertimeRequestHistory""
                WHERE ""ActorUserId"" IN (
                    SELECT ""Id"" FROM ""Users""
                    WHERE ""UPN"" IN ('john.doe@company.com', 'jane.smith@company.com', 'bob.manager@company.com',
                                     'alice.admin@company.com', 'sarah.developer@company.com', 'mike.engineer@company.com')
                );
            ");

            // Delete overtime requests created by dev users
            migrationBuilder.Sql(@"
                DELETE FROM ""OvertimeRequests""
                WHERE ""RequesterId"" IN (
                    SELECT ""Id"" FROM ""Users""
                    WHERE ""UPN"" IN ('john.doe@company.com', 'jane.smith@company.com', 'bob.manager@company.com',
                                     'alice.admin@company.com', 'sarah.developer@company.com', 'mike.engineer@company.com')
                );
            ");

            // Delete reporting lines involving dev users
            migrationBuilder.Sql(@"
                DELETE FROM ""ReportingLines""
                WHERE ""ReporterId"" IN (
                    SELECT ""Id"" FROM ""Users""
                    WHERE ""UPN"" IN ('john.doe@company.com', 'jane.smith@company.com', 'bob.manager@company.com',
                                     'alice.admin@company.com', 'sarah.developer@company.com', 'mike.engineer@company.com')
                )
                OR ""ManagerId"" IN (
                    SELECT ""Id"" FROM ""Users""
                    WHERE ""UPN"" IN ('john.doe@company.com', 'jane.smith@company.com', 'bob.manager@company.com',
                                     'alice.admin@company.com', 'sarah.developer@company.com', 'mike.engineer@company.com')
                );
            ");

            // Finally, delete the dev users themselves
            migrationBuilder.Sql(@"
                DELETE FROM ""Users""
                WHERE ""UPN"" IN ('john.doe@company.com', 'jane.smith@company.com', 'bob.manager@company.com',
                                 'alice.admin@company.com', 'sarah.developer@company.com', 'mike.engineer@company.com');
            ");
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            // Re-insert the dev users (without related data - that would need DbSeeder)
            migrationBuilder.Sql(@"
                INSERT INTO ""Users"" (""EntraObjectId"", ""UPN"", ""DisplayName"", ""Role"", ""IsActive"")
                VALUES
                    ('dev-1', 'john.doe@company.com', 'John Doe', 'User', true),
                    ('dev-2', 'jane.smith@company.com', 'Jane Smith', 'PM', true),
                    ('dev-3', 'bob.manager@company.com', 'Bob Manager', 'GM', true),
                    ('dev-4', 'alice.admin@company.com', 'Alice Admin', 'Admin', true),
                    ('dev-5', 'sarah.developer@company.com', 'Sarah Developer', 'User', true),
                    ('dev-6', 'mike.engineer@company.com', 'Mike Engineer', 'User', true);
            ");
        }
    }
}
