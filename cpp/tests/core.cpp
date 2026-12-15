#include "../src/Core.h"
#include <cassert>
int main(){for(int i=0;i<256;++i){auto s=ByteToHexStr(i);assert(HexToByte(s[0])*16+HexToByte(s[1])==i);}assert(CAN_SAE(102)=="Err");TQueue q;int n=0;q.Push([&]{n=1;});q.FirstProc([&]{n=2;});q.Pop()();assert(n==2);q.Pop()();assert(n==1);assert(!q.Pop());}
