#pragma once
#include <cmath>

// Metres. Positive X follows the climb from the gate to the ruined ridge.
namespace Relief
{
    constexpr int Half = 64;
    inline double Stream(double X) { return 7.0 + 2.3 * std::sin(X * .15); }
    inline double Height(double X, double Y)
    {
        const double Bank = (Y - Stream(X)) / 2.4;
        const double Ridge = (std::abs(Y) - 20.0) * .5;
        return .085 * X + .42 * std::sin(.26 * X) * std::cos(.29 * Y)
            - 1.15 * std::exp(-Bank * Bank) + 4.0 * (1.0 + std::tanh(Ridge));
    }
    template<class Emit>
    void Triangles(Emit Add)
    {
        constexpr int Width = 2 * Half + 1;
        for (int Y = 0; Y < Width - 1; ++Y)
            for (int X = 0; X < Width - 1; ++X)
            {
                const int A = Y * Width + X;
                Add(A, A + Width, A + 1);
                Add(A + 1, A + Width, A + Width + 1);
            }
    }
}
