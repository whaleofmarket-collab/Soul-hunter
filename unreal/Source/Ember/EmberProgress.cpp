#include "GroveMode.h"
#include "Engine/Canvas.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "Kismet/GameplayStatics.h"

namespace
{
    const FString SoulSlot(TEXT("EmberHunter01"));
}

void AGroveWalker::LoadSouls()
{
    if (UGameplayStatics::DoesSaveGameExist(SoulSlot,0))
    {
        const auto* Data=Cast<UEmberSoulSave>(UGameplayStatics::LoadGameFromSlot(SoulSlot,0));
        EmberDuel::Ledger::Record Record{};
        if (!Data || Data->Values.Num()!=static_cast<int32>(Record.size()))
            ReadOnlySave=true;
        else
        {
            for (int32 I=0;I<Data->Values.Num();++I) Record[I]=Data->Values[I];
            ReadOnlySave=!Profile.Load(Record);
        }
    }
    Duel.Equip(Profile);
}

void AGroveWalker::SaveSouls()
{
    if (ReadOnlySave) return;
    auto* Data=Cast<UEmberSoulSave>(UGameplayStatics::CreateSaveGameObject(UEmberSoulSave::StaticClass()));
    if (Data)
        for (int Value:Profile.Save()) Data->Values.Add(Value);
    SaveFailed=!Data || !UGameplayStatics::SaveGameToSlot(Data,SoulSlot,0);
}

void AGroveWalker::SpendSouls(APlayerController* PC)
{
    const FKey Keys[]={EKeys::One,EKeys::Two,EKeys::Three};
    for (int32 I=0;I<3;++I)
    {
        if (!PC->WasInputKeyJustPressed(Keys[I])) continue;
        if (Profile.Buy(I))
        {
            Duel.Equip(Profile);
            SaveSouls();
        }
    }
    if (SaveFailed && PC->WasInputKeyJustPressed(EKeys::R)) SaveSouls();
}

bool AGroveHUD::DrawSouls(const AGroveWalker& Player)
{
    const auto& P=Player.Profile;
    const auto& S=Player.Duel;
    const auto SaveStatus=Player.ReadOnlySave ? TEXT("Unreadable save preserved | session only") :
        Player.SaveFailed ? TEXT("Save failed | Tab then R to retry") : TEXT("");
    const float Bottom=Canvas->SizeY-78.f;
    if (!Player.Forge)
    {
        const auto Skill=S.Blade<2 ? TEXT("") : S.Charged ? TEXT("Cleave armed") :
            S.Spent ? TEXT("Cleave spent") : TEXT("F  Soul Cleave");
        DrawText(FString::Printf(TEXT("Souls %d    Tab  Forge    %s"),P.Souls,Skill),
            FLinearColor::Yellow,30,Bottom,nullptr,1.15f);
        if (Player.GainTime>0)
            DrawText(FString::Printf(TEXT("+%d souls"),Player.LastGain),FLinearColor::Green,30,125,nullptr,1.4f);
        DrawText(SaveStatus,FLinearColor::Red,30,Bottom-26,nullptr,1.1f);
        return false;
    }
    const float Scale=FMath::Min(1.5f,FMath::Min(Canvas->SizeX/720.f,Canvas->SizeY/420.f));
    const float X=(Canvas->SizeX-660*Scale)*.5f,Y=(Canvas->SizeY-360*Scale)*.5f;
    DrawRect(FLinearColor(.01f,.018f,.025f,.97f),X,Y,660*Scale,360*Scale);
    auto Line=[&](const FString& Text,float Row,FLinearColor Ink){
        DrawText(Text,Ink,X+24*Scale,Y+Row*Scale,nullptr,Scale);
    };
    Line(FString::Printf(TEXT("SOUL FORGE     %d souls     |     Tab to return"),P.Souls),24,FLinearColor::Yellow);
    const TCHAR* Names[]={TEXT("Relic blade"),TEXT("Ash mantle"),TEXT("Wind boots")};
    const TCHAR* Perks[]={
        TEXT("+1 heavy damage   >   F arms +4 on the next heavy hit, once per fight"),
        TEXT("+1 max health   >   First parry while wounded restores 1 health per fight"),
        TEXT("Dodge costs 16 stamina   >   Five extra dodge protection ticks")
    };
    for (int32 I=0;I<3;++I)
    {
        const int Cost=P.Price(I);
        const FString Offer=Cost?FString::Printf(TEXT("%d souls"),Cost):FString(TEXT("Mastered"));
        Line(FString::Printf(TEXT("[%d]  %s    %d/2    %s"),I+1,Names[I],P.Rank[I],*Offer),
            72+I*73,Cost && Cost<=P.Souls?FLinearColor::Green:FLinearColor::Yellow);
        Line(Perks[I],96+I*73,FLinearColor::White);
    }
    Line(TEXT("Press 1, 2 or 3 to buy the next rank. Purchases are permanent."),300,FLinearColor::White);
    Line(SaveStatus,328,FLinearColor::Red);
    return true;
}
