#include "../Source/Ember/Pilgrimage.h"
#include "../Source/Ember/Relief.h"
#include "../Source/Ember/Patrol.h"
#include <cassert>
#include <iostream>

using namespace EmberDuel;
void Run(Vow Choice)
{
    State S;
    Crown C;
    assert(!C.CanEnter(S,4100,0));
    Patrol Paths[2]={{-1300,-70},{-930,135}};
    for(int I=0;I<2200 && !S.Ended();++I)
    {
        const double X=std::min(-1330.,-2600.+8*I);
        Contact Seen[2];
        for(int J=0;J<2;++J)
        {
            Seen[J]={std::hypot(Paths[J].X-X,Paths[J].Y),true,true};
            const auto& F=S.Foes[J];
            if(F.Mode==Phase::Windup && F.Delay==9) S.Start(Action::Parry);
            if(F.Mode==Phase::Stagger && F.Delay==80) S.Start(Action::Heavy);
        }
        S.Step(Seen);
        for(int J=0;J<2;++J) Paths[J].Advance(J,S,X,0,true);
    }
    assert(!C.CanEnter(S,3999,0) && !C.CanEnter(S,4100,500) && C.CanEnter(S,4100,0));
    Pilgrimage Quest;
    assert(Quest.Interact(S,350,105));
    Quest.Answer(Choice);
    for (int I=0;I<2;++I){
        const Site G=Quest.Goal();
        assert(Quest.Interact(S,G.X,G.Y));
    }
    assert(Quest.Enter(C,S,4100,0));
    auto Tick=[&](double X){
        const double Z=57+100*(Relief::Height(Crown::X*.01,0)-Relief::Height(X*.01,0));
        C.TickFight(S,{{std::hypot(Crown::X-X,Z),true,true},{9999,false,false}},X,0);
    };
    for(int I=0;I<120;++I) Tick(4750);
    assert(C.Intro==0 && S.Life==5 && S.Foes[0].Mode==Phase::Watch);
    for(int I=0;I<72;++I) Tick(4100);
    assert(C.Warning==67 && C.MarkX==4100);
    for(int I=0;I<67;++I) Tick(4400);
    assert(S.Life==5 && C.Eruption);
    for(int I=0;I<1500 && S.Life;++I) Tick(4400);
    assert(!S.Life);
    Quest.StartBoss(C,S);
    assert(S.Life==5 && !C.Warning && !C.Enraged);
    bool Shift=false,Double=false,Evaded=false;
    double X=4100;
    for(int I=0;I<4000 && !S.Ended();++I)
    {
        auto& B=S.Foes[0];
        if (!C.Intro)
        {
            if (B.Mode==Phase::Windup && B.Delay==9) S.Start(Action::Parry);
            if (B.Mode==Phase::Stagger && B.Delay==80) S.Start(Action::Heavy);
            if (C.Shift) Shift=true;
            if (C.Enraged && C.Warning && !C.Echo) Double=true;
            if (C.Warning)
            {
                if (std::abs(X-C.MarkX)<C.Radius()+10) X+=(C.MarkX>4500?-8:8);
                Evaded=true;
            }
            else if (!C.Echo) X=std::min(4750.,X+8);
        }
        Tick(X);
    }
    assert(Evaded && Shift && Double && S.Ended() && S.Life==5);
    assert(!C.Warning && !C.Echo && !C.Eruption);
    std::cout<<"Boss entry, marked ground, defeat, retry, phase shift, double eruption and victory passed\n";
}

int main()
{
    Run(Vow::Release);
    Run(Vow::Bind);
}
