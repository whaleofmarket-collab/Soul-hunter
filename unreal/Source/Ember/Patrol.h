#pragma once
#include "Duel.h"
#include <cmath>

namespace EmberDuel
{
    struct Patrol
    {
        double X,Y;
        int Direction=1;
        void Travel(double TX,double TY,double Speed)
        {
            const double DX=TX-X,DY=TY-Y;
            const double K=std::min(1.,Speed/std::max(.001,std::hypot(DX,DY)));
            X=std::clamp(X+K*DX,-3600.,4000.);
            Y=std::clamp(Y+K*DY,-180.,180.);
        }
        void Advance(int I,const State& S,double PX,double PY,bool Visible)
        {
            const auto& F=S.Foes[I];
            if (S.Ended() || !F.Enemy) return;
            if (F.Mode==Phase::Watch)
            {
                const double Home=I?-930.:-1300.;
                const double TX=Home+Direction*180.;
                Travel(TX,I?135.:-70.,I?2.2:1.55);
                if (std::abs(X-TX)<1.) Direction=-Direction;
                return;
            }
            if (F.Mode!=Phase::Pursue || !Visible) return;
            const double D=std::hypot(PX-X,PY-Y);
            const auto& Ally=S.Foes[1-I];
            if (I && Ally.Enemy && Ally.Mode!=Phase::Watch &&
                (Ally.Mode==Phase::Windup || (S.Turn==0 && D>270)))
            {
                // Approach from the unoccupied side of the archway.
                Travel(PX-65,PY>0?-175.:175.,6.8);
            }
            else if (D>125) Travel(PX,PY,I?6.8:4.6);
            else if (D<88) Travel(X+(I?-3:3),Y+(I?4:-4),4.);
        }
    };
}
