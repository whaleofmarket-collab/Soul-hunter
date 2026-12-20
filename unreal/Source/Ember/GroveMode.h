#pragma once
#include "CoreMinimal.h"
#include "GameFramework/Character.h"
#include "GameFramework/GameModeBase.h"
#include "GroveMode.generated.h"

UCLASS()
class EMBER_API AGroveWalker : public ACharacter
{
    GENERATED_BODY()
public:
    AGroveWalker();
    virtual void Tick(float DeltaSeconds) override;
};

UCLASS()
class EMBER_API AGroveMode : public AGameModeBase
{
    GENERATED_BODY()
public:
    AGroveMode();
    virtual void InitGame(const FString& MapName, const FString& Options, FString& Error) override;
};
