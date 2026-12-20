#include "../Source/Ember/EmberScore.h"
#include <cassert>
#include <fstream>
#include <iostream>

using namespace EmberAudio;
int main(int argc,char** argv)
{
    Score Mix;
    std::ofstream File;
    if(argc==2) File.open(argv[1],std::ios::binary);
    std::array<std::int16_t,Rate/5> Block{};
    double Energy=0,Side=0;
    for(int Frame=0;Frame<300;++Frame){
        if(Frame==60) Mix.Mood=Scene::Patrol;
        if(Frame==70 || Frame==103) Mix.Play(Cue::Threat,275,.62,.34,Frame==70?-.8:.8);
        if(Frame==76 || Frame==109) Mix.Play(Cue::Parry,880,1.3,.46);
        if(Frame==86 || Frame==115) Mix.Play(Cue::Cut,360,.22,.21);
        if(Frame==88 || Frame==117) Mix.Play(Cue::Hit,82,.31,.52,.33);
        if(Frame==130){ Mix.Mood=Scene::Crown; Mix.Play(Cue::Bell,146.83,3,.48); }
        if(Frame==175 || Frame==222 || Frame==232) Mix.Play(Cue::Quake,61,1.15,.42,-.45);
        if(Frame==200){ Mix.Mood=Scene::Fury; Mix.Play(Cue::Crack,120,.72,.36); }
        if(Frame==260){ Mix.Mood=Scene::Valley; Mix.Play(Cue::Bell,587.33,2,.34); }
        Mix.Render(Block.data(),Rate/10);
        for(int I=0;I<Rate/5;I+=2){
            assert(std::abs(int(Block[I]))<=30000 && std::abs(int(Block[I+1]))<=30000);
            Energy+=double(Block[I])*Block[I];
            Side+=std::abs(Block[I]-Block[I+1]);
        }
        if(argc==2) File.write(reinterpret_cast<const char*>(Block.data()),sizeof(Block));
    }
    if(argc==2) assert(File.good());
    assert(Energy>1e10 && Side>1e6);
    Score A,B;
    A.Play(Cue::Hit,100,.5,.5,-1.);
    B.Play(Cue::Hit,100,.5,.5,1.);
    assert(A.Voices[0].Right==0 && B.Voices[0].Left==0);
    // Buffer boundaries must not alter musical timing, voice lifetime or random order.
    Score Large,Small;
    Large.Mood=Small.Mood=Scene::Fury;
    std::array<std::int16_t,24000> Whole{},Pieces{};
    Large.Render(Whole.data(),12000);
    for(int I=0;I<12000;I+=240) Small.Render(Pieces.data()+2*I,240);
    assert(Whole==Pieces);
    std::cout<<"30 seconds of stereo audio, headroom and pan checks passed\n";
}
