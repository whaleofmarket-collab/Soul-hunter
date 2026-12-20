#pragma once
#include "SoulLedger.h"

namespace EmberDuel
{
    enum class Action { Idle, Light, Heavy, Parry, Dodge };
    enum class Phase { Watch, Pursue, Windup, Recover, Stagger };
    struct Contact { double Range; bool Visible, Facing; };
    struct Foe
    {
        int Enemy, Delay=0, Flash=0, Burst=0, Unseen=0;
        Phase Mode=Phase::Watch;
    };
    struct State
    {
        int Life=5, Energy=100, Chain=0, ChainTime=0;
        int Left=0, Duration=0, Regen=0, Hurt=0, Spacing=0, Turn=0;
        Foe Foes[2]={{18},{8}};
        bool Feint=false;
        int MaxLife=5, Blade=0, Mantle=0, Boots=0;
        bool Charged=false, Spent=false, Healed=false;
        void Equip(const Ledger& Profile)
        {
            Blade=Profile.Rank[0];
            Mantle=Profile.Rank[1];
            Boots=Profile.Rank[2];
            const int Capacity=5+(Mantle>0);
            if (Life) Life=std::min(Capacity,Life+std::max(0,Capacity-MaxLife));
            MaxLife=Capacity;
        }
        bool Charge()
        {
            if (Blade<2 || Ended() || Spent || Left) return false;
            Charged=Spent=true;
            return true;
        }
        Action Move=Action::Idle;

        bool Ended() const { return Life==0 || (!Foes[0].Enemy && !Foes[1].Enemy); }
        bool Start(Action Input)
        {
            if (Ended() || Left || Input==Action::Idle) return false;
            const int Cost=Input==Action::Heavy?32:Input==Action::Dodge?(Boots?16:24):Input==Action::Parry?12:14;
            if (Energy<Cost) return false;
            Energy-=Cost;
            Regen=42;
            Chain=Input==Action::Light ? (ChainTime?Chain%3+1:1) : 0;
            ChainTime=Chain?54:0;
            Move=Input;
            Duration=Left=Input==Action::Heavy?48:Input==Action::Light?24:30;
            return true;
        }

        // Choose one target per swing. Parry faces the telegraphed attack.
        int Target(const Contact (&Seen)[2]) const
        {
            if (!Foes[0].Enemy) return 1;
            if (!Foes[1].Enemy) return 0;
            if (Seen[0].Visible!=Seen[1].Visible) return Seen[1].Visible?1:0;
            for (int I=0;I<2;++I)
            {
                if (Move==Action::Parry && Foes[I].Mode==Phase::Windup) return I;
                if (Move==Action::Heavy && Foes[I].Mode==Phase::Stagger && Seen[I].Range<=245) return I;
            }
            return Seen[1].Range<Seen[0].Range?1:0;
        }

        void Step(const Contact (&Seen)[2])
        {
            if (Ended()) return;
            if (ChainTime) --ChainTime;
            if (Hurt) --Hurt;
            if (Spacing) --Spacing;
            if (Regen) --Regen;
            else Energy=std::min(100,Energy+1);
            const int Age=Duration-Left;
            const int Focus=Target(Seen);
            const bool Heavy=Move==Action::Heavy;
            const bool Impact=(Heavy && Age==22) || (Move==Action::Light && Age==9);
            if (Impact && Seen[Focus].Visible && Seen[Focus].Facing && Seen[Focus].Range<=(Heavy?245:215))
            {
                auto& Victim=Foes[Focus];
                const int Damage=Heavy?5+(Blade>0)+(Charged?4:0):Chain==3?4:2;
                if (Heavy) Charged=false;
                Victim.Enemy=std::max(0,Victim.Enemy-Damage-(Victim.Mode==Phase::Stagger?2:0));
                Victim.Flash=10;
                if (!Victim.Enemy)
                {
                    Victim.Mode=Phase::Watch;
                    if (Ended()) { Left=0; Move=Action::Idle; Hurt=0; return; }
                }
            }

            // Resolve existing threats before handing the attack to another enemy.
            for (int I=0;I<2;++I)
            {
                auto& F=Foes[I];
                if (!F.Enemy) continue;
                if (F.Burst) --F.Burst;
                if (F.Flash) --F.Flash;
                const auto& C=Seen[I];
                if (F.Mode==Phase::Watch && C.Visible && C.Range<900) F.Mode=Phase::Pursue;
                if (F.Mode==Phase::Pursue)
                {
                    F.Unseen=C.Visible?0:F.Unseen+1;
                    if (C.Range>1500 || F.Unseen>=120)
                    {
                        F.Mode=Phase::Watch;
                        F.Unseen=0;
                    }
                }
                if (!F.Delay || --F.Delay) continue;
                if (F.Mode!=Phase::Windup) { F.Mode=Phase::Pursue; continue; }

                F.Burst=10;
                F.Mode=Phase::Recover;
                F.Delay=I?42:(F.Enemy<=9?36:54);
                Spacing=27;
                if (!C.Visible) continue;
                if (Move==Action::Dodge && Age<(Boots==2?23:18))
                {
                    // After a successful evade, the next swing waits out an early dodge.
                    if (C.Range<420) Feint=true;
                    continue;
                }
                if (C.Range>(I?205:235)) continue;
                if (Move==Action::Parry && Age<13 && C.Facing)
                {
                    F.Mode=Phase::Stagger;
                    F.Delay=104;
                    Spacing=60;
                    Energy=std::min(100,Energy+25);
                    if (Mantle==2 && !Healed && Life<MaxLife)
                    {
                        ++Life;
                        Healed=true;
                    }
                }
                else
                {
                    --Life;
                    Hurt=18;
                    ChainTime=0;
                    if (!Life) { Move=Action::Idle; Left=0; return; }
                }
            }
            if (!Spacing && Foes[0].Mode!=Phase::Windup && Foes[1].Mode!=Phase::Windup)
            {
                for (int N=0;N<2;++N)
                {
                    const int I=(Turn+N)%2;
                    auto& F=Foes[I];
                    if (!F.Enemy || F.Mode!=Phase::Pursue || !Seen[I].Visible || Seen[I].Range>(I?155:175)) continue;
                    F.Mode=Phase::Windup;
                    F.Delay=(I?29:(F.Enemy<=9?32:48))+(Feint?15:0);
                    Feint=false;
                    Turn=1-I;
                    break;
                }
            }
            if (Left && --Left==0) Move=Action::Idle;
        }
    };
}
