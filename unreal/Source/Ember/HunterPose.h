#pragma once
#include <algorithm>
#include <cmath>

namespace HunterPose
{
    enum class Finish { Cloth, Iron, Copper };
    struct Point { double X,Y,Z; };
    struct Motion
    {
        double Slash=0, Guard=0, Roll=0;
        double Phase=0, Time=0, Run=0, Air=0;
        void Advance(double Dt, double Speed, bool Falling)
        {
            Time += Dt;
            const double Mix=1-std::exp(-13*Dt);
            Run += (std::clamp(Speed/920.,0.,1.)-Run)*Mix;
            Air += ((Falling?1.:0.)-Air)*Mix;
            Phase = std::fmod(Phase+Dt*(8+9*Run)*std::min(1.,Run*5),6.28318530718);
        }
    };
    // Two equal links in the sagittal plane, all dimensions in centimetres.
    inline Point Joint(Point A, Point B, double Length, double Bend)
    {
        const double X=B.X-A.X, Z=B.Z-A.Z, D=std::hypot(X,Z);
        const double Offset=Bend*std::sqrt(std::max(0.,Length*Length-D*D*.25))/std::max(.001,D);
        return {(A.X+B.X)*.5-Z*Offset,A.Y,(A.Z+B.Z)*.5+X*Offset};
    }
    template<class Emit>
    void Build(const Motion& M, Emit Part)
    {
        const auto Cloth=Finish::Cloth, Iron=Finish::Iron, Copper=Finish::Copper;
        const double Run=M.Run*(1-M.Air), Lean=11*Run+6*M.Air+12*M.Slash+18*M.Roll;
        const double Hip=-3-17*M.Roll-6*Run-3*Run*std::abs(std::sin(M.Phase));
        const double Chest=Hip+52+std::sin(M.Time*3);
        Part(Point{0,0,Hip},Point{Lean,0,Chest},29,43,Cloth);
        Part(Point{0,0,Hip+3},Point{1,0,Hip+10},32,46,Iron);
        Part(Point{Lean,0,Chest-6},Point{Lean,0,Chest+27},31,31,Cloth);
        Part(Point{Lean+13,0,Chest+3},Point{Lean+13,0,Chest+19},9,24,Iron);
        Part(Point{Lean+18,-10,Chest+13},Point{Lean+18,10,Chest+13},3,3,Copper);
        // Travel cloak and diagonal relic scabbard.
        Part(Point{Lean-13,0,Chest},Point{-19-21*Run,0,Hip-31+9*Run},10,51,Cloth);
        Part(Point{-23-10*Run,-23,Hip-15},Point{Lean-20,25,Chest+18},7,7,Iron);
        Part(Point{Lean-20,25,Chest+18},Point{Lean-20,34,Chest+31},6,6,Copper);
        Point Grip{};
        for (int Side=-1; Side<=1; Side+=2)
        {
            const double Step=Side*std::cos(M.Phase)*Run;
            const double Raise=std::max(0.,Side*std::sin(M.Phase))*Run;
            Point Root{0,Side*12.,Hip};
            Point Ankle{32*Step+Side*(4+14*M.Air),Root.Y,-79+23*Raise+(25+9*Side)*M.Air};
            Point Knee=Joint(Root,Ankle,40,1);
            Part(Root,Knee,19,18,Cloth);
            Part(Knee,Ankle,15,15,Iron);
            Part(Point{Ankle.X-7,Root.Y,Ankle.Z},Point{Ankle.X+17,Root.Y,Ankle.Z},15,15,Cloth);
            Point Shoulder{Lean,Side*26.,Chest-6};
            Point Hand{Lean+10-28*Step,Shoulder.Y,Chest-62+12*Run+18*M.Air};
            if(Side==1){
                Hand.X+=(Lean+42-Hand.X)*M.Slash+(Lean+26-Hand.X)*M.Guard;
                Hand.Z+=36*M.Slash+48*M.Guard;
                Grip=Hand;
            }
            Point Elbow=Joint(Shoulder,Hand,32,-1);
            Part(Shoulder,Elbow,16,16,Cloth);
            Part(Elbow,Hand,14,14,Iron);
            Part(Point{Lean,Shoulder.Y,Chest-14},Point{Lean,Shoulder.Y,Chest+3},24,23,Iron);
            Part(Point{Lean,Shoulder.Y,Chest-11},Point{Lean,Shoulder.Y,Chest-8},25,24,Copper);
        }
        const double Reach=22+117*M.Slash+32*M.Guard;
        Part(Grip,Point{Grip.X+Reach,Grip.Y-20*M.Guard,Grip.Z+28*M.Guard-12},6,6,Copper);
    }
}
