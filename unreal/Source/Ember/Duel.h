#pragma once
#include <algorithm>

namespace EmberDuel
{
    enum class Action { Idle, Light, Heavy, Parry, Dodge };
    enum class Phase { Watch, Pursue, Windup, Recover, Stagger };
    struct State
    {
        int Life=5, Enemy=18, Energy=100, Chain=0, ChainTime=0;
        int Left=0, Duration=0, Delay=0, Regen=0, Flash=0, Hurt=0, Burst=0;
        Phase Mode=Phase::Watch;
        Action Move=Action::Idle;

        bool Ended() const { return Life==0 || Enemy==0; }
        bool Start(Action Input)
        {
            if (Ended() || Left || Input==Action::Idle) return false;
            const int Cost=Input==Action::Heavy?32:Input==Action::Dodge?24:Input==Action::Parry?12:14;
            if (Energy<Cost) return false;
            Energy-=Cost;
            Regen=42;
            Chain=Input==Action::Light ? (ChainTime?Chain%3+1:1) : 0;
            ChainTime=Chain?54:0;
            Move=Input;
            Duration=Left=Input==Action::Heavy?48:Input==Action::Light?24:30;
            return true;
        }

        // All timing uses 60 Hz simulation ticks. Distances are centimetres.
        void Step(double Range, bool Visible, bool Facing)
        {
            if (Ended()) return;
            if (ChainTime) --ChainTime;
            if (Burst) --Burst;
            if (Flash) --Flash;
            if (Hurt) --Hurt;
            if (Regen) --Regen;
            else Energy=std::min(100,Energy+1);
            const int Age=Duration-Left;
            const bool Heavy=Move==Action::Heavy;
            if (((Heavy && Age==22) || (Move==Action::Light && Age==9)) &&
                Visible && Facing && Range<=(Heavy?245:215))
            {
                const int Damage=Heavy?5:Chain==3?4:2;
                Enemy=std::max(0,Enemy-Damage-(Mode==Phase::Stagger?2:0));
                Flash=10;
                if (!Enemy)
                {
                    Left=0;
                    Move=Action::Idle;
                    Hurt=0;
                    return;
                }
            }
            if (Mode==Phase::Watch && Visible && Range<900) Mode=Phase::Pursue;
            if (Mode==Phase::Pursue)
            {
                if (Range>1500) Mode=Phase::Watch;
                else if (Visible && Range<=175)
                {
                    Mode=Phase::Windup;
                    Delay=Enemy<=9?32:48;
                }
            }
            else if (Delay && --Delay==0)
            {
                if (Mode==Phase::Windup)
                {
                    Burst=10;
                    Mode=Phase::Recover;
                    Delay=Enemy<=9?36:54;
                    if (Visible && Range<=235 && !(Move==Action::Dodge && Age<18))
                    {
                        if (Move==Action::Parry && Age<13 && Facing)
                        {
                            Mode=Phase::Stagger;
                            Delay=104;
                            Energy=std::min(100,Energy+25);
                        }
                        else
                        {
                            --Life;
                            if (!Life) { Move=Action::Idle; Left=0; }
                            Hurt=18;
                            ChainTime=0;
                        }
                    }
                }
                else Mode=Phase::Pursue;
            }
            if (Left && --Left==0) Move=Action::Idle;
        }
    };
}
