#include "GroveMode.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Canvas.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"

using namespace EmberDuel;

bool AGroveWalker::HandleQuest(APlayerController* PC)
{
    if (Boss.Active || !Duel.Life || !Duel.Ended()) return false;
    if (Quest.Talking)
    {
        if (PC->WasInputKeyJustPressed(EKeys::One)) Quest.Answer(Vow::Release);
        else if (PC->WasInputKeyJustPressed(EKeys::Two)) Quest.Answer(Vow::Bind);
        else if (PC->WasInputKeyJustPressed(EKeys::T)) Quest.Answer(Vow::None);
        DrawRelics();
        return true;
    }
    const FVector P=GetActorLocation();
    if (GetCharacterMovement()->IsMovingOnGround() && PC->WasInputKeyJustPressed(EKeys::T)
        && Quest.Interact(Duel,P.X,P.Y))
    {
        GetCharacterMovement()->StopMovementImmediately();
        DrawRelics();
        return true;
    }
    return false;
}

void AGroveWalker::DrawRelics()
{
    const bool Seeking=Duel.Life && Duel.Ended() && !Boss.Active && !Quest.Ready();
    const auto Goal=Quest.Goal();
    const auto Place=[&](int32 I,Site At,FVector Offset,FVector Size,FRotator Angle){
        const FVector Origin(At.X,At.Y,100*Relief::Height(At.X*.01,At.Y*.01));
        Relics[I]->SetWorldLocationAndRotation(Origin+Offset,Angle);
        Relics[I]->SetWorldScale3D(Size);
    };
    for (int32 I=0;I<Relics.Num();++I)
        Relics[I]->SetVisibility(I<5?!Boss.Active:Seeking);
    if (Boss.Active) return;

    // Mara, a veiled ferryman, carries a copper lantern on a staff.
    const auto K=Pilgrimage::Keeper;
    const auto Face=(GetActorLocation()-FVector(K.X,K.Y,0)).GetSafeNormal2D().Rotation();
    Place(0,K,{0,0,66},{.55,.65,1.35},Face);
    Place(1,K,{0,0,151},{.42,.42,.45},Face);
    Place(2,K,Face.RotateVector({20,0,148}),{.08,.32,.29},Face);
    Place(3,K,Face.RotateVector({12,44,98}),{.055,.055,2.1},Face);
    Place(4,K,Face.RotateVector({12,44,196}),{.21,.21,.31},Face);
    if (!Seeking) return;
    const double Z=Quest.Choice==Vow::None?240.:130.;
    const double Spin=Motion.Time*(Quest.Choice==Vow::Bind?-1.:1.);
    Place(5,Goal,{0,0,Z+15*std::sin(Spin*2)},{.36,.36,.36},FRotator(45,Spin*55,45));
    for (int32 I=0;I<4;++I)
    {
        const double A=Spin+I*PI/2;
        Place(6+I,Goal,{56*std::cos(A),56*std::sin(A),Z},{.075,.075,.63},FRotator(0,0,0));
    }
}

bool AGroveHUD::DrawQuest(const AGroveWalker& Player)
{
    if (Player.Boss.Active || !Player.Duel.Ended() || !Player.Duel.Life) return false;
    const auto& Quest=Player.Quest;
    const float Scale=Player.Settings.Scale(Canvas->SizeX,Canvas->SizeY);
    const FLinearColor Panel(.008f,.016f,.022f,Player.Settings.Contrast?1.f:.92f);
    if (Quest.Talking)
    {
        const float X=(Canvas->SizeX-720*Scale)*.5f,Y=(Canvas->SizeY-310*Scale)*.5f;
        DrawRect(Panel,X,Y,720*Scale,310*Scale);
        auto Line=[&](const TCHAR* Words,float Row,FLinearColor Ink){
            DrawText(Words,Ink,X+22*Scale,Y+Row*Scale,nullptr,Scale);
        };
        Line(TEXT("MARA   /   THE LAST FERRY"),20,FLinearColor::Yellow);
        Line(TEXT("I ferried the choir here. The Crown took their voices to feed its fire."),62,FLinearColor::White);
        Line(TEXT("My sister still sings in the riverbed. What will you do with her voice?"),90,FLinearColor::White);
        Line(TEXT("[1] Release the choir at the dry river shrines."),137,FLinearColor::Yellow);
        Line(TEXT("The Crown's eruptions shrink by 28%."),162,FLinearColor::White);
        Line(TEXT("[2] Bind the voices to your blade at the woodland cairns."),201,FLinearColor::Yellow);
        Line(TEXT("The Crown starts with 30 health instead of 36."),226,FLinearColor::White);
        Line(TEXT("T   Leave undecided     |     Your choice lasts for this run."),268,FLinearColor::White);
        return true;
    }
    const auto G=Quest.Goal();
    const FVector P=Player.GetActorLocation();
    const double Dist=Quest.Distance(P.X,P.Y);
    const double Yaw=FRotator::NormalizeAxis(FVector(G.X-P.X,G.Y-P.Y,0).Rotation().Yaw-Player.GetControlRotation().Yaw);
    const auto Heading=FMath::Abs(Yaw)<15?TEXT("Ahead"):Yaw>0?TEXT("Turn right"):TEXT("Turn left");
    const auto Task=Quest.Ready()?TEXT("Reach the ridge crown"):
        Quest.Choice==Vow::None?TEXT("Speak to Mara"):
        Quest.Choice==Vow::Release?TEXT("Release a voice | Dry river"):TEXT("Bind a voice | Ash wood");
    DrawRect(Panel,14*Scale,14*Scale,620*Scale,78*Scale);
    DrawText(FString::Printf(TEXT("THE LAST FERRY   |   %s   %d/2"),Task,Quest.Seals),
        FLinearColor::Yellow,30*Scale,25*Scale,nullptr,Scale);
    const FString Guide=Dist<=210 && !Quest.Ready()?FString(TEXT("T   Interact")):
        FString::Printf(TEXT("%s   %.1f m"),Heading,Dist*.01);
    DrawText(Guide,FLinearColor::White,30*Scale,56*Scale,nullptr,Scale);
    return true;
}
