#ifdef __INTELLISENSE__
#define no_init_all deprecated
#endif
#include <afxwin.h>
#include <afxcmn.h>
#include <afxdialogex.h>
#include <map>
#include <memory>
#include <vector>
#include "../res/resource.h"
struct FormEntry { UINT id; const wchar_t* name; };
static const FormEntry otherForms[] = {
{IDD_AuthorizedForm, L"AuthorizedForm"},
{IDD_FormChoiceDir, L"FormChoiceDir"},
{IDD_FormISO, L"FormISO"},
{IDD_MakeCFG, L"MakeCFG"},
{IDD_Form3, L"Form3"},
{IDD_FormModification, L"FormModification"},
{IDD_FormProtocol, L"FormProtocol"},
{IDD_FormStend, L"FormStend"},
{IDD_Form2, L"Form2"},
{IDD_Form10, L"Form10"},
{IDD_Form4, L"Form4"},
{IDD_Form5, L"Form5"},
{IDD_Form6, L"Form6"},
{IDD_Form7, L"Form7"},
{IDD_TestDSC, L"TestDSC"},
{IDD_Form9, L"Form9"},
{IDD_FormPCB, L"FormPCB"},
{IDD_FormPath, L"FormPath"},
{IDD_FormError, L"FormError"},
{IDD_FormELM, L"FormELM"},
{IDD_ChoicePort, L"ChoicePort"},
{IDD_DumpForm, L"DumpForm"},
{IDD_paswrdForm, L"paswrdForm"}
};
struct Page { UINT id; const wchar_t* title; };
struct Tabs { UINT dialog, control; std::vector<Page> pages; };
static const Tabs tabs[] = {
 {IDD_TabSheet4, IDC_Form1_PageControl3, {{IDD_TabSheet5, L"Модуляторы"}, {IDD_TabSheet6, L"Датчики"}, {IDD_TabSheet7, L"Body Controller"}, {IDD_PropKl, L"Проп.клапан"}, {IDD_TabSheet11, L"CAN"}, {IDD_TabSheet16, L"Тягач VDC "}, {IDD_TabSheet17, L"Прицеп VDC "}, {IDD_TabSheet23, L"EBL"}}},
 {IDD_TabSheet1, IDC_Form1_EEPROM, {{IDD_TabSheet2, L"MOTOROLA"}, {IDD_TabSheet3, L"EPROM"}}},
 {IDD_TabSheet8, IDC_Form1_PageControl2, {{IDD_TabSheet9, L"Конфигурация"}, {IDD_TabSheet10, L"Параметры"}, {IDD_TabSheet13, L"Настройка АБС"}, {IDD_TabSheet18, L"Настройка ESP"}, {IDD_TabSheet14, L"Настройка АSR"}, {IDD_TabSheet26, L"Настройка EBL"}, {IDD_TabSheet22, L"EXPERT"}}},
 {IDD_TabSheet18, IDC_Form1_PageControl4, {{IDD_TabSheet19, L"Параметры "}, {IDD_TabSheet20, L"Roll Over Protection   ROP"}, {IDD_TabSheet21, L"Direct Yaw Control   DYC"}, {IDD_TabSheet15, L"Side Slip Control   SSC"}}},
 {IDD_TabSheet22, IDC_Form1_PageControl5, {{IDD_TabSheet25, L"Конфигурация "}, {IDD_TabSheet27, L"Пневматика"}, {IDD_TabSheet24, L"Control"}, {IDD_TabSheet31, L"Validation"}, {IDD_TabSheet30, L"UTIL"}, {IDD_TabSheet28, L"Not Used"}, {IDD_TabSheet29, L"AGS"}, {IDD_TabSheet32, L"SAS"}, {IDD_ts1, L"LIM"}}},
 {IDD_Form1, IDC_Form1_PageControl1, {{IDD_DataSheet, L"Данные ABS"}, {IDD_ErrorSheet, L"Неисправности"}, {IDD_pol, L"Полигон"}, {IDD_RoadTestPage, L"RoadTest"}, {IDD_TabSheet4, L"Тесты"}, {IDD_OscPage, L"Осциллограф"}, {IDD_TabSheet1, L"EEPROM"}, {IDD_TabSheet8, L"Настройка"}, {IDD_TabSheet12, L"Programmer"}}},
};
class PageDialog : public CDialogEx {
 CMenu menu_; UINT id_; bool top_; std::map<UINT,std::unique_ptr<PageDialog>> pages_;
public:
 PageDialog(UINT id, CWnd* parent, bool top=false):CDialogEx(id,parent),id_(id),top_(top){}
 BOOL OnInitDialog() override {
  CDialogEx::OnInitDialog();
  if(id_==IDD_Form1){menu_.CreateMenu(); CMenu sub;sub.CreatePopupMenu();for(UINT i=0;i<sizeof(otherForms)/sizeof(otherForms[0]);++i)sub.AppendMenu(MF_STRING,ID_MENU_AuthorizedForm+i,otherForms[i].name);menu_.AppendMenu(MF_POPUP,reinterpret_cast<UINT_PTR>(sub.Detach()),L"Other forms");SetMenu(&menu_);DrawMenuBar();}
  for(const auto& t:tabs) if(t.dialog==id_) {
   auto* tab=GetDlgItem(t.control); if(!tab) continue;
   for(const auto& p:t.pages) { TCITEM item{}; item.mask=TCIF_TEXT; item.pszText=const_cast<wchar_t*>(p.title); ::SendMessage(tab->GetSafeHwnd(),TCM_INSERTITEM,TabCtrl_GetItemCount(tab->GetSafeHwnd()),reinterpret_cast<LPARAM>(&item)); }
   if(id_==IDD_Form1) TabCtrl_SetCurSel(tab->GetSafeHwnd(),-1); else {TabCtrl_SetCurSel(tab->GetSafeHwnd(),0); Select(t);}
  }
  return TRUE;
 }
 void Select(const Tabs& t) {
  auto* tab=GetDlgItem(t.control); if(!tab)return; int i=TabCtrl_GetCurSel(tab->GetSafeHwnd()); if(i<0 || size_t(i)>=t.pages.size())return;
  const auto& p=t.pages[i]; bool separate=id_==IDD_Form1;
  if(!separate) for(const auto& other:t.pages) {auto it=pages_.find(other.id);if(it!=pages_.end())it->second->ShowWindow(SW_HIDE);}
  auto& dlg=pages_[p.id]; if(!dlg)dlg=std::make_unique<PageDialog>(p.id,this,separate);
  if(!dlg->GetSafeHwnd() && !dlg->Create(p.id,this)){dlg.reset();return;}
  if(separate){dlg->ShowWindow(SW_RESTORE);dlg->SetForegroundWindow();}
  else { CRect r;tab->GetClientRect(&r);TabCtrl_AdjustRect(tab->GetSafeHwnd(),FALSE,&r);tab->MapWindowPoints(this,&r);dlg->SetWindowPos(&CWnd::wndTop,r.left,r.top,r.Width(),r.Height(),SWP_NOACTIVATE|SWP_SHOWWINDOW); }
 }
 BOOL OnNotify(WPARAM w, LPARAM l, LRESULT* result) override {
  auto* h=reinterpret_cast<NMHDR*>(l); if(h && (h->code==TCN_SELCHANGE || (id_==IDD_Form1 && h->code==NM_CLICK)))for(const auto& t:tabs)if(t.dialog==id_ && t.control==h->idFrom){Select(t);*result=0;return TRUE;}
  return CDialogEx::OnNotify(w,l,result);
 }
 void OnOK() override {} 
 void OnCancel() override {if(id_==IDD_Form1){pages_.clear();CDialogEx::OnCancel();}else if(top_)ShowWindow(SW_HIDE);}
 afx_msg void OnClose(){OnCancel();}
 afx_msg void OpenOther(UINT cmd){if(id_==IDD_Form1 && cmd>=ID_MENU_AuthorizedForm && cmd<ID_MENU_AuthorizedForm+sizeof(otherForms)/sizeof(otherForms[0])){CDialogEx dlg(otherForms[cmd-ID_MENU_AuthorizedForm].id,this);dlg.DoModal();}}
 DECLARE_MESSAGE_MAP()
};
BEGIN_MESSAGE_MAP(PageDialog,CDialogEx)
 ON_WM_CLOSE()
 ON_COMMAND_RANGE(ID_MENU_AuthorizedForm,ID_MENU_paswrdForm,OpenOther)
END_MESSAGE_MAP()
class App : public CWinApp { BOOL InitInstance() override { INITCOMMONCONTROLSEX c{sizeof(c),ICC_WIN95_CLASSES|ICC_PROGRESS_CLASS|ICC_TAB_CLASSES|ICC_LISTVIEW_CLASSES}; InitCommonControlsEx(&c); CWinApp::InitInstance(); PageDialog dlg(IDD_Form1,nullptr);m_pMainWnd=&dlg;dlg.DoModal();m_pMainWnd=nullptr;return FALSE;} } app;
