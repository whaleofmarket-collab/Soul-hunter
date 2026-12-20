using UnrealBuildTool;

public class EmberTarget : TargetRules
{
    public EmberTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Game;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("Ember");
    }
}
