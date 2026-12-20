#include "GroveMode.h"
#include "Relief.h"
#include "Components/StaticMeshComponent.h"
#include "Engine/Canvas.h"
#include "Camera/CameraComponent.h"
#include "Engine/World.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"

using namespace EmberDuel;

void AGroveWalker::ResetDuel()
{
    const bool RetryBoss=Boss.Active && Duel.Life==0;
    Boss=Crown{};
    Duel=State{};
    if (RetryBoss) Quest.StartBoss(Boss,Duel);
    else Quest=Pilgrimage{};
    Duel.Equip(Profile);
    Accumulator=0;
    Paths[0]={-1300,-70};
    Paths[1]={-930,135};
    const double StartX=RetryBoss?4100.:-2600.;
    SetActorLocation(FVector(StartX,0,100*Relief::Height(StartX*.01,0)+120));
    GetCharacterMovement()->StopMovementImmediately();
    SetActorRotation(FRotator::ZeroRotator);
    if (GetController()) GetController()->SetControlRotation(FRotator(-10,0,0));
    DrawSentinel(0);
    DrawSentinel(1);
    DrawCrown();
}

void AGroveWalker::UpdateDuel(float Dt,APlayerController* PC,FVector Direction)
{
    if (Duel.Ended() && (!Duel.Life || Boss.Active) && PC->WasInputKeyJustPressed(EKeys::R)) ResetDuel();
    auto* Movement=GetCharacterMovement();
    const FVector P=GetActorLocation();
    const bool Grounded=Movement->IsMovingOnGround();
    if (Grounded && Quest.Enter(Boss,Duel,P.X,P.Y))
    {
        Duel.Equip(Profile);
    }
    if (Boss.Intro)
    {
        Movement->StopMovementImmediately();
        Motion.Slash=Motion.Guard=Motion.Roll=0;
        Accumulator+=FMath::Min(double(Dt),.15);
        while (Accumulator>=1./60. && Boss.Intro)
        {
            Accumulator-=1./60.;
            Boss.TickFight(Duel,{{0,false,false},{0,false,false}},P.X,P.Y);
        }
        const double Alpha=1.-double(Boss.Intro)/Crown::Entrance;
        const double Sweep=Settings.Still?0.:std::sin(Alpha*PI);
        const double Yaw=(EnemyLocation(0)-P).Rotation().Yaw;
        PC->SetControlRotation(FRotator(-6.+9.*Sweep,Yaw,0));
        SetActorRotation(FRotator(0,Yaw,0));
        if (auto* Camera=FindComponentByClass<UCameraComponent>())
            Camera->SetFieldOfView(90.f-28.f*Sweep);
        DrawSentinel(0);
        DrawSentinel(1);
        DrawCrown();
        return;
    }
    if (PC->WasInputKeyJustPressed(EKeys::F)) Duel.Charge();
    if (Grounded && PC->WasInputKeyJustPressed(EKeys::E) && Duel.Start(Action::Dodge))
        DodgeDirection=Direction.IsNearlyZero() ? -GetActorForwardVector() : Direction.GetSafeNormal2D();
    if (PC->WasInputKeyJustPressed(EKeys::Q)) Duel.Start(Action::Parry);
    if (PC->WasInputKeyJustPressed(EKeys::K) || PC->WasInputKeyJustPressed(EKeys::RightMouseButton))
        Duel.Start(Action::Heavy);
    if (PC->WasInputKeyJustPressed(EKeys::J) || PC->WasInputKeyJustPressed(EKeys::LeftMouseButton))
        Duel.Start(Action::Light);

    const int BeforeA=Duel.Foes[0].Enemy, BeforeB=Duel.Foes[1].Enemy;
    // Stay on the central path. A pillar between the fighters blocks both strikes.
    FCollisionQueryParams Params;
    Params.AddIgnoredActor(this);

    Accumulator=Duel.Ended()?0.:Accumulator+FMath::Min(double(Dt),.15);
    while (!Duel.Ended() && Accumulator>=1./60.)
    {
        Accumulator-=1./60.;
        Contact Seen[2];
        FVector Delta[2];
        for (int32 I=0;I<2;++I)
        {
            const auto& FoeState=Duel.Foes[I];
            if (!FoeState.Enemy)
            {
                Delta[I]=FVector::ZeroVector;
                Seen[I]={0,false,false};
                continue;
            }
            const FVector Location=EnemyLocation(I);
            Delta[I]=Location-P;
            const double Range=Delta[I].Size();
            // Idle patrols cannot react beyond aggro range. The Crown casts farther.
            const bool Trace=Boss.Active || FoeState.Mode!=Phase::Watch || Range<900;
            Seen[I]={Range,Trace &&
                !GetWorld()->LineTraceTestByChannel(P,Location,ECC_Visibility,Params),false};
        }
        const int32 Focus=Duel.Target(Seen);
        if (Seen[Focus].Visible && Duel.Left && Duel.Move!=Action::Dodge && Seen[Focus].Range<340)
            SetActorRotation(FRotator(0,Delta[Focus].Rotation().Yaw,0));
        for (int32 I=0;I<2;++I)
            Seen[I].Facing=FVector::DotProduct(Delta[I].GetSafeNormal2D(),GetActorForwardVector())>.25;
        if (Boss.Active) Boss.TickFight(Duel,Seen,P.X,P.Y);
        else
        {
            Duel.Step(Seen);
            for (int32 I=0;I<2;++I)
                Paths[I].Advance(I,Duel,P.X,P.Y,Seen[I].Visible);
        }
    }
    const int Gain=Profile.Harvest(Boss.Active,BeforeA,BeforeB,Duel.Foes[0].Enemy,Duel.Foes[1].Enemy);
    if (Gain)
    {
        LastGain=Gain;
        GainTime=2.f;
        SaveSouls();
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
    DrawCrown();
}

FVector AGroveWalker::EnemyLocation(int32 Index) const
{
    if (Boss.Active && !Index) return FVector(Crown::X,0,100*Relief::Height(Crown::X*.01,0)+145);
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
    const double Rise=Boss.Active?360.*Boss.Intro/Crown::Entrance:0.;
    const FVector Center=Anchor-FVector(0,0,Rise)+FVector(0,0,Stunned?-58.:8*std::sin(Spin));
    const double Core=(F.Flash?.94:Warn?.78:.58)*(Boss.Active?1.8:1.);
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
    if (Player->Menu.Open()) { DrawMenu(*Player); return; }
    if (DrawSouls(*Player) || DrawQuest(*Player)) return;
    const State& S=Player->Duel;
    const auto& Boss=Player->Boss;
    const auto& Options=Player->Settings;
    const float Scale=Options.Scale(Canvas->SizeX,Canvas->SizeY);
    const float X=(Canvas->SizeX-800*Scale)*.5f;
    const FLinearColor Ink(.008f,.016f,.022f,Options.Contrast?1.f:.88f);
    const FLinearColor Gold(1.f,.72f,.24f);
    const FLinearColor Alert=Options.Contrast?FLinearColor::Yellow:FLinearColor(1.f,.42f,.18f);
    DrawRect(Ink,X,12*Scale,800*Scale,107*Scale);
    auto Meter=[&](float Offset,float Row,const TCHAR* Label,int Value,int Limit,FLinearColor Color){
        const float BarX=X+Offset*Scale;
        DrawText(FString::Printf(TEXT("%s   %d / %d"),Label,Value,Limit),FLinearColor::White,
            BarX,Row*Scale,nullptr,.94f*Scale);
        DrawRect(FLinearColor(.10f,.13f,.16f),BarX,(Row+19)*Scale,174*Scale,6*Scale);
        DrawRect(Color,BarX,(Row+19)*Scale,174*Scale*Value/Limit,6*Scale);
    };
    Meter(16,23,TEXT("HEALTH"),S.Life,S.MaxLife,S.Hurt?Alert:FLinearColor(.4f,.94f,.73f));
    Meter(214,23,TEXT("STAMINA"),S.Energy,100,Gold);
    auto Prompt=[&](const FString& Text,bool Warning){
        float W=0,H=0;
        GetTextSize(Text,W,H,nullptr,Scale);
        const float Fit=Scale*FMath::Min(1.f,765*Scale/FMath::Max(W,1.f));
        DrawText(Text,Warning?Alert:FLinearColor::White,X+16*Scale,70*Scale,nullptr,Fit);
    };
    if (Boss.Active)
    {
        const auto& F=S.Foes[0];
        const auto Cue=!S.Life ? TEXT("Fallen  |  R to retry the Crown") :
            !F.Enemy ? (Player->Quest.Choice==Vow::Release ?
                TEXT("The choir crosses the river. Mara sings with them.   R to replay") :
                TEXT("The Crown breaks. The choir still sings inside your blade.   R to replay")) :
            Boss.Intro ? TEXT("THE CINDER CROWN") :
            Boss.Shift ? TEXT("Crown fractured  |  Two eruptions per cast") :
            Boss.Warning ? TEXT("Leave the marked ground!") :
            Boss.Echo ? TEXT("Second strike incoming") :
            F.Mode==Phase::Windup ? (F.Delay<=13 ? TEXT("PARRY NOW") : TEXT("Blades rising")) :
            F.Mode==Phase::Stagger ? TEXT("Exposed  |  K heavy counter") : TEXT("Close in and strike");
        Meter(412,23,TEXT("CROWN"),F.Enemy,Boss.Capacity,Alert);
        DrawText(Boss.Enraged?TEXT("PHASE II"):TEXT("PHASE I"),Gold,X+612*Scale,23*Scale,nullptr,Scale);
        Prompt(Cue,Boss.Warning || F.Mode==Phase::Windup);
        return;
    }
    const Foe& A=S.Foes[0];
    const Foe& B=S.Foes[1];
    const Foe* Threat=A.Mode==Phase::Windup?&A:B.Mode==Phase::Windup?&B:nullptr;
    const auto Status=!S.Life ? TEXT("Fallen  |  R to retry") :
        S.Ended() ? TEXT("Patrol broken  |  Follow the arches uphill to the Crown") :
        Threat ? (Threat->Delay<=13 ? TEXT("PARRY NOW") :
            Threat==&A ? TEXT("Sentinel winding up") : TEXT("Skirmisher winding up")) :
        A.Mode==Phase::Stagger || B.Mode==Phase::Stagger ? TEXT("Exposed  |  K heavy counter") :
        A.Mode==Phase::Watch && B.Mode==Phase::Watch ? TEXT("Approach the patrol") :
        S.Feint ? TEXT("Delayed attack next") : TEXT("Hunting");
    Meter(412,23,TEXT("SENTINEL"),A.Enemy,18,Alert);
    Meter(610,23,TEXT("SKIRMISHER"),B.Enemy,8,Alert);
    Prompt(Status,Threat!=nullptr);
    if (S.Move==Action::Light || (S.Energy<12 && !S.Ended()))
        DrawText(S.Move==Action::Light?FString::Printf(TEXT("Combo %d / 3"),S.Chain):FString(TEXT("Recover stamina")),
            Gold,X+570*Scale,70*Scale,nullptr,Scale);
}

void AGroveWalker::DrawCrown()
{
    const bool Alive=Boss.Active && Duel.Foes[0].Enemy>0;
    const bool Beacon=!Boss.Active && Quest.Ready() && Duel.Life && Duel.Ended();
    const bool ShowRing=Alive && (Boss.Warning || Boss.Eruption);
    if (SpikesVisible!=(Alive || Beacon))
    {
        SpikesVisible=Alive || Beacon;
        for (int32 I=12;I<24;++I) Sentinel[I]->SetVisibility(SpikesVisible);
    }
    if (RingVisible!=ShowRing)
    {
        RingVisible=ShowRing;
        for (int32 I=24;I<48;++I) Sentinel[I]->SetVisibility(RingVisible);
    }
    if (!SpikesVisible) return;
    const double Rise=360.*Boss.Intro/Crown::Entrance;
    const FVector Center(Crown::X,0,100*Relief::Height(Crown::X*.01,0)+145-Rise);
    for (int32 I=0;I<12;++I)
    {
        auto* Spike=Sentinel[12+I].Get();
        const double A=I*PI/6+Motion.Time*(Boss.Enraged?1.6:.6);
        const double Radius=Boss.Enraged?165.:116.;
        const double Z=Beacon?220.:Boss.Shift?170.:108.;
        const FVector Offset(std::cos(A)*Radius,std::sin(A)*Radius,Z+12*std::sin(3*A));
        Spike->SetWorldLocationAndRotation(Center+Offset,FRotator(Boss.Enraged?50:75,A*180/PI,0));
        Spike->SetWorldScale3D(FVector(I%2?1.1:1.65,.17,.17));
    }
    if (!RingVisible) return;
    const double Height=Boss.Eruption?Boss.Eruption*14.:12.+8.*std::sin(Motion.Time*17);
    for (int32 I=0;I<24;++I)
    {
        auto* Mark=Sentinel[24+I].Get();
        const double A=I*PI/12;
        const double X=Boss.MarkX+Boss.Radius()*std::cos(A);
        const double Y=Boss.MarkY+Boss.Radius()*std::sin(A);
        const double Z=100*Relief::Height(X*.01,Y*.01);
        Mark->SetWorldLocationAndRotation(FVector(X,Y,Z+Height*.5+4),FRotator(0,A*180/PI,0));
        Mark->SetWorldScale3D(FVector(.13,Boss.Radius()*.0027,Height*.01));
    }
}
