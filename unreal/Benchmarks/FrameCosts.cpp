#include "../Source/Ember/Relief.h"
#include "../Source/Ember/EmberScore.h"
#include <chrono>
#include <iostream>

using namespace Relief;
using Clock=std::chrono::steady_clock;
volatile double Sink=0;
template<class Work>
double Median(Work Run,int Repeats)
{
    std::array<double,11> Times{};
    for(auto& Value:Times)
    {
        const auto Start=Clock::now();
        for(int I=0;I<Repeats;++I) Sink=Run();
        Value=std::chrono::duration<double,std::micro>(Clock::now()-Start).count()/Repeats;
    }
    std::sort(Times.begin(),Times.end());
    return Times[5];
}

double Terrain()
{
    double Sum=0;
    auto Emit=[&](int X,int Y,double Z,double DX,double DY){
        Sum+=Z+X*DX+Y*DY;
    };
#ifdef LEGACY
    for(int Y=-Half;Y<=Half;++Y)
        for(int X=-Half;X<=Half;++X)
            Emit(X,Y,Height(X,Y),(Height(X+1,Y)-Height(X-1,Y))*.5,
                 (Height(X,Y+1)-Height(X,Y-1))*.5);
#else
    Vertices(Emit);
#endif
    return Sum;
}

int main()
{
    std::cout<<"Height and gradient grid (us): "<<Median(Terrain,8)<<" checksum "<<Sink<<"\n";
    EmberAudio::Score Mix;
    Mix.Mood=EmberAudio::Scene::Fury;
    std::array<std::int16_t,480> PCM{};
    const auto Audio=Median([&]{
        Mix.Render(PCM.data(),240);
        return PCM[0];
    },1000);
    std::cout<<"Fury mix per 10 ms (us): "<<Audio<<"\n";
}
