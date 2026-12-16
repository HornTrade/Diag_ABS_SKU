// Реестр событий Delphi. Ключ — имя формы и обработчика.
"use strict";

const EventRegistry = (() => {
    const mapHandlers = new Map();

    function register(strForm, strHandler, fnHandler) {
        if (typeof fnHandler !== "function") {
            throw new TypeError("Handler must be a function");
        }
        mapHandlers.set(`${strForm}.${strHandler}`, fnHandler);
    }

    function dispatch(strForm, strHandler, Sender, objEvent) {
        const fnHandler = mapHandlers.get(`${strForm}.${strHandler}`);
        if (!fnHandler) return false;
        fnHandler(Sender, objEvent);
        return true;
    }

    return { register, dispatch };
})();
