#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "HunterPose.h"
#include "Patrol.h"
#include "Soundtrack.h"
#include "Presentation.h"
#include "GameFramework/HUD.h"
#include "GameFramework/SaveGame.h"
#include "GroveMode.generated.h"

class UStaticMeshComponent;
class USoundWaveProcedural;
class UAudioComponent;
class UInstancedStaticMeshComponent;

UCLASS()
class EMBER_API UEmberSoulSave : public USaveGame
{
    GENERATED_BODY()
public:
    UPROPERTY(SaveGame)
    TArray<int32> Values;
};

UCLASS()
class EMBER_API AGroveWalker : public ACharacter
{
    GENERATED_BODY()
public:
    AGroveWalker();
    virtual void Tick(float DeltaSeconds) override;
    EmberDuel::Ledger Profile;
    bool Forge=false, ReadOnlySave=false, SaveFailed=false;
    int32 LastGain=0;
    float GainTime=0;
    EmberDuel::State Duel;
    EmberDuel::Crown Boss;
    EmberDuel::Pilgrimage Quest;
    virtual void BeginPlay() override;
    virtual void EndPlay(const EEndPlayReason::Type Reason) override;
    bool Muted=false;
    EmberUI::Menu Menu;
    EmberUI::Preferences Settings;
    bool OptionsLocked=false, OptionsFailed=false;
private:
    UPROPERTY()
    TArray<TObjectPtr<UStaticMeshComponent>> Parts;
    UPROPERTY()
    TArray<TObjectPtr<UStaticMeshComponent>> Sentinel;
    UPROPERTY()
    TArray<TObjectPtr<UStaticMeshComponent>> Relics;
    UPROPERTY(Transient)
    TObjectPtr<USoundWaveProcedural> Stream;
    UPROPERTY(Transient)
    TObjectPtr<UAudioComponent> Output;
    EmberAudio::Soundtrack Music;
    void UpdateSound(float Dt,APlayerController* PC);
    HunterPose::Motion Motion;
    bool HandleQuest(APlayerController* PC);
    void DrawRelics();
    double Accumulator=0;
    EmberDuel::Patrol Paths[2]={{-1300,-70},{-930,135}};
    FVector EnemyLocation(int32 Index) const;
    FVector DodgeDirection=FVector::ZeroVector;
    double TitleTime=0;
    void LoadOptions();
    void ApplyDetail();
    bool HandleMenu(APlayerController* PC,float Dt);
    void LoadSouls();
    void SaveSouls();
    void SpendSouls(APlayerController* PC);
    void UpdateDuel(float Dt, APlayerController* PC, FVector Direction);
    void DrawSentinel(int32 Index);
    void ResetDuel();
    bool SpikesVisible=true, RingVisible=true; // Mesh components start visible.
    void DrawCrown();
    void ApplyPose();
};

UCLASS()
class EMBER_API AGroveHUD : public AHUD
{
    GENERATED_BODY()
public:
    virtual void DrawHUD() override;
    void DrawMenu(const AGroveWalker& Player);
    bool DrawQuest(const AGroveWalker& Player);
    bool DrawSouls(const AGroveWalker& Player);
};

UCLASS()
class EMBER_API AGroveMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    UPROPERTY()
    TArray<TObjectPtr<UInstancedStaticMeshComponent>> DetailGroups;
    AGroveMode();
    virtual void InitGame(const FString& MapName, const FString& Options, FString& Error) override;
};
