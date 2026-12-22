// Studio Terra Historica – blokada automatycznego odświeżania przez Live Server.
//
// Live Server dokleja do każdej strony HTML krótki skrypt, który łączy się z nim przez WebSocket
// (adres kończy się na „/ws”) i przeładowuje stronę, gdy zmieni się DOWOLNY plik w projekcie.
// Studio samo zapisuje pliki, więc takie przeładowanie kasowałoby otwarte karty i niezapisaną pracę.
//
// Ten plik musi być PIERWSZYM skryptem w <head> strony studia: podmienia WebSocket tak, że połączenie
// Live Servera dostaje „atrapę”, która nic nie robi. Inne połączenia WebSocket działają normalnie.
// Działa tylko na stronie studia – mapy otwarte w innych kartach dalej odświeżają się same.
// Po zmianie kodu samego studia odśwież je ręcznie klawiszem F5.
(function () {
  var Prawdziwy = window.WebSocket;
  if (!Prawdziwy) return;

  function czyLiveServer(adres) {
    try {
      var u = new URL(String(adres), location.href);
      return u.host === location.host && /\/ws$/.test(u.pathname);
    } catch (e) {
      return false;
    }
  }

  function WebSocketStudia(adres, protokoly) {
    if (czyLiveServer(adres)) {
      window.studioZablokowaloLiveServer = true;
      return {
        readyState: 3, url: String(adres),
        close: function () {}, send: function () {},
        addEventListener: function () {}, removeEventListener: function () {}
      };
    }
    return protokoly === undefined ? new Prawdziwy(adres) : new Prawdziwy(adres, protokoly);
  }
  WebSocketStudia.prototype = Prawdziwy.prototype;
  WebSocketStudia.CONNECTING = 0;
  WebSocketStudia.OPEN = 1;
  WebSocketStudia.CLOSING = 2;
  WebSocketStudia.CLOSED = 3;
  window.WebSocket = WebSocketStudia;
})();
