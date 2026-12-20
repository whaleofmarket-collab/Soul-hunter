#include "../Source/Ember/Duel.h"
#include <cassert>
#include <iostream>

using namespace EmberDuel;
struct Solo : State { Solo(){ Foes[1].Enemy=0; } };
void advance(State& S,int T,double Range=150,bool Visible=true,bool Facing=true)
{
    while (T-->0) S.Step({{Range,Visible,Facing},{2000,false,false}});
}
int main()
{
    Solo Combo;
    for(int Damage : {2,2,4})
    {
        int Before=Combo.Foes[0].Enemy;
        assert(Combo.Start(Action::Light));
        assert(!Combo.Start(Action::Heavy));
        advance(Combo,24);
        assert(Combo.Foes[0].Enemy==Before-Damage);
    }
    assert(Combo.Energy==58);
    Solo Miss;
    for(int I=0;I<3;++I){
        assert(Miss.Start(Action::Heavy));
        advance(Miss,48,I==0?300:150,I!=1,I!=2);
    }
    assert(Miss.Foes[0].Enemy==18 && !Miss.Start(Action::Heavy));
    advance(Miss,150,500);
    assert(Miss.Energy==100);
    Solo Guard;
    advance(Guard,40);
    assert(Guard.Start(Action::Parry));
    advance(Guard,30);
    assert(Guard.Foes[0].Mode==Phase::Stagger && Guard.Life==5);
    assert(Guard.Start(Action::Heavy));
    advance(Guard,48);
    assert(Guard.Foes[0].Enemy==11);
    Solo Evade;
    advance(Evade,40);
    assert(Evade.Start(Action::Dodge));
    advance(Evade,30);
    assert(Evade.Life==5);
    for (int Remaining : {1,13,14})
    {
        Solo Edge;
        advance(Edge,49-Remaining);
        assert(Edge.Start(Action::Parry));
        advance(Edge,Remaining);
        assert(Edge.Life==(Remaining<=13?5:4));
    }
    Solo Cover;
    advance(Cover,48);
    advance(Cover,1,150,false);
    assert(Cover.Life==5 && Cover.Foes[0].Mode==Phase::Recover);
    Solo Early;
    advance(Early,30);
    assert(Early.Start(Action::Parry));
    advance(Early,20);
    assert(Early.Life==4);
    advance(Early,600);
    assert(Early.Ended() && !Early.Life && !Early.Start(Action::Light));
    Solo Victory;
    for(int I=0;I<1000 && !Victory.Ended();++I){
        if(Victory.Foes[0].Mode==Phase::Windup && Victory.Foes[0].Delay==8) Victory.Start(Action::Parry);
        if(Victory.Foes[0].Mode==Phase::Stagger && Victory.Foes[0].Delay>35) Victory.Start(Action::Heavy);
        advance(Victory,1);
    }
    assert(Victory.Left==0 && Victory.Move==Action::Idle);
    assert(Victory.Foes[0].Enemy==0 && Victory.Life==5);
    advance(Victory,600);
    assert(Victory.Life==5);
    std::cout<<"Combos, range, cover, stamina, counter, dodge, defeat and flawless victory passed\n";
}
