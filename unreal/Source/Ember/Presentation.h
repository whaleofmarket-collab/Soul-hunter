#pragma once
#include <array>
#include <algorithm>

namespace EmberUI
{
    enum class Screen { Title, Playing, Pause };
    struct Menu
    {
        Screen Page=Screen::Title;
        bool Options=false;
        bool Open() const { return Page!=Screen::Playing; }
        void Confirm()
        {
            if (Options) Options=false;
            else Page=Screen::Playing;
        }
        void ToggleOptions() { if (Open()) Options=!Options; }
        void Pause(bool Allowed)
        {
            if (Page==Screen::Playing && Allowed) Page=Screen::Pause;
            else if (Page==Screen::Pause && !Options) Page=Screen::Playing;
        }
    };
    struct Preferences
    {
        int Detail=1, Look=1;
        bool Inverted=false, Still=false, Contrast=false, Large=false;
        using Record=std::array<int,7>;
        Record Save() const { return {1,Detail,Look,Inverted,Still,Contrast,Large}; }
        bool Load(const Record& R)
        {
            if (R[0]!=1) return false;
            for (int I=1;I<7;++I) if (R[I]<0 || R[I]>(I<=2?2:1)) return false;
            Detail=R[1]; Look=R[2]; Inverted=R[3]; Still=R[4]; Contrast=R[5]; Large=R[6];
            return true;
        }
        void Cycle(int I)
        {
            auto R=Save();
            if (I<1 || I>6) return;
            R[I]=(R[I]+1)%(I<=2?3:2);
            Load(R);
        }
        double Sensitivity() const { return .12*(Look+1); }
        int CullDistance() const { return Detail==0?2200:Detail==1?4500:8500; }
        float Scale(float W,float H) const
        {
            const float Fit=std::min(W/880.f,H/520.f);
            return Large?std::min(Fit,2.f):std::min({Fit,std::max(1.f,Fit*.8f),1.35f});
        }
    };
}
