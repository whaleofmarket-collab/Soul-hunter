#include "../Source/Ember/HunterPose.h"
#include <cassert>
#include <iostream>

int main()
{
    using namespace HunterPose;
    Motion M;
    for (int Frame=0; Frame<1800; ++Frame)
    {
        M.Advance(1./60, Frame%600<150?0:Frame%600<350?510:920, Frame%300>230);
        M.Slash=Frame%4==0;
        M.Guard=Frame%4==1;
        M.Roll=Frame%4==2;
        int N=0;
        Build(M,[&](Point A,Point B,double W,double D,Finish){
            const double Length=std::hypot(A.X-B.X,A.Y-B.Y,A.Z-B.Z);
            assert(std::isfinite(Length) && Length>1 && W>0 && D>0);
            assert(std::min(A.Z,B.Z)>=-80 && std::max(A.Z,B.Z)<88);
            if (N>=8 && N<22){
                const int Index=(N-8)%7;
                if (Index<2) assert(std::abs(Length-40)<.001);
                if (Index==3 || Index==4) assert(std::abs(Length-32)<.001);
            }
            ++N;
        });
        assert(N==23);
    }
    std::cout << "1800 hunter poses and limb lengths passed\n";
}
