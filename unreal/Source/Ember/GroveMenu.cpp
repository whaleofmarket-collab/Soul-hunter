#include "GroveMode.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Engine/Canvas.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "Kismet/GameplayStatics.h"

namespace
{
    const FString OptionsSlot(TEXT("EmberPreferences01"));
}

void AGroveWalker::LoadOptions()
{
    if (UGameplayStatics::DoesSaveGameExist(OptionsSlot,0))
    {
        const auto* Data=Cast<UEmberSoulSave>(UGameplayStatics::LoadGameFromSlot(OptionsSlot,0));
        EmberUI::Preferences::Record R{};
        OptionsLocked=true;
        if (Data && Data->Values.Num()==static_cast<int32>(R.size()))
        {
            for (int32 I=0;I<Data->Values.Num();++I) R[I]=Data->Values[I];
            OptionsLocked=!Settings.Load(R);
        }
    }
    ApplyDetail();
}

void AGroveWalker::ApplyDetail()
{
    auto* Mode=Cast<AGroveMode>(UGameplayStatics::GetGameMode(this));
    if (!Mode) return;
    for (auto& Group:Mode->DetailGroups)
        if (Group)
        {
            Group->SetCullDistances(0,Settings.CullDistance());
            Group->SetCastShadow(Settings.Detail!=0);
        }
}

bool AGroveWalker::HandleMenu(APlayerController* PC,float Dt)
{
    using EmberUI::Screen;
    const bool Title=Menu.Page==Screen::Title;
    const bool WasOpen=Menu.Open();
    if (PC->WasInputKeyJustPressed(EKeys::P))
        Menu.Pause(!Boss.Intro && !Quest.Talking && !Forge && GetCharacterMovement()->IsMovingOnGround());
    if (!Menu.Open()) return WasOpen;
    GetCharacterMovement()->StopMovementImmediately();
    if (Title)
    {
        TitleTime+=Dt;
        const double Drift=Settings.Still?0.:std::sin(TitleTime*.24);
        PC->SetControlRotation(FRotator(-8.,-12.+Drift*13.,0));
    }
    if (PC->WasInputKeyJustPressed(EKeys::O)) Menu.ToggleOptions();
    if (PC->WasInputKeyJustPressed(EKeys::Enter))
    {
        Menu.Confirm();
        if (Title && !Menu.Open()) PC->SetControlRotation(FRotator(-10,0,0));
        return true;
    }
    if (Menu.Options)
    {
        const FKey Keys[]={EKeys::One,EKeys::Two,EKeys::Three,EKeys::Four,EKeys::Five,EKeys::Six};
        for (int32 I=0;I<6;++I)
        {
            if (!PC->WasInputKeyJustPressed(Keys[I])) continue;
            Settings.Cycle(I+1);
            if (!I) ApplyDetail();
            if (OptionsLocked) continue;
            auto* Data=NewObject<UEmberSoulSave>();
            for (int Value:Settings.Save()) Data->Values.Add(Value);
            OptionsFailed=!UGameplayStatics::SaveGameToSlot(Data,OptionsSlot,0);
        }
    }
    return true;
}

void AGroveHUD::DrawMenu(const AGroveWalker& Player)
{
    const auto& P=Player.Settings;
    const bool Title=Player.Menu.Page==EmberUI::Screen::Title;
    const float S=P.Scale(Canvas->SizeX,Canvas->SizeY);
    const float X=Canvas->SizeX*.075f,Y=Canvas->SizeY*.5f-210*S;
    const FLinearColor Gold(1.f,.67f,.23f), Ivory(.95f,.95f,.87f);
    DrawRect(FLinearColor(0,0,0,.24f),0,0,Canvas->SizeX,Canvas->SizeY);
    DrawRect(FLinearColor(.008f,.019f,.027f,P.Contrast?1.f:.89f),X,Y,478*S,420*S);
    DrawRect(Gold,X,Y,3*S,420*S);
    auto Line=[&](const FString& Text,float Row,float Size,FLinearColor Ink){
        DrawText(Text,Ink,X+30*S,Y+Row*S,nullptr,Size*S);
    };
    Line(TEXT("E M B E R    /    0 1"),25,.95f,Gold);
    if (Player.Menu.Options)
    {
        Line(TEXT("Settings"),53,2.f,Ivory);
        const TCHAR* Detail[]={TEXT("Low"),TEXT("Medium"),TEXT("High")};
        const TCHAR* Speed[]={TEXT("Slow"),TEXT("Standard"),TEXT("Fast")};
        const TCHAR* Names[]={TEXT("Foliage detail"),TEXT("Mouse speed"),TEXT("Invert vertical look"),
            TEXT("Reduce camera motion"),TEXT("High contrast"),TEXT("Large interface")};
        const auto Record=P.Save();
        for (int I=0;I<6;++I)
        {
            const auto Value=I==0?Detail[P.Detail]:I==1?Speed[P.Look]:Record[I+1]?TEXT("On"):TEXT("Off");
            Line(FString::Printf(TEXT("[%d]   %s"),I+1,Names[I]),113+I*38,1.05f,Ivory);
            DrawText(Value,Gold,X+337*S,Y+(113+I*38)*S,nullptr,1.05f*S);
        }
        if (Player.OptionsFailed || Player.OptionsLocked)
            Line(TEXT("Settings unavailable on disk. Session only."),345,.95f,Gold);
        Line(TEXT("Enter   Back"),375,1.1f,Ivory);
        return;
    }
    Line(Title?TEXT("SOUL HUNTER"):TEXT("PAUSED"),66,2.4f,Ivory);
    Line(TEXT("The Last Ferry"),122,1.4f,Gold);
    Line(Title?TEXT("Follow the arches. Find the lost choir."):TEXT("Combat suspended."),167,1.f,Ivory);
    Line(Title?TEXT("Enter    Begin hunt"):TEXT("Enter    Resume"),228,1.25f,Gold);
    Line(TEXT("O          Settings"),268,1.1f,Ivory);
    Line(Player.Muted?TEXT("M         Unmute"):TEXT("M         Mute"),302,1.1f,Ivory);
    Line(TEXT("WASD move    Mouse look    P pause"),370,.95f,Ivory);
}
