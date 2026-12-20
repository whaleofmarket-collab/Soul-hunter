#include "../Source/Ember/Soundtrack.h"
#include <cassert>
#include <iostream>

int main()
{
    using namespace EmberAudio;
    using namespace EmberDuel;
    Soundtrack Track;
    State S;
    Crown B;
    Soundtrack::Position At[]={{-.7,2},{.8,4},{.4,1}};
    auto Update=[&](bool Quiet=false){Track.Update(S,B,0,Quiet,0,At);};
    Update();
    assert(Track.Mix.Mood==Scene::Valley);
    S.Step({{140,true,true},{400,true,true}});
    Update();
    assert(Track.Mix.Mood==Scene::Patrol && Track.Mix.Next==1);
    const auto& Threat=Track.Mix.Voices[0];
    assert(Threat.Kind==Cue::Threat && Threat.Left>Threat.Right);
    Update();
    assert(Track.Mix.Next==1);
    S.Foes[0].Mode=Phase::Stagger;
    Update();
    assert(Track.Mix.Voices[1].Kind==Cue::Parry);
    B.Begin(S);
    Update();
    assert(Track.Mix.Mood==Scene::Crown && Track.Mix.Voices[2].Kind==Cue::Bell);
    B.Intro=0;
    B.Enraged=true;
    Update();
    assert(Track.Mix.Mood==Scene::Fury);
    B.Eruption=15;
    Update();
    const auto& Blast=Track.Mix.Voices[Track.Mix.Next-1];
    assert(Blast.Kind==Cue::Quake && Blast.Right>Blast.Left);
    Update(true);
    assert(Track.Mix.Mood==Scene::Rest);
    std::cout<<"Event edges, directional warnings, boss layers and menu volume passed\n";
}
