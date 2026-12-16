"use strict";

// Настройки пути в памяти; запись на диск требует явного экспорта.
class TFormPath {
    constructor(objIni, strPathApp = "") {
        this.objIni = objIni;
        this.strPathApp = strPathApp;
    }

    FormShow() {
        let strPath = this.objIni.readString("Path", "DirPath", "");
        if (!strPath) {
            strPath = this.strPathApp;
            this.btnOkClick(strPath);
        }
        return strPath;
    }

    btnOkClick(strPath) {
        this.objIni.WriteString("Path", "DirPath", strPath);
    }

    async btnViewClick(strCurrent, fnPicker = ChoiceDir) {
        const objChoice = await fnPicker();
        return objChoice.Tag === 0 ? strCurrent : objChoice.ChDir;
    }
}
