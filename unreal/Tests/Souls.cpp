#include "../Source/Ember/CinderCrown.h"
#include <cassert>
#include <iostream>

using namespace EmberDuel;
int main()
{
    Ledger P;
    assert(!P.Buy(0) && !P.Buy(-1) && !P.Buy(3));
    assert(P.Harvest(false,18,8,18,0)==3);
    assert(P.Harvest(false,18,0,18,0)==0);
    assert(P.Harvest(false,1,0,0,0)==5);
    assert(P.Buy(0) && P.Souls==4 && !P.Buy(0));
    assert(P.Harvest(true,1,0,0,0)==12);
    assert(P.Buy(0) && !P.Buy(0));
    Ledger Restored;
    assert(Restored.Load(P.Save()) && Restored.Save()==P.Save());
    assert(!Restored.Load({2,0,0,0,0}) && !Restored.Load({1,-1,0,0,0}));
    assert(!Restored.Load({1,1,0,3,0}) && Restored.Save()==P.Save());
    State S;
    S.Equip(Restored);
    assert(S.Charge() && !S.Charge());
    assert(S.Start(Action::Heavy));
    for(int I=0;I<48;++I) S.Step({{400,true,true},{900,false,false}});
    assert(S.Charged);
    assert(S.Start(Action::Heavy));
    for(int I=0;I<48;++I) S.Step({{150,true,true},{900,false,false}});
    assert(S.Foes[0].Enemy==8 && !S.Charged && !S.Charge());
    assert(P.Load({1,999998,2,2,2}) && P.Harvest(true,1,0,0,0)==1);
    Crown Boss;
    Boss.Begin(S);
    S.Equip(P);
    assert(S.Life==6 && S.Charge() && S.Start(Action::Dodge) && S.Energy==84);
    S.Life=4;
    S.Equip(P);
    assert(S.Life==4);
    for(int I=0;I<90;++I) S.Step({{150,true,true},{900,false,false}});
    assert(S.Life==3);
    for(int I=0;I<300;++I){
        if(S.Foes[0].Mode==Phase::Windup && S.Foes[0].Delay==8) S.Start(Action::Parry);
        S.Step({{150,true,true},{900,false,false}});
    }
    assert(S.Life==4 && S.Healed);
    State Evade;
    Evade.Equip(P);
    for(int I=0;I<28;++I) Evade.Step({{150,true,true},{900,false,false}});
    assert(Evade.Start(Action::Dodge));
    for(int I=0;I<21;++I) Evade.Step({{150,true,true},{900,false,false}});
    assert(Evade.Life==6);
    S.Life=0;
    S.Equip(P);
    assert(!S.Life && !S.Charge());
    std::cout<<"Rewards, ranks, record round trip, abilities and retry passed\n";
}
