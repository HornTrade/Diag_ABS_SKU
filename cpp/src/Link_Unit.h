#pragma once
#include <winsock2.h>
#include <windows.h>
#include <array>
#include <string>
using ComBuf=std::array<BYTE,256>;
class Link_Unit {
 HANDLE hCOM=INVALID_HANDLE_VALUE; SOCKET sock=INVALID_SOCKET; bool wsa=false;
public:
 Link_Unit()=default; Link_Unit(const Link_Unit&)=delete; Link_Unit& operator=(const Link_Unit&)=delete;
 ~Link_Unit(){Com_Close();}
 bool Com_Init(unsigned port); bool Com2_Init(unsigned port){return Com_Init(port);}
 bool Com_Baudrate(DWORD baud); void Com_Close() noexcept;
 bool OpenBinaryWinsock(const std::string& host);
 int SendBinaryWinsock(const ComBuf& data,int len); int ReadBinaryWinsock(ComBuf& data,int len);
 bool LinkWrite(const ComBuf& data,DWORD count,DWORD& bytes); bool LinkRead(ComBuf& data,DWORD count,DWORD& bytes);
};
