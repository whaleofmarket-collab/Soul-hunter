#pragma once
#include "Relief.h"
#include <cstdint>

namespace Woodland
{
    // Jittered four-metre cells preserve gaps and keep the ruins accessible.
    template<class Emit>
    void Scatter(Emit Add)
    {
        std::uint32_t Seed = 7341;
        auto Unit = [&](){
            Seed = 1664525u * Seed + 1013904223u;
            return (Seed >> 8) / 16777216.0;
        };
        for (int I=-15; I<=15; ++I)
            for (int J=-15; J<=15; ++J)
            {
                const double X = I*4 + (Unit()-.5)*2;
                const double Y = J*4 + (Unit()-.5)*2;
                if (std::abs(Y)<5.5 || std::abs(Y-Relief::Stream(X))<2.8) continue;
                if (Unit() < .34 + .21*std::sin(X*.18+Y*.23)) continue;
                const double H = 4.5 + 6*Unit();
                const bool Red=Unit()<.23;
                if (X>7 && X<35 && std::abs(Y+11)<2.5) continue;
                Add(X,Y,Relief::Height(X,Y),H,Red);
            }
    }
}
