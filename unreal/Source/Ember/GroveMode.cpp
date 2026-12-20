#include "GroveMode.h"
#include "Relief.h"
#include "Woodland.h"
#include "Components/InstancedStaticMeshComponent.h"
#include "Components/ExponentialHeightFogComponent.h"
#include "Components/SkyLightComponent.h"
#include "Camera/CameraComponent.h"
#include "Components/StaticMeshComponent.h"
#include "Components/SkyAtmosphereComponent.h"
#include "Components/DirectionalLightComponent.h"
#include "Engine/DirectionalLight.h"
#include "Engine/StaticMesh.h"
#include "Engine/World.h"
#include "InputCoreTypes.h"
#include "Modules/ModuleManager.h"
#include "GameFramework/CharacterMovementComponent.h"
#include "GameFramework/PlayerController.h"
#include "GameFramework/PlayerStart.h"
#include "GameFramework/SpringArmComponent.h"
#include "Materials/MaterialInterface.h"
#include "ProceduralMeshComponent.h"
#include "UObject/ConstructorHelpers.h"

IMPLEMENT_PRIMARY_GAME_MODULE(FDefaultGameModuleImpl, Ember, "Ember");

AGroveWalker::AGroveWalker()
{
    PrimaryActorTick.bCanEverTick = true;
    bUseControllerRotationYaw = false;
    GetCharacterMovement()->bOrientRotationToMovement = true;
    GetCharacterMovement()->RotationRate = FRotator(0,540,0);
    GetCharacterMovement()->JumpZVelocity = 510;
    auto* Arm = CreateDefaultSubobject<USpringArmComponent>(TEXT("Boom"));
    Arm->SetupAttachment(GetRootComponent());
    Arm->TargetArmLength = 420;
    Arm->TargetOffset = FVector(0,0,70);
    Arm->SocketOffset = FVector(0,55,0);
    Arm->bUsePawnControlRotation = true;
    auto* Camera = CreateDefaultSubobject<UCameraComponent>(TEXT("Shoulder"));
    Camera->SetupAttachment(Arm, USpringArmComponent::SocketName);
    static ConstructorHelpers::FObjectFinder<UStaticMesh> Body(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"));
    HunterPose::Build(Motion,[&](auto,auto,double,double,auto){
        const FName Id(*FString::Printf(TEXT("HunterPart%02d"),Parts.Num()));
        auto* Piece = CreateDefaultSubobject<UStaticMeshComponent>(Id);
        Piece->SetupAttachment(GetRootComponent());
        Piece->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Piece->SetStaticMesh(Body.Object);
        Parts.Add(Piece);
    });
    static ConstructorHelpers::FObjectFinder<UStaticMesh> CubeMesh(TEXT("/Engine/BasicShapes/Cube.Cube"));
    for (int32 I=0; I<48; ++I)
    {
        auto* Piece=CreateDefaultSubobject<UStaticMeshComponent>(*FString::Printf(TEXT("Warden%d"),I));
        Piece->SetupAttachment(GetRootComponent());
        Piece->SetAbsolute(true,true,true);
        Piece->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Piece->SetStaticMesh(CubeMesh.Object);
        Sentinel.Add(Piece);
    }
    for (int32 I=0;I<10;++I)
    {
        auto* Piece=CreateDefaultSubobject<UStaticMeshComponent>(*FString::Printf(TEXT("VowPiece%d"),I));
        Piece->SetupAttachment(GetRootComponent());
        Piece->SetAbsolute(true,true,true);
        Piece->SetCollisionEnabled(ECollisionEnabled::NoCollision);
        Piece->SetStaticMesh(I<4?Body.Object:CubeMesh.Object);
        Relics.Add(Piece);
    }
    ApplyPose();
}

void AGroveWalker::BeginPlay()
{
    Super::BeginPlay();
    LoadSouls();
    LoadOptions();
    UMaterialInterface* Palette[] = {
        LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/M_Mantle.M_Mantle")),
        LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/M_Iron.M_Iron")),
        LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/M_Copper.M_Copper"))
    };
    for (int32 I=0; I<Sentinel.Num(); ++I)
        if (auto* Mat=Palette[I==0 || (I>7 && I<12)?1:2]) Sentinel[I]->SetMaterial(0,Mat);
    for (int32 I=0;I<Relics.Num();++I)
        if (auto* Mat=Palette[I<2?0:I==2?1:2]) Relics[I]->SetMaterial(0,Mat);
    DrawRelics();
    DrawSentinel(0);
    DrawSentinel(1);
    DrawCrown();
    int32 Index=0;
    HunterPose::Build(Motion,[&](auto,auto,double,double,HunterPose::Finish Finish){
        if (auto* Mat=Palette[static_cast<int>(Finish)]) Parts[Index]->SetMaterial(0,Mat);
        ++Index;
    });
}

void AGroveWalker::ApplyPose()
{
    int32 Index=0;
    HunterPose::Build(Motion,[&](HunterPose::Point A,HunterPose::Point B,double Width,double Depth,auto){
        const FVector Start(A.X,A.Y,A.Z), End(B.X,B.Y,B.Z);
        const FVector Axis=End-Start;
        const FQuat Rotation=FRotationMatrix::MakeFromZY(Axis,FMath::Abs(Axis.GetSafeNormal().Y)>.99 ? FVector::UpVector : FVector::RightVector).ToQuat();
        Parts[Index++]->SetRelativeTransform(FTransform(Rotation,(Start+End)*.5,
            FVector(Width,Depth,Axis.Size()+1.)*.01));
    });
}

void AGroveWalker::Tick(float DeltaSeconds)
{
    Super::Tick(DeltaSeconds);
    auto* PC = Cast<APlayerController>(GetController());
    if (!PC || !PC->IsLocalController()) return;
    UpdateSound(DeltaSeconds,PC);
    if (HandleMenu(PC,DeltaSeconds)) return;
    if (!Forge && HandleQuest(PC)) return;
    if (!Boss.Intro && (Forge || GetCharacterMovement()->IsMovingOnGround()) && PC->WasInputKeyJustPressed(EKeys::Tab))
    {
        Forge=!Forge;
        GetCharacterMovement()->StopMovementImmediately();
        return;
    }
    if (Forge) { SpendSouls(PC); return; }
    GainTime=FMath::Max(0.f,GainTime-DeltaSeconds);
    Motion.Advance(DeltaSeconds,GetVelocity().Size2D(),GetCharacterMovement()->IsFalling());
    float DX, DY;
    PC->GetInputMouseDelta(DX,DY);
    FRotator View = PC->GetControlRotation();
    View.Yaw += DX * Settings.Sensitivity();
    View.Pitch = FMath::Clamp(FRotator::NormalizeAxis(View.Pitch) - DY * Settings.Sensitivity() * (Settings.Inverted?-1.:1.), -65., 40.);
    PC->SetControlRotation(View);
    const FRotationMatrix Basis(FRotator(0,View.Yaw,0));
    const FVector Direction=Basis.GetUnitAxis(EAxis::X)*(PC->IsInputKeyDown(EKeys::W)-PC->IsInputKeyDown(EKeys::S))
        + Basis.GetUnitAxis(EAxis::Y)*(PC->IsInputKeyDown(EKeys::D)-PC->IsInputKeyDown(EKeys::A));
    UpdateDuel(DeltaSeconds,PC,Direction);
    DrawRelics();
    ApplyPose();
    if (!Boss.Intro && Duel.Life && !Duel.Left && PC->WasInputKeyJustPressed(EKeys::SpaceBar)) Jump();
    if (PC->WasInputKeyJustReleased(EKeys::SpaceBar)) StopJumping();
    const FVector P = GetActorLocation();
    if (FMath::Max(FMath::Abs(P.X),FMath::Abs(P.Y)) > 6250 || P.Z < -1800)
    {
        SetActorLocation(FVector(-2600,0,100*Relief::Height(-26,0)+120));
        GetCharacterMovement()->StopMovementImmediately();
    }
}

AGroveMode::AGroveMode()
{
    HUDClass = AGroveHUD::StaticClass();
    DefaultPawnClass = AGroveWalker::StaticClass();
}

void AGroveMode::InitGame(const FString& MapName, const FString& Options, FString& Error)
{
    Super::InitGame(MapName,Options,Error);
    UWorld* World = GetWorld();
    auto* Land = World->SpawnActor<AActor>();
    auto* Ground = NewObject<UProceduralMeshComponent>(Land);
    Land->SetRootComponent(Ground);
    Ground->SetCollisionProfileName(TEXT("BlockAll"));
    Ground->RegisterComponent();
    TArray<FVector> Points, Normals;
    TArray<FVector2D> UV;
    TArray<int32> Indices;
    TArray<FProcMeshTangent> Tangents;
    using namespace Relief;
    Points.Reserve(PointCount);
    Normals.Reserve(PointCount);
    UV.Reserve(PointCount);
    Tangents.Reserve(PointCount);
    Indices.Reserve(IndexCount);
    Vertices([&](int X,int Y,double Z,double SlopeX,double SlopeY){
        Points.Emplace(100*X,100*Y,100*Z);
        UV.Emplace(X*.4,Y*.4);
        Normals.Add(FVector(-SlopeX,-SlopeY,1).GetSafeNormal());
        Tangents.Emplace(FVector(1,0,SlopeX).GetSafeNormal(),false);
    });
    Triangles([&](int A,int B,int C){ Indices.Add(A);Indices.Add(B);Indices.Add(C); });
    Ground->CreateMeshSection(0,Points,Indices,Normals,UV,TArray<FColor>(),Tangents,true);
    // CreateMeshSection has copied the data. Release scratch buffers before scattering trees.
    Points.Empty();
    Normals.Empty();
    Tangents.Empty();
    UV.Empty();
    Indices.Empty();
    if (auto* Mat = LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/M_LoamV2.M_LoamV2")))
        Ground->SetMaterial(0,Mat);

    // Repeated broken stone arches mark the ascent.
    auto* Cube = LoadObject<UStaticMesh>(nullptr,TEXT("/Engine/BasicShapes/Cube.Cube"));
    auto* Slate = LoadObject<UMaterialInterface>(nullptr,TEXT("/Game/Generated/M_Slate.M_Slate"));
    auto Block = [&](double X,double Y,double Z,double W,double D,double H){
        auto* Part = NewObject<UStaticMeshComponent>(Land);
        Part->SetupAttachment(Ground);
        Part->SetStaticMesh(Cube);
        if (Slate) Part->SetMaterial(0,Slate);
        Part->SetRelativeLocation(FVector(X,Y,Z)*100);
        Part->SetRelativeScale3D(FVector(W,D,H));
        Part->SetCollisionProfileName(TEXT("BlockAll"));
        Part->RegisterComponent();
    };
    for (int X=-18; X<=36; X+=9)
    {
        const double Z = Height(X,0);
        Block(X,-3,Z+2,1.3,1.3,6);
        Block(X,3,Z+2,1.3,1.3,6);
        if (X%18==0) Block(X,0,Z+5.4,1.55,7.6,.8);
    }
    // Share geometry across the grove. Only trunks obstruct the walker.
    auto Batch = [&](const TCHAR* Shape, const TCHAR* Surface, bool Solid, int32 Cull=0){
        auto* Group = NewObject<UInstancedStaticMeshComponent>(Land);
        Group->SetupAttachment(Ground);
        Group->SetStaticMesh(LoadObject<UStaticMesh>(nullptr,Shape));
        if (auto* Finish = LoadObject<UMaterialInterface>(nullptr,Surface))
            Group->SetMaterial(0,Finish);
        Group->SetCollisionProfileName(Solid ? TEXT("BlockAll") : TEXT("NoCollision"));
        if (Cull) Group->SetCullDistances(0,Cull);
        Group->RegisterComponent();
        return Group;
    };
    auto* Bark = Batch(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"), TEXT("/Game/Generated/M_Bark.M_Bark"), true);
    auto* Pine = Batch(TEXT("/Engine/BasicShapes/Cone.Cone"), TEXT("/Game/Generated/M_Pine.M_Pine"), false);
    auto* Russet = Batch(TEXT("/Engine/BasicShapes/Cone.Cone"), TEXT("/Game/Generated/M_Russet.M_Russet"), false);
    // Only the overlapping middle tier drops out at the selected distance.
    // Upper and lower crowns, silhouettes and trunk collision remain intact.
    auto* PineDetail = Batch(TEXT("/Engine/BasicShapes/Cone.Cone"), TEXT("/Game/Generated/M_Pine.M_Pine"), false,4500);
    auto* RussetDetail = Batch(TEXT("/Engine/BasicShapes/Cone.Cone"), TEXT("/Game/Generated/M_Russet.M_Russet"), false,4500);
    DetailGroups.Add(PineDetail);
    DetailGroups.Add(RussetDetail);
    Woodland::Scatter([&](double X,double Y,double Z,double H,bool Red){
        auto Place = [&](UInstancedStaticMeshComponent* Group,double Base,double Width,double Size){
            const FVector Center(X,Y,Z+Base+Size*.5);
            Group->AddInstance(FTransform(FQuat::Identity, Center*100., FVector(Width,Width,Size)));
        };
        Place(Bark,-.65,H*.055,H*.87+.65);
        for (int Tier=0; Tier<3; ++Tier)
            Place(Tier==1 ? (Red?RussetDetail:PineDetail) : (Red?Russet:Pine),H*(.27+.16*Tier),H*(.43-.08*Tier),H*.41);
    });
    // Keep the center of each site open for interaction.
    auto* Stones = Batch(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"),TEXT("/Game/Generated/M_Slate.M_Slate"),false);
    auto* Bands = Batch(TEXT("/Engine/BasicShapes/Cylinder.Cylinder"),TEXT("/Game/Generated/M_Copper.M_Copper"),false);
    for (auto Route : {EmberDuel::Vow::Release, EmberDuel::Vow::Bind})
    {
        EmberDuel::Pilgrimage Trail;
        Trail.Choice=Route;
        for (Trail.Seals=0; Trail.Seals<2; ++Trail.Seals)
        {
            const auto Site=Trail.Goal();
            const bool River=Route==EmberDuel::Vow::Release;
            const int Count=River?2:5;
            for (int I=0;I<Count;++I)
            {
                const double A=PI*.5+I*2*PI/Count;
                const double X=Site.X+170*std::cos(A), Y=Site.Y+170*std::sin(A);
                const double Z=100*Relief::Height(X*.01,Y*.01);
                const int Layers=River?1:3+I%3;
                for (int J=0;J<Layers;++J)
                {
                    const double W=River?.42:.87-.12*J;
                    const double H=River?2.45:.24;
                    const FVector P(X,Y,Z+H*100*(J+.5)-6);
                    Stones->AddInstance(FTransform(FQuat::Identity,P,FVector(W,W,H)));
                }
                const double Width=River?.5:.95-.12*(Layers-1);
                const FVector Cap(X,Y,Z+(River?225.:Layers*24.-5.));
                Bands->AddInstance(FTransform(FQuat::Identity,Cap,FVector(Width,Width,.09)));
            }
        }
    }
    auto* Mist = NewObject<UExponentialHeightFogComponent>(Land);
    Mist->SetupAttachment(Ground);
    Mist->RegisterComponent();
    Mist->SetFogDensity(.032f);
    Mist->SetStartDistance(850.f);
    auto* Sun = World->SpawnActor<ADirectionalLight>();
    auto* Light = CastChecked<UDirectionalLightComponent>(Sun->GetLightComponent());
    Light->SetMobility(EComponentMobility::Movable);
    Light->SetIntensity(8.f);
    Light->SetLightColor(FLinearColor(1.f,.75f,.5f));
    Sun->SetActorRotation(FRotator(-30,-45,0));
    auto* Sky = NewObject<USkyAtmosphereComponent>(Land);
    Sky->SetupAttachment(Ground);
    Sky->RegisterComponent();
    auto* Fill = NewObject<USkyLightComponent>(Land);
    Fill->SetupAttachment(Ground);
    Fill->SetMobility(EComponentMobility::Movable);
    Fill->RegisterComponent();
    Fill->RecaptureSky();
    World->SpawnActor<APlayerStart>(FVector(-2600,0,100*Height(-26,0)+120),FRotator::ZeroRotator);
}
