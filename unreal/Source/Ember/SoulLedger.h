#pragma once
#include <algorithm>
#include <array>

namespace EmberDuel
{
    struct Ledger
    {
        static constexpr int Limit=999999;
        using Record=std::array<int,5>;
        int Souls=0;
        std::array<int,3> Rank{};
        Record Save() const { return {1,Souls,Rank[0],Rank[1],Rank[2]}; }
        bool Load(const Record& Data)
        {
            if (Data[0]!=1 || Data[1]<0 || Data[1]>Limit) return false;
            for (int I=2;I<5;++I) if (Data[I]<0 || Data[I]>2) return false;
            Souls=Data[1];
            Rank={Data[2],Data[3],Data[4]};
            return true;
        }
        int Price(int Path) const
        {
            if (Path<0 || Path>=3 || Rank[Path]>=2) return 0;
            return Rank[Path]?8:4;
        }
        bool Buy(int Path)
        {
            const int Cost=Price(Path);
            if (!Cost || Souls<Cost) return false;
            Souls-=Cost;
            ++Rank[Path];
            return true;
        }
        // Only a living-to-defeated transition pays. Restarts spawn new enemies.
        int Harvest(bool CrownFight,int BeforeA,int BeforeB,int AfterA,int AfterB)
        {
            int Gain=BeforeA>0 && !AfterA ? (CrownFight?12:5) : 0;
            if (!CrownFight && BeforeB>0 && !AfterB) Gain+=3;
            Gain=std::min(Limit-Souls,Gain);
            Souls+=Gain;
            return Gain;
        }
    };
}
