import "./App.css";
import React from "react";
import Photobooth from "./components/Photobooth";
import "./styles/global.css";

const logoSrc = "/assets/logo/jiggleduo-logo.png";

function App() {
  return (
    <div className="app-root">
      <header className="app-header">
        <div className="app-brand">
          <img src={logoSrc} alt="JiggleDuo Logo" className="app-logo" />
          <h1 className="app-title">JiggleDuo Photobooth</h1>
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
