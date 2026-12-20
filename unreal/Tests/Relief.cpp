#include "../Source/Ember/Relief.h"
#include <cassert>
#include <iostream>

int main()
{
    using namespace Relief;
    constexpr int Width = Half * 2 + 1;
    int Points=0;
    Vertices([&](int X,int Y,double Z,double DX,double DY){
        assert(X==Points%Width-Half && Y==Points/Width-Half);
        assert(Z==Height(X,Y));
        assert(DX==(Height(X+1,Y)-Height(X-1,Y))*.5);
        assert(DY==(Height(X,Y+1)-Height(X,Y-1))*.5);
        ++Points;
    });
    assert(Points==PointCount);
    int Count = 0;
    Triangles([&](int A, int B, int C){
        for (int I : {A,B,C}) assert(I >= 0 && I < Width * Width);
        assert((B%Width-A%Width)*(C/Width-A/Width)-(C%Width-A%Width)*(B/Width-A/Width)==-1);
        ++Count;
    });
    assert(Count == 8 * Half * Half);
    for (int X=-Half; X<=Half; ++X)
    {
        for (int Y=-Half; Y<=Half; ++Y) assert(std::isfinite(Height(X,Y)));
        assert(Height(X,Stream(X)) < Height(X,Stream(X)+3));
        assert(Height(X,25)>Height(X,0)+6);
        assert(std::abs(Height(X+1,0)-Height(X,0)) < .25);
    }
    std::cout << Count << " triangles, stream bed, ridge and climb passed\n";
}
