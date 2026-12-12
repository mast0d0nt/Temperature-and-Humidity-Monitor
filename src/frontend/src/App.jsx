import { Routes, Route } from "react-router";
import { Home } from "./pages/Home/Home";
import { Measurements } from "./pages/Measurements/Measurements";
import { Measurement } from "./pages/Measurement/Measurement";
import { Config } from "./pages/Config/Config";
import { Predict } from "./pages/Predict/Predict";
import { NotFound } from "./pages/NotFound/NotFound";

function App() {
  return (
    <>
      <Routes>
        <Route index element={<Home />} />
        <Route path="/measurements" element={<Measurements />} />
        <Route path="/measurements/:uuid" element={<Measurement />} />
        <Route path="/config" element={<Config />} />
        <Route path="/predict/:x?" element={<Predict />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
    </>
  );
};

export default App;