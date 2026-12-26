import { Route, Routes } from "react-router";
import TopNav from "@/components/TopNav";
import SaveEditorPage from "@/pages/SaveEditorPage";

export default function App() {
  return (
    <Routes>
      <Route element={<TopNav />}>
        <Route index element={<SaveEditorPage />} />
      </Route>
    </Routes>
  );
}
