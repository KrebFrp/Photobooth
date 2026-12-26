import "./App.css";
import React from "react";
import Photobooth from "./components/Photobooth";
import "./styles/global.css";

const logoSrc = "/assets/logo/krebbooth.svg";

function App() {
  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-brand">
          <img src={logoSrc} alt="" className="app-logo" />
          <h1 className="app-title">KrebBooth</h1>
        </div>
        <span className="app-tagline">✿ 4-Cut Cute Photo Strip Studio</span>
      </header>

      <main className="app-main">
        <Photobooth />
      </main>
    </div>
  );
}

export default App;
