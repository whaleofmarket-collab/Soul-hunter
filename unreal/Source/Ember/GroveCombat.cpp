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
    Anchor=FVector(-1300,0,100*Relief::Height(-13,0)+110);
    SetActorLocation(FVector(-2600,0,100*Relief::Height(-26,0)+120));
    GetCharacterMovement()->StopMovementImmediately();
    SetActorRotation(FRotator::ZeroRotator);
    if (GetController()) GetController()->SetControlRotation(FRotator(-10,0,0));
    DrawSentinel();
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
    const bool Visible=!GetWorld()->LineTraceTestByChannel(P,Anchor,ECC_Visibility,Params);
    Accumulator+=FMath::Min(double(Dt),.15);
    while (Accumulator>=1./60.)
    {
        Accumulator-=1./60.;
        const FVector Delta=Anchor-P;
        const double Range=Delta.Size();
        if (Visible && Duel.Left && Duel.Move!=Action::Dodge && Range<340)
            SetActorRotation(FRotator(0,Delta.Rotation().Yaw,0));
        const bool Facing=FVector::DotProduct(Delta.GetSafeNormal2D(),GetActorForwardVector())>.25;
        Duel.Step(Range,Visible,Facing);
        if (!Duel.Ended() && Duel.Mode==Phase::Pursue && Visible)
        {
            Anchor-=Delta.GetSafeNormal2D()*4.6;
            Anchor.X=FMath::Clamp(Anchor.X,-3600.,4000.);
            Anchor.Y=FMath::Clamp(Anchor.Y,-180.,180.);
            Anchor.Z=110+100*Relief::Height(Anchor.X*.01,Anchor.Y*.01);
        }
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
    DrawSentinel();
}

void AGroveWalker::DrawSentinel()
{
    const bool Warn=Duel.Mode==Phase::Windup;
    const bool Stunned=Duel.Mode==Phase::Stagger;
    const double Spin=Motion.Time*1.6;
    const FVector Center=Anchor+FVector(0,0,Stunned?-58.:8*std::sin(Spin));
    const double Core=Duel.Flash?.94:Warn?.78:.58;
    for (int32 I=0;I<Sentinel.Num();++I)
    {
        auto* Piece=Sentinel[I].Get();
        Piece->SetVisibility(Duel.Enemy>0);
        if (!Duel.Enemy) continue;
        if (!I)
        {
            Piece->SetWorldLocationAndRotation(Center,FRotator(45,Spin*42,45));
            Piece->SetWorldScale3D(FVector(Core));
            continue;
        }
        const double Angle=Spin+(I-1)*PI/3;
        const double Radius=Duel.Burst ? 65.+120.*Duel.Burst/10. : Warn?60.+Duel.Delay:Stunned?38.:65.;
        const FVector Offset(std::cos(Angle)*Radius,std::sin(Angle)*Radius,(I%2?1:-1)*15.);
        Piece->SetWorldLocationAndRotation(Center+Offset,FRotator((Warn || Duel.Burst)?0:60,Angle*180/PI,0));
        Piece->SetWorldScale3D(FVector((Warn || Duel.Burst)?.9:.56,.11,.11));
    }
}

void AGroveHUD::DrawHUD()
{
    Super::DrawHUD();
    const auto* Player=Cast<AGroveWalker>(GetOwningPawn());
    if (!Player || !Canvas) return;
    const State& S=Player->Duel;
    const auto Status=!S.Life ? TEXT("Fallen  |  R to retry") :
        !S.Enemy ? TEXT("Sentinel broken  |  R to replay") :
        S.Mode==Phase::Watch ? TEXT("Approach the floating sentinel") :
        S.Mode==Phase::Windup ? (S.Delay<=13 ? TEXT("PARRY NOW") : TEXT("Strike incoming")) :
        S.Mode==Phase::Stagger ? TEXT("Exposed  |  K heavy counter") :
        S.Mode==Phase::Recover ? TEXT("Recovering") : TEXT("Hunting");
    DrawText(FString::Printf(TEXT("Health %d/5     Stamina %d     Sentinel %d/18"),S.Life,S.Energy,S.Enemy),
        S.Hurt?FLinearColor::Red:FLinearColor::White,30,30,nullptr,1.3f);
    if (S.Move==Action::Light)
        DrawText(FString::Printf(TEXT("Combo %d / 3"),S.Chain),FLinearColor::White,30,90,nullptr,1.1f);
    else if (S.Energy<12 && !S.Ended())
        DrawText(TEXT("Recover stamina"),FLinearColor::Yellow,30,90,nullptr,1.1f);
    DrawText(Status,FLinearColor::Yellow,30,60,nullptr,1.35f);
    DrawText(TEXT("J light   K heavy   Q parry   E dodge   Space jump"),FLinearColor::White,
        30,Canvas->SizeY-48,nullptr,1.15f);
}
