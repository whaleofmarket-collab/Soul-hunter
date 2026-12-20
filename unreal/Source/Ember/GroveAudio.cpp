#include "GroveMode.h"
#include "Components/AudioComponent.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "InputCoreTypes.h"
#include "Kismet/GameplayStatics.h"
#include "Sound/SoundWaveProcedural.h"

void AGroveWalker::UpdateSound(float Dt,APlayerController* PC)
{
    if (!Stream)
    {
        Stream=NewObject<USoundWaveProcedural>(this);
        Stream->SetSampleRate(EmberAudio::Rate);
        Stream->NumChannels=2;
        Stream->Duration=INDEFINITELY_LOOPING_DURATION;
        Stream->bLooping=false;
        Output=UGameplayStatics::CreateSound2D(this,Stream,1.f,1.f,0.f,nullptr,false,false);
    }
    if (!Output) return;
    if (PC->WasInputKeyJustPressed(EKeys::M))
    {
        Muted=!Muted;
        Output->Stop();
        Stream->ResetAudio();
        Music.Mix=EmberAudio::Score{};
    }
    if (Muted)
    {
        Music.Last=Duel;
        Music.Previous=Boss;
        Music.Seals=Quest.Seals;
        return;
    }
    const FVector Origin=GetActorLocation();
    const FVector Right=FRotationMatrix(FRotator(0,PC->GetControlRotation().Yaw,0)).GetUnitAxis(EAxis::Y);
    auto Locate=[&](FVector Point){
        const FVector Delta=Point-Origin;
        return EmberAudio::Soundtrack::Position{FVector::DotProduct(Right,Delta.GetSafeNormal2D()),Delta.Size2D()*.01};
    };
    const EmberAudio::Soundtrack::Position At[]={Locate(EnemyLocation(0)),Locate(EnemyLocation(1)),
        Locate(FVector(Boss.MarkX,Boss.MarkY,Origin.Z))};
    const double Distance=GetCharacterMovement()->IsMovingOnGround()?GetVelocity().Size2D()*Dt:0.;
    Music.Update(Duel,Boss,Quest.Seals,Menu.Open() || Forge || Quest.Talking,Distance,At);

    // Refill in 10 ms chunks. A fixed upper bound prevents runaway catch-up on stalls.
    constexpr int Frames=EmberAudio::Rate/100;
    int16 Samples[Frames*2];
    const int32 Queued=Stream->GetAvailableAudioByteCount();
    for (int32 Bytes=Queued; Bytes<8*static_cast<int32>(sizeof(Samples)); Bytes+=sizeof(Samples))
    {
        Music.Mix.Render(Samples,Frames);
        Stream->QueueAudio(reinterpret_cast<const uint8*>(Samples),sizeof(Samples));
    }
    if (!Output->IsPlaying()) Output->Play();
}

void AGroveWalker::EndPlay(const EEndPlayReason::Type Reason)
{
    if (Output)
    {
        Output->Stop();
        Output->DestroyComponent();
    }
    Super::EndPlay(Reason);
}
