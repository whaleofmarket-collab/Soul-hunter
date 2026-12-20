#include "GroveMode.h"
#if WITH_DEV_AUTOMATION_TESTS
#include "Kismet/GameplayStatics.h"
#include "Misc/AutomationTest.h"

IMPLEMENT_SIMPLE_AUTOMATION_TEST(FEmberSaveTest, "Ember.Progression.SaveRoundTrip",
    EAutomationTestFlags::EditorContext | EAutomationTestFlags::EngineFilter)

bool FEmberSaveTest::RunTest(const FString& Parameters)
{
    // Use memory so a test never touches the player's real save slot.
    auto* Data=NewObject<UEmberSoulSave>();
    EmberDuel::Ledger Original;
    Original.Harvest(false,18,8,0,0);
    Original.Buy(1);
    for (int Value:Original.Save()) Data->Values.Add(Value);
    TArray<uint8> Bytes;
    if (!TestTrue(TEXT("Serialize"),UGameplayStatics::SaveGameToMemory(Data,Bytes))) return false;
    const auto* Copy=Cast<UEmberSoulSave>(UGameplayStatics::LoadGameFromMemory(Bytes));
    if (!TestNotNull(TEXT("Load profile"),Copy)) return false;
    return TestTrue(TEXT("Ranks and balance survive serialization"),Copy->Values==Data->Values);
}
#endif
