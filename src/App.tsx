import { Route, Routes } from 'react-router'
import SaveEditorPage from '@/pages/SaveEditorPage'

export default function App() {
  return (
    <Routes>
      <Route index element={<SaveEditorPage />} />
    </Routes>
  )
}
