#include "GroveMode.h"
#include "Relief.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Canvas.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"

using namespace EmberDuel;

void AGroveWalker::ResetDuel()
{
    Duel=State{};
    Accumulator=0;
    Paths[0]={-1300,-70};
    Paths[1]={-930,135};
    SetActorLocation(FVector(-2600,0,100*Relief::Height(-26,0)+120));
    GetCharacterMovement()->StopMovementImmediately();
    SetActorRotation(FRotator::ZeroRotator);
    if (GetController()) GetController()->SetControlRotation(FRotator(-10,0,0));
    DrawSentinel(0);
    DrawSentinel(1);
}

void AGroveWalker::UpdateDuel(float Dt,APlayerController* PC,FVector Direction)
{
    if (Duel.Ended() && PC->WasInputKeyJustPressed(EKeys::R)) ResetDuel();
    auto* Movement=GetCharacterMovement();
    const FVector P=GetActorLocation();
    const bool Grounded=Movement->IsMovingOnGround();
    if (Grounded && PC->WasInputKeyJustPressed(EKeys::E) && Duel.Start(Action::Dodge))
        DodgeDirection=Direction.IsNearlyZero() ? -GetActorForwardVector() : Direction.GetSafeNormal2D();
    if (PC->WasInputKeyJustPressed(EKeys::Q)) Duel.Start(Action::Parry);
    if (PC->WasInputKeyJustPressed(EKeys::K) || PC->WasInputKeyJustPressed(EKeys::RightMouseButton))
        Duel.Start(Action::Heavy);
    if (PC->WasInputKeyJustPressed(EKeys::J) || PC->WasInputKeyJustPressed(EKeys::LeftMouseButton))
        Duel.Start(Action::Light);

    // Stay on the central path. A pillar between the fighters blocks both strikes.
    FCollisionQueryParams Params;
    Params.AddIgnoredActor(this);

    Accumulator+=FMath::Min(double(Dt),.15);
    while (Accumulator>=1./60.)
    {
        Accumulator-=1./60.;
        Contact Seen[2];
        FVector Delta[2];
        for (int32 I=0;I<2;++I)
        {
            const FVector Location=EnemyLocation(I);
            Delta[I]=Location-P;
            Seen[I]={Delta[I].Size(),Duel.Foes[I].Enemy>0 &&
                !GetWorld()->LineTraceTestByChannel(P,Location,ECC_Visibility,Params),false};
        }
        const int32 Focus=Duel.Target(Seen);
        if (Seen[Focus].Visible && Duel.Left && Duel.Move!=Action::Dodge && Seen[Focus].Range<340)
            SetActorRotation(FRotator(0,Delta[Focus].Rotation().Yaw,0));
        for (int32 I=0;I<2;++I)
            Seen[I].Facing=FVector::DotProduct(Delta[I].GetSafeNormal2D(),GetActorForwardVector())>.25;
        Duel.Step(Seen);
        for (int32 I=0;I<2;++I)
            Paths[I].Advance(I,Duel,P.X,P.Y,Seen[I].Visible);
    }
    const double Progress=Duel.Left ? 1.-double(Duel.Left)/Duel.Duration : 0.;
    const bool Striking=Duel.Move==Action::Light || Duel.Move==Action::Heavy;
    Motion.Slash=Striking ? std::sin(Progress*PI) : 0;
    Motion.Guard=Duel.Move==Action::Parry ? std::min(1.,Duel.Left/8.) : 0;
    Motion.Roll=Duel.Move==Action::Dodge ? std::sin(Progress*PI) : 0;
    Movement->bOrientRotationToMovement=!Duel.Left;
    if (!Duel.Life) Movement->StopMovementImmediately();
    else if (Duel.Move==Action::Dodge && Progress<.6)
    {
        Movement->MaxWalkSpeed=1100;
        Movement->Velocity=DodgeDirection*1100;
        AddMovementInput(DodgeDirection);
    }
    else
    {
        Movement->MaxWalkSpeed=Duel.Left ? 190 : PC->IsInputKeyDown(EKeys::LeftShift) ? 920 : 510;
        AddMovementInput(Direction.GetClampedToMaxSize(1.));
    }
    DrawSentinel(0);
    DrawSentinel(1);
}

FVector AGroveWalker::EnemyLocation(int32 Index) const
{
    const auto& Path=Paths[Index];
    return FVector(Path.X,Path.Y,100*Relief::Height(Path.X*.01,Path.Y*.01)+(Index?85.:110.));
}

void AGroveWalker::DrawSentinel(int32 Index)
{
    const auto& F=Duel.Foes[Index];
    const FVector Anchor=EnemyLocation(Index);
    const int32 Blades=Index?4:6;
    const bool Warn=F.Mode==Phase::Windup;
    const bool Stunned=F.Mode==Phase::Stagger;
    const double Spin=Motion.Time*(Index?-3.:1.6);
    const FVector Center=Anchor+FVector(0,0,Stunned?-58.:8*std::sin(Spin));
    const double Core=F.Flash?.94:Warn?.78:.58;
    for (int32 I=0;I<=Blades;++I)
    {
        auto* Piece=Sentinel[(Index?7:0)+I].Get();
        Piece->SetVisibility(F.Enemy>0);
        if (!F.Enemy) continue;
        if (!I)
        {
            Piece->SetWorldLocationAndRotation(Center,FRotator(45,Spin*42,45));
            Piece->SetWorldScale3D(FVector(Core*(Index?.7:1.)));
            continue;
        }
        const double Angle=Spin+(I-1)*2*PI/Blades;
        const double Radius=F.Burst ? 65.+120.*F.Burst/10. : Warn?60.+F.Delay:Stunned?38.:65.;
        const FVector Offset(std::cos(Angle)*Radius,std::sin(Angle)*Radius,(I%2?1:-1)*15.);
        Piece->SetWorldLocationAndRotation(Center+Offset,FRotator((Warn || F.Burst)?0:60,Angle*180/PI,0));
        Piece->SetWorldScale3D(FVector((Warn || F.Burst)?.9:.56,.11,.11));
    }
}

void AGroveHUD::DrawHUD()
{
    Super::DrawHUD();
    const auto* Player=Cast<AGroveWalker>(GetOwningPawn());
    if (!Player || !Canvas) return;
    const State& S=Player->Duel;
    const Foe& A=S.Foes[0];
    const Foe& B=S.Foes[1];
    const Foe* Threat=A.Mode==Phase::Windup?&A:B.Mode==Phase::Windup?&B:nullptr;
    const auto Status=!S.Life ? TEXT("Fallen  |  R to retry") :
        S.Ended() ? TEXT("Patrol broken  |  R to replay") :
        Threat ? (Threat->Delay<=13 ? TEXT("PARRY NOW") :
            Threat==&A ? TEXT("Sentinel winding up") : TEXT("Skirmisher winding up")) :
        A.Mode==Phase::Stagger || B.Mode==Phase::Stagger ? TEXT("Exposed  |  K heavy counter") :
        A.Mode==Phase::Watch && B.Mode==Phase::Watch ? TEXT("Approach the patrol") :
        S.Feint ? TEXT("Delayed attack next") : TEXT("Hunting");
    DrawText(FString::Printf(TEXT("Health %d/5     Stamina %d     Sentinel %d/18     Skirmisher %d/8"),
        S.Life,S.Energy,A.Enemy,B.Enemy),
        S.Hurt?FLinearColor::Red:FLinearColor::White,30,30,nullptr,1.3f);
    if (S.Move==Action::Light)
        DrawText(FString::Printf(TEXT("Combo %d / 3"),S.Chain),FLinearColor::White,30,90,nullptr,1.1f);
    else if (S.Energy<12 && !S.Ended())
        DrawText(TEXT("Recover stamina"),FLinearColor::Yellow,30,90,nullptr,1.1f);
    DrawText(Status,FLinearColor::Yellow,30,60,nullptr,1.35f);
    DrawText(TEXT("J light   K heavy   Q parry   E dodge   Space jump"),FLinearColor::White,
        30,Canvas->SizeY-48,nullptr,1.15f);
}
