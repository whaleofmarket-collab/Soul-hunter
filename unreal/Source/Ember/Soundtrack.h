#pragma once
#include "EmberScore.h"
#include "Pilgrimage.h"

namespace EmberAudio
{
    struct Soundtrack
    {
        Score Mix;
        EmberDuel::State Last;
        EmberDuel::Crown Previous;
        int Seals=0;
        double Stride=0;
        struct Position { double Pan, Metres; };

        void Update(const EmberDuel::State& S,const EmberDuel::Crown& B,int Count,
                    bool Quiet,double Walked,const Position (&At)[3])
        {
            using namespace EmberDuel;
            const auto Engaged=[](const Foe& F){ return F.Enemy && F.Mode!=Phase::Watch; };
            Mix.Mood=Quiet || !S.Life ? Scene::Rest : S.Ended()?Scene::Valley :
                B.Active ? (B.Enraged?Scene::Fury:Scene::Crown) :
                (Engaged(S.Foes[0]) || Engaged(S.Foes[1]))?Scene::Patrol:Scene::Valley;
            const bool Entry=B.Active && (!Previous.Active || B.Intro>Previous.Intro);
            if (Entry) Mix.Play(Cue::Bell,146.83,3,.48);
            if (!Entry && B.Active==Previous.Active && Last.Life && !Last.Ended())
            {
                for (int I=0;I<2;++I)
                {
                    const auto& F=S.Foes[I];
                    const auto& Old=Last.Foes[I];
                    if (F.Mode==Phase::Windup && Old.Mode!=F.Mode)
                        Mix.Play(Cue::Threat,I?415:275,.45,.34,At[I].Pan,At[I].Metres);
                    if (F.Mode==Phase::Stagger && Old.Mode!=F.Mode)
                        Mix.Play(Cue::Parry,880,1.3,.46,At[I].Pan);
                    if (F.Enemy<Old.Enemy)
                        Mix.Play(Cue::Hit,82,.31,.52,At[I].Pan,At[I].Metres);
                }
                if (S.Life<Last.Life) Mix.Play(Cue::Hit,52,.48,.54);
                if (S.Left>Last.Left && S.Move!=Action::Idle)
                {
                    if (S.Move==Action::Dodge) Mix.Play(Cue::Dash,155,.29,.15);
                    if (S.Move==Action::Light) Mix.Play(Cue::Cut,360,.22,.21);
                    if (S.Move==Action::Heavy) Mix.Play(Cue::Cut,190,.41,.26);
                }
                if (B.Enraged && !Previous.Enraged) Mix.Play(Cue::Crack,120,.72,.36);
                if (B.Warning>Previous.Warning) Mix.Play(Cue::Threat,180,.7,.32,At[2].Pan);
                if (B.Eruption>Previous.Eruption) Mix.Play(Cue::Quake,61,1.15,.42,At[2].Pan,At[2].Metres);
                if (S.Ended()) Mix.Play(Cue::Bell,S.Life?587.33:73.416,2,.34);
            }
            if (Count>Seals) Mix.Play(Cue::Bell,Count==1?440:659.25,2,.26);
            if (!Quiet && S.Life){
                Stride+=Walked;
                if (Stride>=185){
                    Stride=std::fmod(Stride,185.);
                    Mix.Play(Cue::Step,115,.125,.095);
                }
            }
            Last=S;
            Previous=B;
            Seals=Count;
        }
    };
}
