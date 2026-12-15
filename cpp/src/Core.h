#pragma once
#include <cstdint>
#include <string>
#include <deque>
#include <functional>
#include <mutex>
#include <utility>
#include <cstddef>
#include <stdexcept>
inline std::string ByteToHexStr(uint8_t b){constexpr char h[]="0123456789ABCDEF";return {h[b/16],h[b%16]};}
inline uint8_t HexToByte(char c){if(c>='0'&&c<='9')return c-'0';if(c>='A'&&c<='F')return c-'A'+10;if(c>='a'&&c<='f')return c-'a'+10;throw std::invalid_argument("hex");}
inline std::string CAN_SAE(int b){return b<0?"0":b==102?"Err":b==130?"Not":std::to_string(b);}
class TQueue {std::deque<std::function<void()>> q;std::mutex m;public: std::size_t QPointer(){std::lock_guard<std::mutex> l(m);return q.size();} void Push(std::function<void()> p){std::lock_guard<std::mutex> l(m);if(q.size()<=100)q.push_back(std::move(p));} void FirstProc(std::function<void()> p){std::lock_guard<std::mutex> l(m);if(q.size()>=255)throw std::overflow_error("queue");q.push_front(std::move(p));} std::function<void()> Pop(){std::lock_guard<std::mutex> l(m);if(q.empty())return {};auto p=std::move(q.front());q.pop_front();return p;}};
