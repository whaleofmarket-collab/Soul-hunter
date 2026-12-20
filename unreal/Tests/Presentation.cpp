#include "../Source/Ember/Presentation.h"
#include <cassert>
#include <iostream>

int main()
{
    using namespace EmberUI;
    Menu M;
    assert(M.Open());
    M.ToggleOptions();
    M.Confirm();
    assert(M.Page==Screen::Title && !M.Options);
    M.Confirm();
    M.Pause(false);
    assert(!M.Open());
    M.Pause(true);
    M.ToggleOptions();
    M.Pause(true);
    assert(M.Page==Screen::Pause && M.Options);
    M.Confirm();
    M.Pause(true);
    assert(!M.Open());
    Preferences P,Q;
    for(int I=1;I<=6;++I) P.Cycle(I);
    assert(Q.Load(P.Save()) && P.Save()==Q.Save());
    assert(Q.Inverted && Q.Still && Q.Large && Q.Contrast && Q.CullDistance()==8500);
    for(int I=0;I<7;++I){
        auto Bad=P.Save();
        Bad[I]=99;
        assert(!Q.Load(Bad) && Q.Save()==P.Save());
    }
    for(float W:{640.f,1280.f,1920.f,3840.f}) for(float H:{360.f,720.f,1080.f,2160.f}){
        const auto S=Q.Scale(W,H);
        assert(S>0 && 860*S<=W && 500*S<=H);
    }
    assert(Q.Scale(1280,720)>Preferences{}.Scale(1280,720));
    Q.Cycle(1);Q.Cycle(2);
    assert(Q.CullDistance()==2200 && Q.Sensitivity()==.12);
    std::cout<<"Title, pause, settings validation, round trip and viewport bounds passed\n";
}
