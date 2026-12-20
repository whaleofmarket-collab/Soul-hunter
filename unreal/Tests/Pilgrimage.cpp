#include "../Source/Ember/Pilgrimage.h"
#include "../Source/Ember/Woodland.h"
#include <cassert>
#include <iostream>

using namespace EmberDuel;

int main()
{
    for (auto Choice : {Vow::Release,Vow::Bind})
    {
        Pilgrimage Quest;
        State S;
        Crown Boss;
        Quest.Answer(Choice);
        assert(Quest.Choice==Vow::None);
        assert(!Quest.Interact(S,350,105));
        S.Foes[0].Enemy=S.Foes[1].Enemy=0;
        assert(!Quest.Enter(Boss,S,4120,0));
        assert(!Quest.Interact(S,0,0));
        assert(Quest.Interact(S,350,105));
        Quest.Answer(Vow::None);
        assert(!Quest.Talking && Quest.Interact(S,350,105));
        Quest.Answer(Choice);
        for (int I=0;I<2;++I)
        {
            const auto G=Quest.Goal();
            assert(!Quest.Enter(Boss,S,4120,0));
            assert(!Quest.Interact(S,G.X,-G.Y));
            Woodland::Scatter([&](double X,double Y,double,double,bool){
                assert(Quest.Distance(X*100,Y*100)>210);
            });
            assert(Quest.Interact(S,G.X,G.Y));
            assert(!Quest.Interact(S,G.X,G.Y));
        }
        assert(Quest.Ready() && !Quest.Enter(Boss,S,0,0));
        assert(Quest.Enter(Boss,S,4120,0));
        for (int Retry=0; Retry<2; ++Retry)
        {
            assert(Boss.Capacity==(Choice==Vow::Release?36:30));
            assert(S.Foes[0].Enemy==Boss.Capacity);
            assert((Boss.Radius()<150)==(Choice==Vow::Release));
            Boss.Intro=0;
            S.Foes[0].Enemy=Boss.Capacity/2;
            Boss.TickFight(S,{{500,true,true},{9999,false,false}},4400,0);
            assert(Boss.Enraged);
            S.Life=0;
            Quest.StartBoss(Boss,S);
        }
    }
    std::cout<<"Both vows, objective order, tree clearance, boss effects and retries passed\n";
}
