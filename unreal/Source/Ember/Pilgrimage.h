#pragma once
#include "CinderCrown.h"
#include "Relief.h"

namespace EmberDuel
{
    enum class Vow { None, Release, Bind };
    struct Site { double X,Y; };

    // The vow belongs to this run. Boss retries keep it, full replays do not.
    struct Pilgrimage
    {
        Vow Choice=Vow::None;
        int Seals=0;
        bool Talking=false;
        static constexpr Site Keeper{350,105};
        bool Ready() const { return Choice!=Vow::None && Seals==2; }
        Site Goal() const
        {
            if (Choice==Vow::None) return Keeper;
            if (Ready()) return {4120,0};
            const double X=Seals?3070:1310;
            return {X,Choice==Vow::Release?100*Relief::Stream(X*.01):-1100.};
        }
        double Distance(double X,double Y) const
        {
            const auto G=Goal();
            return std::hypot(G.X-X,G.Y-Y);
        }
        bool Interact(const State& S,double X,double Y)
        {
            if (Talking || Ready() || !S.Life || !S.Ended() || Distance(X,Y)>210) return false;
            if (Choice==Vow::None) Talking=true;
            else ++Seals;
            return true;
        }
        void Answer(Vow Reply)
        {
            if (!Talking) return;
            Choice=Reply;
            Talking=false;
        }
        bool Enter(Crown& Boss,State& S,double X,double Y) const
        {
            if (!Ready() || !Boss.CanEnter(S,X,Y)) return false;
            StartBoss(Boss,S);
            return true;
        }
        void StartBoss(Crown& Boss,State& S) const
        {
            Boss.Begin(S);
            if (Choice==Vow::Release) Boss.RadiusScale=.72;
            if (Choice==Vow::Bind) S.Foes[0].Enemy=Boss.Capacity=30;
        }
    };
}
