namespace OvertimeRequest.DataAccess.Common;

/// <summary>
/// Character limits for validation across the application.
/// THIS IS THE SINGLE SOURCE OF TRUTH.
///
/// A TypeScript version is auto-generated from this file.
/// Run: npm run generate:limits (from frontend directory)
///
/// When updating limits:
/// 1. Update the constant value here
/// 2. Run the generator script
/// 3. Create an EF migration if database column needs updating
/// </summary>
public static class CharacterLimits
{
    #region Task Fields

    /// <summary>Maximum length for task name</summary>
    public const int TaskName = 2000;

    /// <summary>Maximum length for task description</summary>
    public const int TaskDescription = 10000;

    #endregion

    #region TimeEntry Fields

    /// <summary>Maximum length for time entry notes</summary>
    public const int Notes = 10000;

    #endregion

    #region Project Fields

    /// <summary>Maximum length for project ID (external reference)</summary>
    public const int ProjectId = 250;

    /// <summary>Maximum length for project name</summary>
    public const int ProjectName = 2000;

    /// <summary>Maximum length for project code</summary>
    public const int ProjectCode = 100;

    /// <summary>Maximum length for project description</summary>
    public const int ProjectDescription = 2000;

    /// <summary>Maximum length for project type</summary>
    public const int ProjectType = 10;

    /// <summary>Maximum length for project location</summary>
    public const int Location = 200;

    #endregion

    #region User Fields

    /// <summary>Maximum length for user principal name (email)</summary>
    public const int Upn = 256;

    /// <summary>Maximum length for display name</summary>
    public const int DisplayName = 256;

    /// <summary>Maximum length for Entra (Azure AD) object ID</summary>
    public const int EntraObjectId = 100;

    #endregion

    #region OvertimeRequest Fields

    /// <summary>Maximum length for user's reason/justification</summary>
    public const int UserReason = 2000;

    /// <summary>Maximum length for PM's approval/rejection reason</summary>
    public const int PMReason = 2000;

    /// <summary>Maximum length for GM's approval/rejection reason</summary>
    public const int GMReason = 2000;

    #endregion
}
