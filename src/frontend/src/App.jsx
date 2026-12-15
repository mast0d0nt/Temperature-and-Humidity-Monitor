import { Routes, Route } from "react-router";
import { Layout } from "./components/Layout/Layout";
import { MatrixIntro } from "./components/MatrixIntro/MatrixIntro";
import { Home } from "./pages/Home/Home";
import { Measurements } from "./pages/Measurements/Measurements";
import { Measurement } from "./pages/Measurement/Measurement";
import { Config } from "./pages/Config/Config";
import { Predict } from "./pages/Predict/Predict";
import { NotFound } from "./pages/NotFound/NotFound";

function App() {
  return (
    <>
      <MatrixIntro duration={3000} fadeDuration={900} />
      <Layout />
      <section className="page">
        <Routes>
          <Route index element={<Home />} />
          <Route path="/measurements" element={<Measurements />} />
          <Route path="/measurements/:uuid" element={<Measurement />} />
          <Route path="/config" element={<Config />} />
          <Route path="/predict/:x?" element={<Predict />} />
          <Route path="*" element={<NotFound />} />
        </Routes>
      </section>
    </>
  );
};

export default App;