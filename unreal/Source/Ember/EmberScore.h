#pragma once
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>

namespace EmberAudio
{
    constexpr int Rate=24000;
    constexpr double Tau=6.283185307179586;
    enum class Cue { Bell, Drum, String, Cut, Dash, Hit, Parry, Threat, Crack, Quake, Step };
    enum class Scene { Valley, Patrol, Crown, Fury, Rest };
    struct Voice
    {
        Cue Kind=Cue::Bell;
        int Age=0,Length=0;
        double Hz=0,Left=0,Right=0;
    };

    // One stereo PCM source. All event scheduling and mixing happens on the caller's thread.
    struct Score
    {
        std::array<Voice,32> Voices{};
        unsigned Next=0;
        std::uint32_t Seed=723;
        int Beat=0,Remaining=0;
        double WindL=0,WindR=0,Clock=0,Level=0;
        Scene Mood=Scene::Valley;
        double Noise()
        {
            Seed=Seed*1664525u+1013904223u;
            return (Seed>>8)/8388608.-1.;
        }
        void Play(Cue Kind,double Hz,double Seconds,double Gain,double Pan=0,double Metres=0)
        {
            Pan=std::clamp(Pan,-1.,1.);
            Gain/=1.+.045*std::max(0.,Metres);
            Voices[Next++%Voices.size()]={Kind,0,int(Seconds*Rate),Hz,
                Gain*std::sqrt(.5-.5*Pan),Gain*std::sqrt(.5+.5*Pan)};
        }
        void Pulse()
        {
            constexpr double Bass[]={73.416,58.27,65.406,55.0};
            constexpr double Phrase[]={293.66,440,523.25,392,349.23,293.66,261.63,220};
            const double Root=Bass[(Beat/8)%4];
            const bool Fight=Mood==Scene::Patrol || Mood==Scene::Crown || Mood==Scene::Fury;
            const bool Fierce=Mood==Scene::Fury;
            const double Period=Fierce?.205:Fight?.27:.375;
            Remaining=int(Rate*Period);
            if (Beat%8==0){
                Play(Cue::String,Root,Period*10,.17,-.25);
                Play(Cue::String,Root*1.5,Period*9,.11,.32);
            }
            if (Beat%4==0 || (Fight && Beat%4==3))
                Play(Cue::Bell,Phrase[(Beat/4)%8]*(Beat%4?1.5:1.),1.8,Beat%4?.05:.115,Beat%8?.5:-.5);
            if (Fight && (Beat%2==0 || (Fierce && Beat%8==7)))
                Play(Cue::Drum,Beat%4?85:55,.43,Beat%4?.19:.36);
            if ((Mood==Scene::Crown || Fierce) && Beat%2)
                Play(Cue::String,Root*(Beat%4==1?2:3),.32,.19,Beat%4==1?.45:-.45);
            Beat=(Beat+1)%32;
        }
        double Sample(const Voice& V)
        {
            const double T=double(V.Age)/Rate,U=double(V.Age)/V.Length;
            const double A=Tau*V.Hz*T;
            const double Tail=(1-U)*(1-U);
            const double Env=std::min(1.,T*450)*Tail;
            switch (V.Kind)
            {
            case Cue::String:
                return std::sin(Tau*.5*U)*(.6*std::sin(A)+.25*std::sin(A*1.006)+.15*std::sin(2*A));
            case Cue::Bell:
            case Cue::Parry:
                return Env*(.58*std::sin(A)+.26*std::sin(A*2.013)+.16*std::sin(A*3.91));
            case Cue::Drum:
            case Cue::Hit:
            case Cue::Step:
                return Env*(.82*std::sin(A+9*(1-std::exp(-45*T)))+.35*Noise()*std::exp(-32*T));
            case Cue::Dash:
            case Cue::Cut:
                return std::sin(Tau*.5*U)*(.55*Noise()+.32*std::sin(A*(1.55-U*.65)));
            case Cue::Threat:
                return Env*(.6*std::sin(A*(1+.7*U))+.4*std::sin(A*1.51));
            case Cue::Quake:
            case Cue::Crack:
                return Env*(.6*std::sin(A*(1.4-.5*U))+.32*std::sin(A*1.07)+.31*Noise());
            }
            return 0;
        }
        void Render(std::int16_t* Out,int Frames)
        {
            // Rebuild at block boundaries and musical beats, keeping slot order
            // stable because noise voices share one deterministic random stream.
            std::array<Voice*,32> Active;
            int Count=0;
            for (int I=0;I<Frames;++I){
                if (I==0 || !Remaining){
                    if (!Remaining) Pulse();
                    Count=0;
                    for (Voice& V:Voices) if (V.Age<V.Length) Active[Count++]=&V;
                }
                --Remaining;
                Clock+=1./Rate;
                Level+=((Mood==Scene::Rest?.32:1.)-Level)*.0004;
                WindL+=.037*(Noise()-WindL);
                WindR+=.04*(Noise()-WindR);
                const double Breeze=.115+.055*std::sin(Clock*.73);
                double L=WindL*Breeze,R=WindR*Breeze;
                for (int J=0;J<Count;++J){
                    Voice& V=*Active[J];
                    if (V.Age>=V.Length) continue;
                    const double Value=Sample(V);
                    L+=Value*V.Left;
                    R+=Value*V.Right;
                    ++V.Age;
                }
                *Out++=std::int16_t(30000*std::tanh(1.7*Level*L));
                *Out++=std::int16_t(30000*std::tanh(1.7*Level*R));
            }
        }
    };
}
