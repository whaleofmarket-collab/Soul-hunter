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
    const float Scale=Player.Settings.Scale(Canvas->SizeX,Canvas->SizeY);
    const float Bottom=Canvas->SizeY-78*Scale;
    const FLinearColor Ink(.008f,.016f,.022f,Player.Settings.Contrast?1.f:.89f);
    const FLinearColor Gold(1.f,.72f,.24f);
    if (!Player.Forge)
    {
        const auto Skill=S.Blade<2 ? TEXT("") : S.Charged ? TEXT("Cleave armed") :
            S.Spent ? TEXT("Cleave spent") : TEXT("F  Soul Cleave");
        const float Left=(Canvas->SizeX-800*Scale)*.5f;
        DrawRect(Ink,Left,Bottom,800*Scale,68*Scale);
        DrawText(FString::Printf(TEXT("SOULS   %d       Tab   Forge       %s"),P.Souls,Skill),
            Gold,Left+16*Scale,Bottom+7*Scale,nullptr,Scale);
        DrawText(Player.Muted?TEXT("M  Unmute    P  Pause"):TEXT("M  Mute    P  Pause"),
            FLinearColor::White,Left+585*Scale,Bottom+7*Scale,nullptr,Scale);
        const auto Help=Player.Boss.Active || !S.Ended() ?
            TEXT("J  Light      K  Heavy      Q  Parry      E  Dodge      Space  Jump") :
            TEXT("WASD  Move      Shift  Sprint      T  Interact");
        DrawText(*SaveStatus?SaveStatus:Help,*SaveStatus?Gold:FLinearColor::White,
            Left+16*Scale,Bottom+35*Scale,nullptr,.94f*Scale);
        if (Player.GainTime>0)
            DrawText(FString::Printf(TEXT("+%d souls"),Player.LastGain),Gold,Left+16*Scale,131*Scale,nullptr,Scale);
        return false;
    }
    const float X=(Canvas->SizeX-760*Scale)*.5f,Y=(Canvas->SizeY-390*Scale)*.5f;
    DrawRect(Ink,X,Y,760*Scale,390*Scale);
    DrawRect(Gold,X,Y,4*Scale,390*Scale);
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
        const float Top=Y+(59+I*73)*Scale;
        DrawRect(FLinearColor(.028f,.055f,.064f),X+14*Scale,Top,730*Scale,67*Scale);
        for (int Rank=0;Rank<2;++Rank)
            DrawRect(P.Rank[I]>Rank?Gold:FLinearColor(.15f,.2f,.21f),
                X+(595+65*Rank)*Scale,Top+16*Scale,56*Scale,7*Scale);
        Line(FString::Printf(TEXT("[%d]  %s    %d/2    %s"),I+1,Names[I],P.Rank[I],*Offer),
            72+I*73,Cost && Cost<=P.Souls?Gold:FLinearColor::White);
        Line(Perks[I],96+I*73,FLinearColor::White);
    }
    Line(TEXT("Press 1, 2 or 3 to buy the next rank. Purchases are permanent."),300,FLinearColor::White);
    Line(SaveStatus,338,Gold);
    return true;
}
