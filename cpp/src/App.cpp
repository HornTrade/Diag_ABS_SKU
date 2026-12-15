#ifdef __INTELLISENSE__
#define no_init_all deprecated
#endif
#include <afxwin.h>
#include <afxcmn.h>
#include <afxdialogex.h>
#include <map>
#include <memory>
#include <vector>
struct FormEntry { UINT id; const wchar_t* name; };
static const FormEntry otherForms[] = {
{101, L"AuthorizedForm"},
{102, L"FormChoiceDir"},
{103, L"FormISO"},
{104, L"MakeCFG"},
{105, L"Form3"},
{106, L"FormModification"},
{107, L"FormProtocol"},
{108, L"FormStend"},
{109, L"Form2"},
{110, L"Form10"},
{111, L"Form4"},
{112, L"Form5"},
{113, L"Form6"},
{114, L"Form7"},
{115, L"TestDSC"},
{116, L"Form9"},
{117, L"FormPCB"},
{118, L"FormPath"},
{119, L"FormError"},
{120, L"FormELM"},
{121, L"ChoicePort"},
{122, L"DumpForm"},
{124, L"paswrdForm"}
};
struct Page { UINT id; const wchar_t* title; };
struct Tabs { UINT dialog, control; std::vector<Page> pages; };
static const Tabs tabs[] = {
 {204, 1254, {{205, L"Модуляторы"}, {206, L"Датчики"}, {207, L"Body Controller"}, {208, L"Проп.клапан"}, {209, L"CAN"}, {210, L"Тягач VDC "}, {211, L"Прицеп VDC "}, {212, L"EBL"}}},
 {214, 1872, {{215, L"MOTOROLA"}, {216, L"EPROM"}}},
 {217, 1909, {{218, L"Конфигурация"}, {219, L"Параметры"}, {220, L"Настройка АБС"}, {221, L"Настройка ESP"}, {226, L"Настройка АSR"}, {227, L"Настройка EBL"}, {228, L"EXPERT"}}},
 {221, 2085, {{222, L"Параметры "}, {223, L"Roll Over Protection   ROP"}, {224, L"Direct Yaw Control   DYC"}, {225, L"Side Slip Control   SSC"}}},
 {228, 2440, {{229, L"Конфигурация "}, {230, L"Пневматика"}, {231, L"Control"}, {232, L"Validation"}, {233, L"UTIL"}, {234, L"Not Used"}, {235, L"AGS"}, {236, L"SAS"}, {237, L"LIM"}}},
 {123, 1010, {{200, L"Данные ABS"}, {201, L"Неисправности"}, {202, L"Полигон"}, {203, L"RoadTest"}, {204, L"Тесты"}, {213, L"Осциллограф"}, {214, L"EEPROM"}, {217, L"Настройка"}, {238, L"Programmer"}}},
};
class PageDialog : public CDialogEx {
 CMenu menu_; UINT id_; bool top_; std::map<UINT,std::unique_ptr<PageDialog>> pages_;
public:
 PageDialog(UINT id, CWnd* parent, bool top=false):CDialogEx(id,parent),id_(id),top_(top){}
 BOOL OnInitDialog() override {
  CDialogEx::OnInitDialog();
  if(id_==123){menu_.CreateMenu(); CMenu sub;sub.CreatePopupMenu();for(UINT i=0;i<sizeof(otherForms)/sizeof(otherForms[0]);++i)sub.AppendMenu(MF_STRING,40000+i,otherForms[i].name);menu_.AppendMenu(MF_POPUP,reinterpret_cast<UINT_PTR>(sub.Detach()),L"Other forms");SetMenu(&menu_);DrawMenuBar();}
  for(const auto& t:tabs) if(t.dialog==id_) {
   auto* tab=GetDlgItem(t.control); if(!tab) continue;
   for(const auto& p:t.pages) { TCITEM item{}; item.mask=TCIF_TEXT; item.pszText=const_cast<wchar_t*>(p.title); ::SendMessage(tab->GetSafeHwnd(),TCM_INSERTITEM,TabCtrl_GetItemCount(tab->GetSafeHwnd()),reinterpret_cast<LPARAM>(&item)); }
   if(id_==123) TabCtrl_SetCurSel(tab->GetSafeHwnd(),-1); else {TabCtrl_SetCurSel(tab->GetSafeHwnd(),0); Select(t);}
  }
  return TRUE;
 }
 void Select(const Tabs& t) {
  auto* tab=GetDlgItem(t.control); if(!tab)return; int i=TabCtrl_GetCurSel(tab->GetSafeHwnd()); if(i<0 || size_t(i)>=t.pages.size())return;
  const auto& p=t.pages[i]; bool separate=id_==123;
  if(!separate) for(const auto& other:t.pages) {auto it=pages_.find(other.id);if(it!=pages_.end())it->second->ShowWindow(SW_HIDE);}
  auto& dlg=pages_[p.id]; if(!dlg)dlg=std::make_unique<PageDialog>(p.id,this,separate);
  if(!dlg->GetSafeHwnd() && !dlg->Create(p.id,this)){dlg.reset();return;}
  if(separate){dlg->ShowWindow(SW_RESTORE);dlg->SetForegroundWindow();}
  else { CRect r;tab->GetClientRect(&r);TabCtrl_AdjustRect(tab->GetSafeHwnd(),FALSE,&r);tab->MapWindowPoints(this,&r);dlg->SetWindowPos(&CWnd::wndTop,r.left,r.top,r.Width(),r.Height(),SWP_NOACTIVATE|SWP_SHOWWINDOW); }
 }
 BOOL OnNotify(WPARAM w, LPARAM l, LRESULT* result) override {
  auto* h=reinterpret_cast<NMHDR*>(l); if(h && (h->code==TCN_SELCHANGE || (id_==123 && h->code==NM_CLICK)))for(const auto& t:tabs)if(t.dialog==id_ && t.control==h->idFrom){Select(t);*result=0;return TRUE;}
  return CDialogEx::OnNotify(w,l,result);
 }
 void OnOK() override {} 
 void OnCancel() override {if(id_==123){pages_.clear();CDialogEx::OnCancel();}else if(top_)ShowWindow(SW_HIDE);}
 afx_msg void OnClose(){OnCancel();}
 afx_msg void OpenOther(UINT cmd){if(id_==123 && cmd>=40000 && cmd<40000+sizeof(otherForms)/sizeof(otherForms[0])){CDialogEx dlg(otherForms[cmd-40000].id,this);dlg.DoModal();}}
 DECLARE_MESSAGE_MAP()
};
BEGIN_MESSAGE_MAP(PageDialog,CDialogEx)
 ON_WM_CLOSE()
 ON_COMMAND_RANGE(40000,40022,OpenOther)
END_MESSAGE_MAP()
class App : public CWinApp { BOOL InitInstance() override { INITCOMMONCONTROLSEX c{sizeof(c),ICC_WIN95_CLASSES|ICC_PROGRESS_CLASS|ICC_TAB_CLASSES|ICC_LISTVIEW_CLASSES}; InitCommonControlsEx(&c); CWinApp::InitInstance(); PageDialog dlg(123,nullptr);m_pMainWnd=&dlg;dlg.DoModal();m_pMainWnd=nullptr;return FALSE;} } app;
