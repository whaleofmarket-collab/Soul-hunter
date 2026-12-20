using UnrealBuildTool;

public class EmberEditorTarget : TargetRules
{
    public EmberEditorTarget(TargetInfo Target) : base(Target)
    {
        Type = TargetType.Editor;
        DefaultBuildSettings = BuildSettingsVersion.V5;
        ExtraModuleNames.Add("Ember");
    }
}
