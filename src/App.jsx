import SunTraceScene from "./components/sunTraceScene";
import "./App.css";

function App() {
  return (
    <main className="app">
      <header className="app-header">
        <div>
          <h1>SunTrace</h1>
          <p>Chankillo Solar Calendar Explorer</p>
        </div>
      </header>

      <section className="scene-container">
        <SunTraceScene />
      </section>
    </main>
  );
}

export default App;