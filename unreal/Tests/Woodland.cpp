#include "../Source/Ember/Woodland.h"
#include <cassert>
#include <iostream>
#include <vector>
#include <array>

int main()
{
    using Tree = std::array<double,5>;
    auto generate = [](){
        std::vector<Tree> trees;
        Woodland::Scatter([&](double x,double y,double z,double h,bool red){
            assert(std::abs(y)>=5.5 && std::abs(y-Relief::Stream(x))>=2.8);
            assert(z==Relief::Height(x,y) && h>=4.5 && h<=10.5);
            for (auto t : trees) assert(std::hypot(x-t[0],y-t[1])>=2);
            trees.push_back({x,y,z,h,double(red)});
        });
        return trees;
    };
    auto trees=generate();
    assert(trees==generate() && trees.size()>300 && trees.size()<800);
    std::cout << trees.size() << " trees, clear paths, spacing and repeatability passed\n";
}
