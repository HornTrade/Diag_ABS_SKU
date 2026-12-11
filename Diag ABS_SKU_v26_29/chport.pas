unit ChPort;

interface

uses
  Windows, Messages, SysUtils, Classes, Graphics, Controls, Forms, Dialogs,
  ShellAPI, // Use 'Windows, ShellAPI' in older Delphi versions
  StdCtrls;

type
  TChoicePort = class(TForm)
    Button1: TButton;
    Button2: TButton;
    gbPort: TGroupBox;
    RB1: TRadioButton;
    RB2: TRadioButton;
    RB3: TRadioButton;
    RB4: TRadioButton;
    GroupBox1: TGroupBox;
    RB_S1: TRadioButton;
    RB_S2: TRadioButton;
    GroupBox2: TGroupBox;
    RB_A1: TRadioButton;
    RB_A2: TRadioButton;
    Edit1: TEdit;
    Label1: TLabel;
    RB_S3: TRadioButton;
    RB_A3: TRadioButton;
    RB_S4: TRadioButton;
    RB_A4: TRadioButton;
    Edit_WiFi_IP: TEdit;
    procedure FormShow(Sender: TObject);
    procedure Button1Click(Sender: TObject);
    procedure Button2Click(Sender: TObject);
    procedure MainFormClose();
  private
    { Private declarations }
  public
    { Public declarations }
  end;

var
  ChoicePort: TChoicePort;
  SEI: TShellExecuteInfo;


implementation

uses mainABSdiag,Link_Unit;

{$R *.DFM}

procedure TChoicePort.FormShow(Sender: TObject);
begin
         RB1.Checked := false;
         RB2.Checked := false;
         RB3.Checked := false;
         RB4.Checked := false;
         RB_S1.Checked := false;
         RB_S2.Checked := false;
         RB_S3.Checked := false;
         RB_A1.Checked := false;
         RB_A2.Checked := false;

   if Port_Num = 1 then  RB1.Checked := true;
   if Port_Num = 2 then  RB2.Checked := true;
   if Port_Num = 3 then  RB3.Checked := true;
   if Port_Num = 4 then  RB4.Checked := true;

   if ComBaudrate = 38400 then  RB_S1.Checked := true;
   if ComBaudrate = 57600 then  RB_S2.Checked := true;
   if ComBaudrate = 100000 then  RB_S3.Checked := true;

   if ComAdapter = 1 then  RB_A1.Checked := true;
   if ComAdapter = 2 then  RB_A2.Checked := true;
   if Edit_WiFi_IP.Text = ''  then    Edit_WiFi_IP.Text := '192.168.4.1';
end;

// ќбъ€вл€ем GetProcessId вручную, так как в Delphi 7 еЄ нет в Windows.pas
function GetProcessId(Process: THandle): DWORD; stdcall; external 'kernel32.dll';

// ѕеребор всех окон дл€ поиска окна нашего процесса
function EnumWindowsProc(Wnd: HWND; lParam: LPARAM): BOOL; stdcall;
var
  WndProcessID: DWORD;
begin
  Result := True;
  GetWindowThreadProcessId(Wnd, @WndProcessID);
  if WndProcessID = DWORD(lParam) then
    PostMessage(Wnd, WM_CLOSE, 0, 0);
end;


// ѕроцедура м€гкого закрыти€ по дескриптору процесса
procedure CloseProcessGracefully(var ProcessHandle: THandle);
var
  ProcessID: DWORD;
begin
  if ProcessHandle = 0 then
    Exit;

  // 1. ѕолучаем ID процесса из SEI.hProcess
  ProcessID := GetProcessId(ProcessHandle);
  
  if ProcessID <> 0 then
  begin
    // 2. ѕеребираем все окна и отправл€ем WM_CLOSE окнам этого процесса
    EnumWindows(@EnumWindowsProc, LPARAM(ProcessID));
    
    // 3. ∆дем до 3 секунд, пока программа сама закроетс€
    if WaitForSingleObject(ProcessHandle, 3000) = WAIT_TIMEOUT then
    begin
      // ≈сли программа зависла или выдала диалог сохранени€ Ч закрываем принудительно
      TerminateProcess(ProcessHandle, 0);
    end;
  end;

  // 4. ќсвобождаем дескриптор
  CloseHandle(ProcessHandle);
  ProcessHandle := 0;
end;

function RunTCPAdapter(): Boolean;
var
  Wnd: HWND;
  ExePath, Params: string;

begin
  {
      // »щем окно по заголовку (первый параметр Ч класс окна, можно nil)
      Wnd := FindWindow(nil, 'pipe2tcp');
      if Wnd <> 0 then
        PostMessage(Wnd, WM_CLOSE, 0, 0);
   }
      ExePath := '.\pipe2tcp.exe';
      // Wrap arguments containing spaces in double quotes
      Params := '192.168.4.1';
   {

      ShellExecute(
        0,               // Window handle (0 or Application.Handle)
        'open',          // Operation ('open', 'runas' for admin, 'print', etc.)
        PChar(ExePath),  // Path to executable
        PChar(Params),   // Command-line parameters
        nil,             // Working directory (nil defaults to current)
        SW_SHOWNORMAL    // Window state (SW_SHOWNORMAL, SW_HIDE, SW_MINIMIZE)
      );
    }

  if (SEI.hProcess <> 0) then
  begin
    // Wait until the process terminates without freezing the UI
    CloseProcessGracefully(SEI.hProcess);
    SEI.hProcess := 0;
  end;


  ZeroMemory(@SEI, SizeOf(SEI));
  SEI.cbSize := SizeOf(SEI);
  SEI.fMask := SEE_MASK_NOCLOSEPROCESS; // Required to get the hProcess handle
  SEI.lpVerb := 'open';
  SEI.lpFile := PChar(ExePath);
  SEI.lpParameters := PChar(Params);
  SEI.nShow := SW_SHOWNORMAL;

  Result := ShellExecuteEx(@SEI);
{  if Result and (SEI.hProcess <> 0) then
  begin
    // Wait until the process terminates without freezing the UI
    while WaitForSingleObject(SEI.hProcess, 50) = WAIT_TIMEOUT do
      Application.ProcessMessages;

    CloseHandle(SEI.hProcess);
  end;
}
end;

// нопка " Ok "
procedure TChoicePort.Button1Click(Sender: TObject);
begin
   if RB1.Checked then    Port_Num := 1;
   if RB2.Checked then    Port_Num := 2;
   if RB3.Checked then    Port_Num := 3;
   if RB4.Checked then    Port_Num := 4;

   if RB_S1.Checked then    ComBaudrate := 38400;

   if RB_S2.Checked then    ComBaudrate := 250000;// ComBaudrate := 57600;
   if RB_S3.Checked then    ComBaudrate := 100000;
   if RB_S4.Checked then    ComBaudrate := 115200;

   if RB_A1.Checked then    ComAdapter := 1;
   if RB_A2.Checked then    ComAdapter := 2;
   if RB_A3.Checked then    ComAdapter := 3;

   if RB_A4.Checked
   then
   begin
      ComAdapter := 4;
//      RunTCPAdapter;
   end;

   if Edit1.Text <>''  then    Port_Num := StrToInt(Edit1.Text);

   DiagIni.WriteInteger('Serial', 'com', Port_Num);
   DiagIni.WriteInteger('Serial', 'Baudrate', ComBaudrate);
   DiagIni.WriteInteger('Serial', 'Adapter', ComAdapter);
 //  if CheckBox1.Checked then  Stend_Fl :=true
 //                       else  Stend_Fl :=false;
   Close;
end;

// нопка " ќтмена "
procedure TChoicePort.Button2Click(Sender: TObject);
begin
   Close;
end;

procedure TChoicePort.MainFormClose();
begin
  CloseProcessGracefully(SEI.hProcess);
end;

end.
