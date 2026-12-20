#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "HunterPose.h"
#include "Patrol.h"
#include "CinderCrown.h"
#include "GameFramework/HUD.h"
#include "GroveMode.generated.h"

class UStaticMeshComponent;

UCLASS()
class EMBER_API AGroveWalker : public ACharacter
{
    GENERATED_BODY()
public:
    AGroveWalker();
    virtual void Tick(float DeltaSeconds) override;
    EmberDuel::State Duel;
    EmberDuel::Crown Boss;
    virtual void BeginPlay() override;
private:
    UPROPERTY()
    TArray<TObjectPtr<UStaticMeshComponent>> Parts;
    UPROPERTY()
    TArray<TObjectPtr<UStaticMeshComponent>> Sentinel;
    HunterPose::Motion Motion;
    double Accumulator=0;
    EmberDuel::Patrol Paths[2]={{-1300,-70},{-930,135}};
    FVector EnemyLocation(int32 Index) const;
    FVector DodgeDirection=FVector::ZeroVector;
    void UpdateDuel(float Dt, APlayerController* PC, FVector Direction);
    void DrawSentinel(int32 Index);
    void ResetDuel();
    void DrawCrown();
    void ApplyPose();
};

UCLASS()
class EMBER_API AGroveHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
};

UCLASS()
class EMBER_API AGroveMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AGroveMode();
    virtual void InitGame(const FString& MapName, const FString& Options, FString& Error) override;
};
