#include "../Source/Ember/Patrol.h"
#include <cassert>
#include <iostream>

using namespace EmberDuel;
int main()
{
    State S;
    Patrol Scout{-930,135};
    for(int I=0;I<100;++I) Scout.Advance(1,S,-2600,0,true);
    assert(Scout.Direction==-1);
    const Contact Close[2]={{150,true,true},{135,true,true}};
    S.Step(Close);
    assert(S.Foes[0].Mode==Phase::Windup);
    for(int I=0;I<120;++I) Scout.Advance(1,S,-1300,0,true);
    assert(Scout.X<-1300 && Scout.Y>160 && Scout.Y<=180);
    const double OldX=Scout.X;
    Scout.Advance(1,S,500,0,false);
    assert(Scout.X==OldX);
    for(int I=0;I<40;++I) S.Step(Close);
    assert(S.Start(Action::Dodge));
    for(int I=0;I<8;++I) S.Step(Close);
    assert(S.Feint && S.Life==5);
    for(int I=0;I<27;++I) S.Step(Close);
    assert(S.Foes[1].Mode==Phase::Windup && S.Foes[1].Delay==44 && !S.Feint);
    assert(S.Start(Action::Parry));
    assert(S.Target(Close)==1);
    State Victory;
    int Breaks=0;
    for(int Tick=0;Tick<1800 && !Victory.Ended();++Tick)
    {
        int Threats=0;
        for(auto& F: Victory.Foes)
        {
            if(!F.Enemy) continue;
            if(F.Mode==Phase::Windup){
                ++Threats;
                if(F.Delay==9) Victory.Start(Action::Parry);
            }
            if(F.Mode==Phase::Stagger && F.Delay==80) Victory.Start(Action::Heavy);
        }
        assert(Threats<=1);
        Victory.Step(Close);
        if(!Victory.Foes[1].Enemy && Victory.Foes[0].Enemy) ++Breaks;
    }
    assert(Breaks>0 && Victory.Ended() && Victory.Life==5);
    State LostSight;
    LostSight.Step({{500,true,true},{600,true,true}});
    for(int I=0;I<120;++I) LostSight.Step({{500,false,true},{600,false,true}});
    assert(LostSight.Foes[0].Mode==Phase::Watch && LostSight.Foes[1].Mode==Phase::Watch);
    // Walk into the patrol, then stand still and counter both moving threats.
    State PathFight;
    Patrol Paths[2]={{-1300,-70},{-930,135}};
    for(int Tick=0;Tick<2200 && !PathFight.Ended();++Tick)
    {
        const double X=std::min(-1330.,-2600.+8*Tick);
        Contact Seen[2];
        for(int I=0;I<2;++I)
        {
            auto& F=PathFight.Foes[I];
            Seen[I]={std::hypot(Paths[I].X-X,Paths[I].Y),true,true};
            if(F.Mode==Phase::Windup && F.Delay==9) PathFight.Start(Action::Parry);
            if(F.Mode==Phase::Stagger && F.Delay==80) PathFight.Start(Action::Heavy);
        }
        PathFight.Step(Seen);
        for(int I=0;I<2;++I) Paths[I].Advance(I,PathFight,X,0,true);
    }
    assert(PathFight.Ended() && PathFight.Life==5);
    State Defeat;
    for(int I=0;I<900;++I) Defeat.Step(Close);
    assert(Defeat.Life==0);
    std::cout<<"Patrol, flank, alternating windups, dodge adaptation, defeat and two-enemy victory passed\n";
}
