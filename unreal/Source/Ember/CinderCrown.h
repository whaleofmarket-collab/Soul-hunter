#pragma once
#include "Duel.h"
#include <cmath>

namespace EmberDuel
{
    // One stationary boss at the last arch. Attack locations are locked at cast time.
    struct Crown
    {
        static constexpr double X=4900;
        static constexpr int MaxHealth=36, Entrance=120;
        int Capacity=MaxHealth;
        double RadiusScale=1.;
        bool Active=false, Enraged=false;
        int Intro=0, Cooldown=0, Warning=0, Eruption=0, Echo=0, Shift=0;
        double MarkX=0, MarkY=0;
        double Radius() const { return RadiusScale*(Enraged?230.:185.); }
        bool CanEnter(const State& S,double PX,double PY) const
        {
            return !Active && S.Life && S.Ended() && PX>=4000 && std::abs(PY)<=450;
        }
        void Begin(State& S)
        {
            *this=Crown{};
            Active=true;
            Intro=Entrance;
            Cooldown=72;
            S=State{};
            S.Foes[0].Enemy=MaxHealth;
            S.Foes[1].Enemy=0;
        }
        void Cast(double PX,double PY)
        {
            MarkX=PX;
            MarkY=PY;
            Warning=Enraged?43:67;
        }
        void TickFight(State& S,const Contact (&Seen)[2],double PX,double PY)
        {
            if (!Active || S.Ended()) return;
            if (Intro) { --Intro; return; }
            auto& Boss=S.Foes[0];
            if (Eruption) --Eruption;
            if (Shift) --Shift;
            // Keep the parry and ground cues separate. Let a stagger play out.
            if (Warning || Echo || Shift || (Cooldown<=1 && Seen[0].Visible)) S.Spacing=std::max(S.Spacing,2);
            S.Step(Seen);
            if (S.Ended()) { Warning=Eruption=Echo=0; return; }
            if (!Enraged && Boss.Enemy<=Capacity/2)
            {
                Enraged=true;
                Shift=60;
                Warning=Eruption=0;
                Cooldown=60;
                Boss.Mode=Phase::Recover;
                Boss.Delay=60;
                return;
            }
            if (Warning)
            {
                if (--Warning) return;
                Eruption=15;
                if (std::hypot(PX-MarkX,PY-MarkY)<Radius())
                {
                    --S.Life;
                    S.Hurt=18;
                    S.ChainTime=0;
                    if (!S.Life) { S.Left=0; S.Move=Action::Idle; return; }
                }
                Cooldown=Enraged?104:148;
                S.Spacing=30;
                return;
            }
            if (Echo)
            {
                if (!--Echo) Cast(PX,PY);
                return;
            }
            if (Cooldown) --Cooldown;
            if (!Cooldown && !Shift && Seen[0].Visible && Seen[0].Range<1350 &&
                Boss.Mode!=Phase::Windup && Boss.Mode!=Phase::Stagger)
            {
                Cast(PX,PY);
                if (Enraged) Echo=20;
            }
        }
    };
}
