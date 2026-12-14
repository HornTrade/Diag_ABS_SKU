// Hardware interface only. Pascal ComBuf[1] = JS buffer[0].
export const Com_Init_Char = 85;
export const W_Busy = 1;
export const Moto_ClearFlashEEPROM = 0x60;
export const Moto_WriteFlashEEPROM = 0x61;
export const Moto_ChangeMonAddress = 0x62;
export const Moto_OscFrame = 0x63;
export const Moto_QuitDiag = 0x64;
export const Moto_StopSpeed = 0x65;
export const Road_Emul_DSC = 0x66;
export const Moto_DownloadSpeed = 0x67;
export const Moto_SensorTest = 0x68;
export const Moto_ModTest = 0x69;
export const Moto_Reset = 0x6A;
export const Moto_ReadATEEPROM = 0x6B;
export const Moto_WriteATEEPROM = 0x6C;
export const Moto_ReadActiveErrors = 0x6D;
export const Programm_STM = 0x6E;
export const Moto_RD_RAM = 0x6F;
export const Moto_WR_RAM = 0x70;
export const Moto_Security = 0x71;
export const Moto_Ident = 0x72;
export const Init_Programm_Flash = 0x73;
export const Erase_Error_EPROM = 0x74;
export const Read_Additive_Errors = 0x75;
export const DSC_Puls_Press = 0x76;
export const Bridge_CAN = 0x77;
export const Erase_Programm_Flash = 0xF5;
export const Write_Programm_Flash = 0xF1;
export const Read_Programm_Flash = 0xF3;
export const EndLoad_Programm_Flash = 0xF4;
export const Programm_ROM = 0xAA;
export const STM_ReSixrUart = 0x7E;
export const STM_Programm_V8 = 0xAF;
export const ComBuf = () => new Uint8Array(256);
export const state = {ComBufIn:ComBuf(),ComBufOut:ComBuf(),TestComBuf:ComBuf(),Com_Connected_F:false,Com_Busy_F:false,Com_RealTime_F:false,Com_Result:false,Port_Num:0,Bytes:0,Errors:0};
export async function Com_Init() { throw new Error("NOT_IMPLEMENTED: Com_Init"); }
export async function Com2_Init() { throw new Error("NOT_IMPLEMENTED: Com2_Init"); }
export async function Com_InitBlock() { throw new Error("NOT_IMPLEMENTED: Com_InitBlock"); }
export async function Com_Link_Command(Command_Name, ArrayToSend, ArrayToReceive) { throw new Error("NOT_IMPLEMENTED: Com_Link_Command"); }
export async function Com_Baudrate(Com_Baudrate) { throw new Error("NOT_IMPLEMENTED: Com_Baudrate"); }
export async function LinkWrite(hfile, Buffer, buffBytes, Bytes) { throw new Error("NOT_IMPLEMENTED: LinkWrite"); }
export async function LinkRead(hfile, Buffer, buffBytes, Bytes) { throw new Error("NOT_IMPLEMENTED: LinkRead"); }
export async function Com_Close() { throw new Error("NOT_IMPLEMENTED: Com_Close"); }
export async function Com_Baudrate_Fail() { throw new Error("NOT_IMPLEMENTED: Com_Baudrate_Fail"); }
export async function SendBinaryWinsock(AData, Len) { throw new Error("NOT_IMPLEMENTED: SendBinaryWinsock"); }
export async function ReadBinaryWinsock(AData, Len) { throw new Error("NOT_IMPLEMENTED: ReadBinaryWinsock"); }
export async function OpenBinaryWinsock() { throw new Error("NOT_IMPLEMENTED: OpenBinaryWinsock"); }
